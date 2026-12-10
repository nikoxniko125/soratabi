// Free Vercel Serverless Function proxy for AviationStack real-time flight status
// Solves HTTPS mixed-content (AviationStack free tier uses HTTP) and CORS cleanly.
// Endpoint: GET /api/flight?flight=AY531&key=YOUR_FREE_AVIATIONSTACK_KEY

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const rawFlight = String(req.query?.flight || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const apiKey = String(req.query?.key || process.env.AVIATIONSTACK_API_KEY || '').trim();

  if (!rawFlight) {
    return res.status(400).json({ error: '請輸入有效航班編號（例如 AY531、CX548）' });
  }
  if (!apiKey) {
    return res.status(400).json({ error: '未設定免費 AviationStack API Key' });
  }

  try {
    const url = `http://api.aviationstack.com/v1/flights?access_key=${encodeURIComponent(apiKey)}&flight_iata=${encodeURIComponent(rawFlight)}&limit=3`;
    const upstream = await fetch(url);
    const data = await upstream.json();

    if (data?.error) {
      return res.status(400).json({
        error: data.error.message || 'AviationStack API 查詢失敗，請檢查 API Key 是否正確或是否已用完免費額度',
      });
    }

    const list = Array.isArray(data?.data) ? data.data : [];
    if (list.length === 0) {
      return res.status(404).json({
        error: `暫時搵唔到 ${rawFlight} 嘅實時航班資料（一般只支援查詢起飛前後 24–48 小時內的航班）`,
      });
    }

    const item = list[0];
    const depDelay = Number(item.departure?.delay) || 0;
    const arrDelay = Number(item.arrival?.delay) || 0;
    const rawStatus = String(item.flight_status || 'scheduled').toLowerCase();

    let status = 'scheduled';
    if (rawStatus === 'cancelled') status = 'cancelled';
    else if (rawStatus === 'landed') status = 'landed';
    else if (depDelay >= 15 || arrDelay >= 15) status = 'delayed';
    else if (depDelay < -5 || arrDelay < -5) status = 'early';
    else if (rawStatus === 'active') status = 'ontime';
    else status = 'scheduled';

    return res.status(200).json({
      flightIata: item.flight?.iata || rawFlight,
      airline: item.airline?.name || '',
      flightDate: item.flight_date || '',
      status,
      rawStatus,
      delayMinutes: Math.max(depDelay, arrDelay),
      departure: {
        airport: item.departure?.airport || '',
        iata: item.departure?.iata || '',
        terminal: item.departure?.terminal || '',
        gate: item.departure?.gate || '',
        scheduled: item.departure?.scheduled || '',
        estimated: item.departure?.estimated || '',
        actual: item.departure?.actual || '',
      },
      arrival: {
        airport: item.arrival?.airport || '',
        iata: item.arrival?.iata || '',
        terminal: item.arrival?.terminal || '',
        gate: item.arrival?.gate || '',
        baggage: item.arrival?.baggage || '',
        scheduled: item.arrival?.scheduled || '',
        estimated: item.arrival?.estimated || '',
        actual: item.arrival?.actual || '',
      },
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(502).json({ error: `連線航班伺服器失敗：${err.message || '請稍後再試'}` });
  }
}

