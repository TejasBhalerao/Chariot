// Shared like counter with a toggle, stored in Upstash Redis (connected through Vercel).
// Vercel's Upstash step sets REDIS_URL, a Redis connection URL, so this uses the redis client.
// The count lives in KEY. Each browser is identified by a random id it sends as ?visitor=...;
// only a hash of that id is stored, in LIKERS, so the server knows which browsers have liked.
// GET  /api/like?visitor=ID  -> { "count": n, "liked": bool }
// POST /api/like?visitor=ID  -> toggles this browser's like: { "count": n, "liked": bool }

const crypto = require('crypto');
const { createClient } = require('redis');

const KEY = 'chariot-likes';
const LIKERS = 'chariot-likers';
// Backstop against scripted spam: at most this many toggles per IP address per minute.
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

function visitorHash(req) {
  const visitor = new URL(req.url, 'http://localhost').searchParams.get('visitor') || '';
  if (!/^[A-Za-z0-9-]{8,64}$/.test(visitor)) return null;
  return crypto.createHash('sha256').update(visitor).digest('hex');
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

  const who = visitorHash(req);
  if (!who) return res.status(400).json({ error: 'missing visitor' });

  try {
    const client = await getClient();
    if (req.method === 'POST') {
      const minute = Math.floor(Date.now() / 60000);
      const rateKey = `chariot-rate:${crypto.createHash('sha256').update(clientIp(req)).digest('hex')}:${minute}`;
      const hits = await client.incr(rateKey);
      if (hits === 1) await client.expire(rateKey, 120);
      if (hits > RATE_LIMIT) {
        return res.status(429).json({ error: 'too many likes, try again shortly' });
      }
      // Toggle: add this browser to the likers set; if it was already there, remove it instead.
      const added = await client.sAdd(LIKERS, who);
      if (added) {
        await client.incr(KEY);
      } else {
        await client.sRem(LIKERS, who);
        await client.decr(KEY);
      }
    }
    const count = Math.max(0, Number(await client.get(KEY)) || 0);
    const liked = Boolean(await client.sIsMember(LIKERS, who));
    return res.status(200).json({ count, liked });
  } catch (err) {
    return res.status(502).json({ error: 'store unavailable' });
  }
};
