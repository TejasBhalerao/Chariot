// Page comments: a shared list, stored in Upstash Redis (connected through Vercel), like the like counter.
// The list lives in LIST, oldest first in Redis; GET returns the newest first.
// GET  /api/comments           -> { "count": n, "comments": [ { id, name, text, at }, ... ] }
// POST /api/comments  (JSON)   -> body { "name": "...", "text": "..." } (both required)
//                                 returns 201 with { "comment": {...}, "count": n }

const crypto = require('crypto');
const { createClient } = require('redis');

const LIST = 'chariot-comments';
const MAX_TEXT = 2000;
const MAX_NAME = 40;
const MAX_LIST = 500;
// Backstop against spam: at most this many comments per IP address in each 10 minutes.
const RATE_LIMIT = 5;
const RATE_WINDOW_S = 600;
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

// Removes control characters (keeps line breaks in comments) and trims the ends.
function clean(value, max, keepBreaks) {
  const pattern = keepBreaks ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g;
  return String(value ?? '').replace(pattern, '').trim().slice(0, max);
}

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try {
    return JSON.parse(String(req.body || '{}'));
  } catch {
    return null;
  }
}

function publicComment(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

module.exports = async (req, res) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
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

    if (req.method === 'GET') {
      const count = await client.lLen(LIST);
      const rows = await client.lRange(LIST, -MAX_LIST, -1);
      const comments = rows.map(publicComment).filter(Boolean).reverse();
      return res.status(200).json({ count, comments });
    }

    const body = readBody(req);
    if (!body) return res.status(400).json({ error: 'bad json' });

    const text = clean(body.text, 10000, true);
    if (!text) return res.status(400).json({ error: 'empty comment' });
    if (text.length > MAX_TEXT) return res.status(400).json({ error: 'too long' });
    const name = clean(body.name, MAX_NAME, false);
    if (!name) return res.status(400).json({ error: 'name required' });

    const minute = Math.floor(Date.now() / (RATE_WINDOW_S * 1000));
    const rateKey = `chariot-comment-rate:${crypto.createHash('sha256').update(clientIp(req)).digest('hex')}:${minute}`;
    const hits = await client.incr(rateKey);
    if (hits === 1) await client.expire(rateKey, RATE_WINDOW_S * 2);
    if (hits > RATE_LIMIT) {
      return res.status(429).json({ error: 'too many comments, try again shortly' });
    }

    const comment = {
      id: crypto.randomUUID(),
      name,
      text,
      at: new Date().toISOString(),
    };
    await client.rPush(LIST, JSON.stringify(comment));
    const count = await client.lLen(LIST);
    return res.status(201).json({ comment, count });
  } catch (err) {
    return res.status(502).json({ error: 'store unavailable' });
  }
};
