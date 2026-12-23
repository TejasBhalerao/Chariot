// Shared like counter. Keeps one number in Upstash Redis (connected through Vercel).
// GET  /api/like  -> { "count": n }
// POST /api/like  -> adds one, returns { "count": n }

const STORE_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const STORE_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const KEY = 'chariot-likes';
const ALLOWED_ORIGINS = ['https://tejasbhalerao.github.io', 'http://localhost:8001'];

async function store(command) {
  const r = await fetch(`${STORE_URL}/${command}/${encodeURIComponent(KEY)}`, {
    headers: { Authorization: `Bearer ${STORE_TOKEN}` },
  });
  if (!r.ok) throw new Error(`store ${r.status}`);
  const body = await r.json();
  return Number(body.result) || 0;
}

module.exports = async (req, res) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (!STORE_URL || !STORE_TOKEN) {
    return res.status(500).json({ error: 'store not configured' });
  }

  try {
    if (req.method === 'GET') {
      return res.status(200).json({ count: await store('get') });
    }
    if (req.method === 'POST') {
      return res.status(200).json({ count: await store('incr') });
    }
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return res.status(405).json({ error: 'method not allowed' });
  } catch (err) {
    return res.status(502).json({ error: 'store unavailable' });
  }
};
