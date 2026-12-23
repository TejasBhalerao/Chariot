// Shared like counter. Keeps one number in Upstash Redis (connected through Vercel).
// Vercel's Upstash step sets REDIS_URL, a Redis connection URL, so this uses the redis client.
// GET  /api/like  -> { "count": n }
// POST /api/like  -> adds one, returns { "count": n }

const { createClient } = require('redis');

const KEY = 'chariot-likes';
const ALLOWED_ORIGINS = ['https://tejasbhalerao.github.io', 'http://localhost:8001'];

let clientPromise = null;

function getClient() {
  if (!clientPromise) {
    const client = createClient({ url: process.env.REDIS_URL });
    client.on('error', () => {});
    clientPromise = client.connect().catch((err) => {
      clientPromise = null;
      throw err;
    }).then(() => client);
  }
  return clientPromise;
}

module.exports = async (req, res) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (!process.env.REDIS_URL) {
    return res.status(500).json({ error: 'store not configured' });
  }

  try {
    const client = await getClient();
    if (req.method === 'GET') {
      const count = Number(await client.get(KEY)) || 0;
      return res.status(200).json({ count });
    }
    if (req.method === 'POST') {
      const count = await client.incr(KEY);
      return res.status(200).json({ count });
    }
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return res.status(405).json({ error: 'method not allowed' });
  } catch (err) {
    return res.status(502).json({ error: 'store unavailable' });
  }
};
