import crypto from 'crypto';

// MD5 padrão (usado pelo portal Web /login da Growatt)
function standardMd5(password) {
  return crypto.createHash('md5').update(password).digest('hex');
}

// MD5 modificado (usado pela API mobile da Growatt)
function growattMd5(password) {
  const hash = crypto.createHash('md5').update(password).digest('hex');
  return hash.replace(/0([a-f0-9])/g, 'c$1');
}

async function tryLogin(baseUrl, username, passwordHash) {
  const loginParams = new URLSearchParams({
    account: username,
    password: '',
    validateCode: '',
    isReadPact: '0',
    passwordCrc: passwordHash
  });

  const loginRes = await fetch(`${baseUrl}/login`, {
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
  });

  const cookies = loginRes.headers.getSetCookie
    ? loginRes.headers.getSetCookie().join('; ')
    : (loginRes.headers.get('set-cookie') || '');

  const raw = await loginRes.text();
  try {
    const data = JSON.parse(raw);
    return { ok: String(data.result) === '1', data, cookies, baseUrl };
  } catch (e) {
    return { ok: false, data: { raw: raw.slice(0, 120) }, cookies: '', baseUrl };
  }
}

export default async function handler(req, res) {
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

    // Testa servidor Américas/Brasil (server-us) e Global (server) com ambos os hashes
    const attempts = [
      ['https://server-us.growatt.com', md5Std],
      ['https://server-us.growatt.com', md5Grw],
      ['https://server.growatt.com', md5Std],
      ['https://server.growatt.com', md5Grw]
    ];

    let session = null;
    let lastError = null;

    for (const [url, hash] of attempts) {
      const attempt = await tryLogin(url, username, hash);
      if (attempt.ok) {
        session = attempt;
        break;
      }
      lastError = attempt.data;
    }

    if (!session) {
      return res.status(401).json({
        error: `Login recusado pela Growatt (confira usuário/senha ShinePhone): ${JSON.stringify(lastError).slice(0, 180)}`
      });
    }

    const { baseUrl, cookies } = session;

    // 2. Busca a lista de plantas (usinas) da conta autenticada
    const plantListRes = await fetch(`${baseUrl}/index/getPlantListTitle`, {
      method: 'POST',
      headers: {
        'Cookie': cookies,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'X-Requested-With': 'XMLHttpRequest',
        'Referer': `${baseUrl}/index`
      }
    });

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
      return res.status(404).json({ error: 'Nenhuma usina solar encontrada nesta conta Growatt.' });
    }
    const plantId = plants[0].id;
    const plantName = plants[0].plantName || 'Usina Growatt';

    // 3. Busca os dados em tempo real da Planta
    const plantRes = await fetch(`${baseUrl}/panel/getPlantData?plantId=${plantId}`, {
      method: 'POST',
      headers: {
        'Cookie': cookies,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'X-Requested-With': 'XMLHttpRequest',
        'Referer': `${baseUrl}/index`
      }
    });
    const plantRaw = await plantRes.text();
    let plantJson;
    try {
      plantJson = JSON.parse(plantRaw);
    } catch (e) {
      return res.status(502).json({
        error: `Growatt retornou texto inválido em getPlantData: ${plantRaw.slice(0, 180)}`
      });
    }
    const obj = plantJson.obj || {};

    // 4. Busca os dados detalhados do Inversor
    const deviceRes = await fetch(`${baseUrl}/panel/getDevicesByPlantList`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Cookie': cookies,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'X-Requested-With': 'XMLHttpRequest',
        'Referer': `${baseUrl}/index`
      },
      body: new URLSearchParams({ plantId, currPage: '1' }).toString()
    });
    const deviceRaw = await deviceRes.text();
    let deviceJson = {};
    try {
      deviceJson = JSON.parse(deviceRaw);
    } catch (e) {
      deviceJson = {};
    }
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

    // 5. Salva direto na API REST do Supabase usando a chave secreta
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
      throw new Error(`Erro ao gravar no Supabase (${sbRes.status}): ${sbErr}`);
    }

    const inserted = await sbRes.json();

    return res.status(200).json({
      success: true,
      plantName: plantName,
      reading: inserted[0] || readingPayload
    });

  } catch (error) {
    console.error('Erro na sincronização Growatt:', error);
    return res.status(500).json({ error: error.message });
  }
}
