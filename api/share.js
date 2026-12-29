// Shared share counter: one number that goes up each time a visitor shares or copies the link.
// GET  /api/share -> { "count": n }
// POST /api/share -> adds one and returns { "count": n }
// Stored in Upstash Redis (REDIS_URL, set by the Vercel Upstash integration), key `chariot-shares`.

const crypto = require('crypto');
const { createClient } = require('redis');

const KEY = 'chariot-shares';
// Backstop against scripted spam: at most this many counts per IP address per minute.
const RATE_LIMIT = 30;
const ALLOWED_ORIGINS = ['https://tejasbhalerao.github.io', 'https://true-self.vercel.app', 'https://chariot-ten.vercel.app', 'http://localhost:8001'];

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

function clientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.socket?.remoteAddress || 'unknown';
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
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return res.status(405).json({ error: 'method not allowed' });
  }

  try {
    const client = await getClient();
    if (req.method === 'POST') {
      const minute = Math.floor(Date.now() / 60000);
      const rateKey = `chariot-share-rate:${crypto.createHash('sha256').update(clientIp(req)).digest('hex')}:${minute}`;
      const hits = await client.incr(rateKey);
      if (hits === 1) await client.expire(rateKey, 120);
      if (hits > RATE_LIMIT) {
        return res.status(429).json({ error: 'too many shares, try again shortly' });
      }
      await client.incr(KEY);
    }
    const count = Math.max(0, Number(await client.get(KEY)) || 0);
    return res.status(200).json({ count });
  } catch (err) {
    return res.status(502).json({ error: 'store unavailable' });
  }
};
