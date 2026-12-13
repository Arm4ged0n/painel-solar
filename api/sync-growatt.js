const crypto = require('crypto');

function standardMd5(password) {
  return crypto.createHash('md5').update(password).digest('hex');
}

function growattMd5(password) {
  const hash = crypto.createHash('md5').update(password).digest('hex');
  return hash.replace(/0([a-f0-9])/g, 'c$1');
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs || 6000);
  try {
    const opts = Object.assign({}, options, { signal: controller.signal });
    return await fetch(url, opts);
  } finally {
    clearTimeout(timer);
  }
}

async function tryLogin(baseUrl, username, passwordHash) {
  const loginParams = new URLSearchParams({
    account: username,
    password: '',
    validateCode: '',
    isReadPact: '0',
    passwordCrc: passwordHash
  });

  const loginRes = await fetchWithTimeout(`${baseUrl}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept': 'application/json, text/javascript, */*; q=0.01',
      'X-Requested-With': 'XMLHttpRequest',
      'Origin': baseUrl,
      'Referer': `${baseUrl}/login`
    },
    body: loginParams.toString()
  }, 6500);

  let cookies = '';
  if (typeof loginRes.headers.getSetCookie === 'function') {
    cookies = loginRes.headers.getSetCookie().join('; ');
  } else {
    cookies = loginRes.headers.get('set-cookie') || '';
  }

  const raw = await loginRes.text();
  try {
    const data = JSON.parse(raw);
    return { ok: String(data.result) === '1', data, cookies, baseUrl };
  } catch (e) {
    return { ok: false, data: { raw: raw.slice(0, 120) }, cookies: '', baseUrl };
  }
}

module.exports = async function handler(req, res) {
  try {
    const username = (process.env.GROWATT_USERNAME || '').trim();
    const password = (process.env.GROWATT_PASSWORD || '').trim();
    const supabaseUrl = (process.env.SUPABASE_URL || 'https://zofxaqxadzhkyrczhcab.supabase.co').trim();
    const supabaseSecret = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

    const missing = [];
    if (!username) missing.push('GROWATT_USERNAME');
    if (!password) missing.push('GROWATT_PASSWORD');
    if (!supabaseSecret) missing.push('SUPABASE_SERVICE_ROLE_KEY');

    if (missing.length > 0) {
      return res.status(400).json({
        error: `Variáveis faltando na Vercel: ${missing.join(', ')}.`
      });
    }

    const md5Std = standardMd5(password);
    const md5Grw = growattMd5(password);

    const attempts = [
      ['https://server-us.growatt.com', md5Std],
      ['https://server-us.growatt.com', md5Grw],
      ['https://server.growatt.com', md5Std],
      ['https://server.growatt.com', md5Grw]
    ];

    let session = null;
    let lastError = null;

    for (let i = 0; i < attempts.length; i++) {
      const url = attempts[i][0];
      const hash = attempts[i][1];
      try {
        const attempt = await tryLogin(url, username, hash);
        if (attempt.ok) {
          session = attempt;
          break;
        }
        lastError = attempt.data;
      } catch (err) {
        lastError = err.message;
      }
    }

    if (!session) {
      return res.status(401).json({
        error: `Login recusado pela Growatt: ${JSON.stringify(lastError).slice(0, 180)}`
      });
    }

    const baseUrl = session.baseUrl;
    const cookies = session.cookies;

    // 2. Lista de plantas
    const plantListRes = await fetchWithTimeout(`${baseUrl}/index/getPlantListTitle`, {
      method: 'POST',
      headers: {
        'Cookie': cookies,
        'User-Agent': 'Mozilla/5.0',
        'X-Requested-With': 'XMLHttpRequest',
        'Referer': `${baseUrl}/index`
      }
    }, 6000);

    const plantListRaw = await plantListRes.text();
    let plants = [];
    try {
      plants = JSON.parse(plantListRaw);
    } catch (e) {
      return res.status(502).json({
        error: `Erro ao listar usinas na Growatt: ${plantListRaw.slice(0, 180)}`
      });
    }

    if (!Array.isArray(plants) || plants.length === 0) {
      return res.status(404).json({ error: 'Nenhuma usina solar encontrada.' });
    }
    const plantId = plants[0].id;
    const plantName = plants[0].plantName || 'Usina Growatt';

    // 3. Dados do Inversor em tempo real
    const deviceRes = await fetchWithTimeout(`${baseUrl}/panel/getDevicesByPlantList`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Cookie': cookies,
        'User-Agent': 'Mozilla/5.0',
        'X-Requested-With': 'XMLHttpRequest',
        'Referer': `${baseUrl}/index`
      },
      body: new URLSearchParams({ plantId: String(plantId), currPage: '1' }).toString()
    }, 6000);

    const deviceRaw = await deviceRes.text();
    let deviceJson = {};
    try {
      deviceJson = JSON.parse(deviceRaw);
    } catch (e) {
      deviceJson = {};
    }
    const inverter = (deviceJson.obj && Array.isArray(deviceJson.obj.datas) && deviceJson.obj.datas[0])
      ? deviceJson.obj.datas[0]
      : {};

    // 4. Dados da Planta como fallback
    const plantRes = await fetchWithTimeout(`${baseUrl}/panel/getPlantData?plantId=${plantId}`, {
      method: 'POST',
      headers: {
        'Cookie': cookies,
        'User-Agent': 'Mozilla/5.0',
        'X-Requested-With': 'XMLHttpRequest',
        'Referer': `${baseUrl}/index`
      }
    }, 6000);

    const plantRaw = await plantRes.text();
    let plantJson = {};
    try {
      plantJson = JSON.parse(plantRaw);
    } catch (e) {
      plantJson = {};
    }
    const obj = plantJson.obj || {};

    const rawWatts = inverter.pac !== undefined && inverter.pac !== null ? inverter.pac : (obj.currentPower || 0);
    const rawDaily = inverter.eToday !== undefined && inverter.eToday !== null ? inverter.eToday : (obj.eToday || 0);
    const rawMonthly = inverter.eMonth !== undefined && inverter.eMonth !== null ? inverter.eMonth : (obj.eMonth || 0);
    const rawTotal = inverter.eTotal !== undefined && inverter.eTotal !== null ? inverter.eTotal : (obj.eTotal || 0);

    const currentPowerWatts = parseFloat(rawWatts) || 0;
    const dailyKwh = parseFloat(rawDaily) || 0;
    const monthlyKwh = parseFloat(rawMonthly) || 0;
    const totalKwh = parseFloat(rawTotal) || 0;

    const readingPayload = {
      power_kw: Number((currentPowerWatts / 1000).toFixed(3)),
      daily_kwh: dailyKwh,
      monthly_kwh: monthlyKwh,
      total_kwh: totalKwh,
      voltage: parseFloat(inverter.vac1) || 220,
      temp: parseFloat(inverter.temp1) || 0,
      status: String(inverter.status) === '1' ? 'online' : 'standby'
    };

    // 5. Grava no Supabase
    const sbRes = await fetchWithTimeout(`${supabaseUrl}/rest/v1/leituras_solares`, {
      method: 'POST',
      headers: {
        'apikey': supabaseSecret,
        'Authorization': `Bearer ${supabaseSecret}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(readingPayload)
    }, 6000);

    if (!sbRes.ok) {
      const sbErr = await sbRes.text();
      throw new Error(`Erro ao gravar no Supabase (${sbRes.status}): ${sbErr}`);
    }

    const inserted = await sbRes.json();

    return res.status(200).json({
      success: true,
      plantName: plantName,
      reading: (Array.isArray(inserted) && inserted[0]) ? inserted[0] : readingPayload
    });

  } catch (error) {
    console.error('Erro na sincronização Growatt:', error);
    return res.status(500).json({ error: error.message || 'Erro interno' });
  }
};
