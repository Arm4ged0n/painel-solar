import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

function growattMd5(password) {
  const hash = crypto.createHash('md5').update(password).digest('hex');
  return hash.replace(/0([a-f0-9])/g, 'c$1');
}

export default async function handler(req, res) {
  try {
    const username = process.env.GROWATT_USERNAME;
    const password = process.env.GROWATT_PASSWORD;

    if (!username || !password) {
      return res.status(400).json({ error: 'Faltam GROWATT_USERNAME ou GROWATT_PASSWORD na Vercel.' });
    }

    const baseUrl = 'https://server.growatt.com';
    const passwordMd5 = growattMd5(password);

    const loginRes = await fetch(`${baseUrl}/newTwoLoginAPI.do`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Dalvik/2.1.0 (Linux; U; Android 12; ShinePhone)'
      },
      body: new URLSearchParams({ userName: username, password: passwordMd5 }).toString()
    });

    const cookies = loginRes.headers.getSetCookie
      ? loginRes.headers.getSetCookie().join('; ')
      : loginRes.headers.get('set-cookie');
    const loginData = await loginRes.json();

    if (!loginData.back || !loginData.back.success) {
      return res.status(401).json({ error: 'Falha no login Growatt', details: loginData });
    }

    const plants = loginData.back.data;
    if (!plants || plants.length === 0) {
      return res.status(404).json({ error: 'Nenhuma planta encontrada.' });
    }
    const plantId = plants[0].plantId;

    const plantRes = await fetch(`${baseUrl}/panel/getPlantData?plantId=${plantId}`, {
      method: 'POST',
      headers: { 'Cookie': cookies, 'User-Agent': 'Mozilla/5.0' }
    });
    const plantJson = await plantRes.json();
    const obj = plantJson.obj || {};

    const deviceRes = await fetch(`${baseUrl}/panel/getDevicesByPlantList`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Cookie': cookies },
      body: new URLSearchParams({ plantId, currPage: '1' }).toString()
    });
    const deviceJson = await deviceRes.json();
    const inverter = deviceJson.obj?.datas?.[0] || {};

    const currentPowerWatts = parseFloat(obj.currentPower || inverter.pac || 0);
    const powerKw = Number((currentPowerWatts / 1000).toFixed(3));
    const dailyKwh = parseFloat(obj.eToday || inverter.eToday || 0);
    const monthlyKwh = parseFloat(obj.eMonth || inverter.eMonth || 0);
    const totalKwh = parseFloat(obj.eTotal || inverter.eTotal || 0);
    const voltage = parseFloat(inverter.vac1 || 220);
    const temp = parseFloat(inverter.temp1 || 0);

    const { data: inserted, error: dbError } = await supabase
      .from('leituras_solares')
      .insert([{
        power_kw: powerKw,
        daily_kwh: dailyKwh,
        monthly_kwh: monthlyKwh,
        total_kwh: totalKwh,
        voltage: voltage,
        temp: temp,
        status: inverter.status === '1' ? 'online' : 'standby'
      }])
      .select();

    if (dbError) throw dbError;

    return res.status(200).json({
      success: true,
      plantName: plants[0].plantName,
      reading: inserted[0]
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
