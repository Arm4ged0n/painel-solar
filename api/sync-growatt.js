import crypto from 'crypto';

function standardMd5(password) {
  return crypto.createHash('md5').update(password).digest('hex');
}

function growattMd5(password) {
  const hash = crypto.createHash('md5').update(password).digest('hex');
  return hash.replace(/0([a-f0-9])/g, 'c$1');
}

async function loginGrowatt(baseUrl, username, passwordHash) {
  const params = new URLSearchParams({
    account: username,
    password: '',
    validateCode: '',
    isReadPact: '0',
    passwordCrc: passwordHash
  });

  const res = await fetch(`${baseUrl}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'application/json, text/javascript, */*; q=0.01',
      'X-Requested-With': 'XMLHttpRequest',
      'Origin': baseUrl,
      'Referer': `${baseUrl}/login`
    },
    body: params.toString()
  });

  const cookies = typeof res.headers.getSetCookie === 'function'
    ? res.headers.getSetCookie().join('; ')
    : (res.headers.get('set-cookie') || '');

  const text = await res.text();
  const data = JSON.parse(text);
  return { ok: String(data.result) === '1', data, cookies, baseUrl };
}

export default async function handler(req, res) {
  try {
    const username = (process.env.GROWATT_USERNAME || '').trim();
    const password = (process.env.GROWATT_PASSWORD || '').trim();
    const supabaseUrl = (process.env.SUPABASE_URL || 'https://zofxaqxadzhkyrczhcab.supabase.co').trim();
    const supabaseSecret = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

    if (!username || !password || !supabaseSecret) {
      return res.status(400).json({
        error: 'Verifique GROWATT_USERNAME, GROWATT_PASSWORD e SUPABASE_SERVICE_ROLE_KEY na Vercel.'
      });
    }

    let session = await loginGrowatt('https://server-us.growatt.com', username, standardMd5(password));
    if (!session.ok) {
      session = await loginGrowatt('https://server-us.growatt.com', username, growattMd5(password));
    }
    if (!session.ok) {
      session = await loginGrowatt('https://server.growatt.com', username, standardMd5(password));
    }
    if (!session.ok) {
      return res.status(401).json({
        error: `Falha no login Growatt: ${JSON.stringify(session.data).slice(0, 160)}`
      });
    }

    const { baseUrl, cookies } = session;

    // 1. Lista usinas
    const plantListRes = await fetch(`${baseUrl}/index/getPlantListTitle`, {
      method: 'POST',
      headers: {
        'Cookie': cookies,
        'User-Agent': 'Mozilla/5.0',
        'X-Requested-With': 'XMLHttpRequest',
        'Referer': `${baseUrl}/index`
      }
    });
    const plants = await plantListRes.json();
    if (!Array.isArray(plants) || plants.length === 0) {
      return res.status(404).json({ error: 'Nenhuma planta encontrada.' });
    }
    const plantId = plants[0].id;
    const plantName = plants[0].plantName || 'SANDRO DE SOUZA FAGUNDES';

    // 2. Busca dados do Inversor (CRG8BLW08S) em tempo real
    const devRes = await fetch(`${baseUrl}/panel/getDevicesByPlantList`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Cookie': cookies,
        'User-Agent': 'Mozilla/5.0',
        'X-Requested-With': 'XMLHttpRequest',
        'Referer': `${baseUrl}/index`
      },
      body: new URLSearchParams({ plantId: String(plantId), currPage: '1' }).toString()
    });
    const devJson = await devRes.json();
    const inverter = (devJson.obj && Array.isArray(devJson.obj.datas) && devJson.obj.datas[0])
      ? devJson.obj.datas[0]
      : {};

    // 3. Busca resumo da Planta
    const plantRes = await fetch(`${baseUrl}/panel/getPlantData?plantId=${plantId}`, {
      method: 'POST',
      headers: {
        'Cookie': cookies,
        'User-Agent': 'Mozilla/5.0',
        'X-Requested-With': 'XMLHttpRequest',
        'Referer': `${baseUrl}/index`
      }
    });
    const plantJson = await plantRes.json();
    const obj = plantJson.obj || {};

    // 4. Busca histórico diário do mês atual direto da Growatt (para o gráfico "Dia")
    let growattMonthDays = [];
    try {
      const nowBr = new Date(Date.now() - 3 * 3600 * 1000);
      const yearMonth = nowBr.toISOString().slice(0, 7); // Ex: "2026-12"
      const monthChartRes = await fetch(`${baseUrl}/panel/inv/getInvDayChart`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Cookie': cookies,
          'User-Agent': 'Mozilla/5.0',
          'X-Requested-With': 'XMLHttpRequest',
          'Referer': `${baseUrl}/index`
        },
        body: new URLSearchParams({
          plantId: String(plantId),
          invSn: String(inverter.sn || 'CRG8BLW08S'),
          date: yearMonth,
          type: '2'
        }).toString()
      });
      const monthChartJson = await monthChartRes.json();
      const series = monthChartJson?.obj?.datas?.energy || monthChartJson?.obj?.energy || monthChartJson?.obj?.datas || [];
      if (Array.isArray(series)) {
        growattMonthDays = series.map((val, idx) => {
          const dayNum = String(idx + 1).padStart(2, '0');
          return {
            date: `${yearMonth}-${dayNum}`,
            kwh: Number(parseFloat(val || 0).toFixed(1))
          };
        }).filter(d => d.kwh > 0);
      }
    } catch (e) {
      // Fallback silencioso para histórico do Supabase
    }

    const powerWatts = parseFloat(inverter.pac !== undefined ? inverter.pac : (obj.currentPower || 0)) || 0;
    const dailyKwh = parseFloat(inverter.eToday !== undefined ? inverter.eToday : (obj.eToday || 0)) || 0;
    const monthlyKwh = parseFloat(inverter.eMonth !== undefined ? inverter.eMonth : (obj.eMonth || 0)) || 0;
    const totalKwh = parseFloat(inverter.eTotal !== undefined ? inverter.eTotal : (obj.eTotal || 0)) || 0;

    const vpv1 = parseFloat(inverter.vpv1 || inverter.vPv1 || 0) || 0;
    const ipv1 = parseFloat(inverter.ipv1 || inverter.iPv1 || 0) || 0;

    const readingPayload = {
      power_kw: Number((powerWatts / 1000).toFixed(3)),
      daily_kwh: dailyKwh,
      monthly_kwh: monthlyKwh,
      total_kwh: totalKwh,
      voltage: parseFloat(inverter.vac1) || 220,
      temp: parseFloat(inverter.temp1) || 0,
      status: String(inverter.status) === '1' ? 'online' : 'standby'
    };

    const sbRes = await fetch(`${supabaseUrl}/rest/v1/leituras_solares`, {
      method: 'POST',
      headers: {
        'apikey': supabaseSecret,
        'Authorization': `Bearer ${supabaseSecret}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(readingPayload)
    });

    if (!sbRes.ok) {
      const sbErr = await sbRes.text();
      return res.status(502).json({ error: `Erro Supabase (${sbRes.status}): ${sbErr}` });
    }

    const inserted = await sbRes.json();

    return res.status(200).json({
      success: true,
      plantName,
      vpv1,
      ipv1,
      growattMonthDays,
      reading: Array.isArray(inserted) ? inserted[0] : readingPayload
    });

  } catch (error) {
    return res.status(500).json({ error: error.message || 'Erro interno' });
  }
}
