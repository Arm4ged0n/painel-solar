import crypto from 'crypto';

// Criptografa a senha no padrão exigido pela API Growatt (MD5 com 'c' nos zeros à esquerda)
function growattMd5(password) {
  const hash = crypto.createHash('md5').update(password).digest('hex');
  return hash.replace(/0([a-f0-9])/g, 'c$1');
}

export default async function handler(req, res) {
  try {
    const username = process.env.GROWATT_USERNAME;
    const password = process.env.GROWATT_PASSWORD;
    const supabaseUrl = process.env.SUPABASE_URL || 'https://zofxaqxadzhkyrczhcab.supabase.co';
    const supabaseSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;

    // Verifica exatamente qual variável está faltando na Vercel
    const missing = [];
    if (!username) missing.push('GROWATT_USERNAME');
    if (!password) missing.push('GROWATT_PASSWORD');
    if (!supabaseSecret) missing.push('SUPABASE_SERVICE_ROLE_KEY');

    if (missing.length > 0) {
      return res.status(400).json({
        error: `Variáveis faltando na Vercel: ${missing.join(', ')}. Confira em Settings > Environment Variables e faça Redeploy.`
      });
    }

    const baseUrl = 'https://server.growatt.com';
    const passwordMd5 = growattMd5(password);

    // 1. Login Real na API ShinePhone / Growatt
    const loginParams = new URLSearchParams({
      userName: username,
      password: passwordMd5
    });

    const loginRes = await fetch(`${baseUrl}/newTwoLoginAPI.do`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Dalvik/2.1.0 (Linux; U; Android 12; ShinePhone)'
      },
      body: loginParams.toString()
    });

    const cookies = loginRes.headers.getSetCookie
      ? loginRes.headers.getSetCookie().join('; ')
      : (loginRes.headers.get('set-cookie') || '');

    const loginData = await loginRes.json();

    if (!loginData.back || !loginData.back.success) {
      return res.status(401).json({
        error: 'Login recusado pela Growatt (confira usuário/senha ShinePhone)',
        details: loginData
      });
    }

    const plants = loginData.back.data;
    if (!plants || plants.length === 0) {
      return res.status(404).json({ error: 'Nenhuma usina solar encontrada nesta conta Growatt.' });
    }
    const plantId = plants[0].plantId;

    // 2. Busca os dados em tempo real da Planta
    const plantRes = await fetch(`${baseUrl}/panel/getPlantData?plantId=${plantId}`, {
      method: 'POST',
      headers: {
        'Cookie': cookies,
        'User-Agent': 'Mozilla/5.0'
      }
    });
    const plantJson = await plantRes.json();
    const obj = plantJson.obj || {};

    // 3. Busca os dados detalhados do Inversor
    const deviceRes = await fetch(`${baseUrl}/panel/getDevicesByPlantList`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Cookie': cookies
      },
      body: new URLSearchParams({ plantId, currPage: '1' }).toString()
    });
    const deviceJson = await deviceRes.json();
    const inverter = deviceJson.obj?.datas?.[0] || {};

    const currentPowerWatts = parseFloat(obj.currentPower || inverter.pac || 0);
    const readingPayload = {
      power_kw: Number((currentPowerWatts / 1000).toFixed(3)),
      daily_kwh: parseFloat(obj.eToday || inverter.eToday || 0),
      monthly_kwh: parseFloat(obj.eMonth || inverter.eMonth || 0),
      total_kwh: parseFloat(obj.eTotal || inverter.eTotal || 0),
      voltage: parseFloat(inverter.vac1 || 220),
      temp: parseFloat(inverter.temp1 || 0),
      status: inverter.status === '1' ? 'online' : 'standby'
    };

    // 4. Salva direto na API REST do Supabase usando a chave secreta
    const sbRes = await fetch(`${supabaseUrl}/rest/v1/leituras_solares`, {
      method: 'POST',
      headers: {
        'apikey': supabaseSecret,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(readingPayload)
    });

    if (!sbRes.ok) {
      const sbErr = await sbRes.text();
      throw new Error(`Erro ao gravar no Supabase (${sbRes.status}): ${sbErr}`);
    }

    const inserted = await sbRes.json();

    return res.status(200).json({
      success: true,
      plantName: plants[0].plantName,
      reading: inserted[0] || readingPayload
    });

  } catch (error) {
    console.error('Erro na sincronização Growatt:', error);
    return res.status(500).json({ error: error.message });
  }
}
