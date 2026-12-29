// Visit and journey telemetry: counts only, stored in Upstash Redis (REDIS_URL) under chariot-t:* keys.
// No IP address, cookie or personal data is stored. The visitor id is random per browser; only a hash
// of it goes in a HyperLogLog (for unique visitors). Country comes from Vercel's x-vercel-ip-country header.
// Days are UTC dates (YYYY-MM-DD).
// POST /api/track  body: JSON { "e": name, ...props }, sent as text/plain so browsers need no preflight.
//   visit          { visitor, lang }      one per page load
//   time           { sec }                active seconds since the last flush
//   lesson         { key }                a tap on one of the nine parts (scene or bar)
//   sound          { on }                 sound button toggled
//   journey_start  {}                     Begin pressed
//   journey_part   { key }                a journey part started playing
//   journey_stop   { key }                journey left before its end, on that part
//   journey_done   {}                     journey reached its end

const crypto = require('crypto');
const { createClient } = require('redis');

const PARTS = ['atman', 'buddhi', 'manas', 'indriyas', 'sharira', 'vishaya', 'samsara', 'moksha', 'brahman'];
const LANGS = ['en', 'mr'];
// Backstop against scripted spam: total events per minute across all visitors (no per-IP tracking).
const RATE_PER_MIN = 600;
const MAX_SEC_PER_FLUSH = 4 * 60 * 60;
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

function day() {
  return new Date().toISOString().slice(0, 10);
}

function countryOf(req) {
  const c = String(req.headers['x-vercel-ip-country'] || '').toUpperCase();
  return /^[A-Z]{2}$/.test(c) ? c : 'unknown';
}

function hashVisitor(visitor) {
  return crypto.createHash('sha256').update(visitor).digest('hex');
}

function readBody(req) {
  const b = req.body;
  if (b && typeof b === 'object' && !Buffer.isBuffer(b)) return b;
  const text = Buffer.isBuffer(b) ? b.toString('utf8') : typeof b === 'string' ? b : '';
  if (text.length === 0 || text.length > 2000) return null;
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? parsed : null;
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
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (!process.env.REDIS_URL) {
    return res.status(500).json({ error: 'store not configured' });
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'method not allowed' });
  }

  const body = readBody(req);
  if (!body) return res.status(400).json({ error: 'bad body' });

  try {
    const client = await getClient();

    const minute = Math.floor(Date.now() / 60000);
    const rateKey = `chariot-t:rate:${minute}`;
    const seen = await client.incr(rateKey);
    if (seen === 1) await client.expire(rateKey, 120);
    if (seen > RATE_PER_MIN) return res.status(429).end();

    const d = day();
    switch (body.e) {
      case 'visit': {
        const lang = LANGS.includes(body.lang) ? body.lang : 'en';
        await client.incr(`chariot-t:visits:${d}`);
        await client.hIncrBy(`chariot-t:visit-lang:${d}`, lang, 1);
        await client.hIncrBy(`chariot-t:country:${d}`, countryOf(req), 1);
        const visitor = typeof body.visitor === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(body.visitor) ? body.visitor : null;
        if (visitor) await client.pfAdd(`chariot-t:uv:${d}`, hashVisitor(visitor));
        break;
      }
      case 'time': {
        const sec = Math.min(MAX_SEC_PER_FLUSH, Math.max(0, Math.round(Number(body.sec)) || 0));
        if (sec > 0) await client.incrBy(`chariot-t:active-sec:${d}`, sec);
        break;
      }
      case 'lesson': {
        if (!PARTS.includes(body.key)) return res.status(400).json({ error: 'unknown part' });
        await client.hIncrBy(`chariot-t:lesson-taps:${d}`, body.key, 1);
        break;
      }
      case 'sound': {
        if (typeof body.on !== 'boolean') return res.status(400).json({ error: 'bad sound' });
        await client.hIncrBy(`chariot-t:sound:${d}`, body.on ? 'on' : 'off', 1);
        break;
      }
      case 'journey_start':
        await client.incr(`chariot-t:journey-start:${d}`);
        break;
      case 'journey_part': {
        if (!PARTS.includes(body.key)) return res.status(400).json({ error: 'unknown part' });
        await client.hIncrBy(`chariot-t:journey-reached:${d}`, body.key, 1);
        break;
      }
      case 'journey_stop': {
        if (!PARTS.includes(body.key)) return res.status(400).json({ error: 'unknown part' });
        await client.hIncrBy(`chariot-t:journey-stopped-at:${d}`, body.key, 1);
        break;
      }
      case 'journey_done':
        await client.incr(`chariot-t:journey-done:${d}`);
        break;
      default:
        return res.status(400).json({ error: 'unknown event' });
    }
    return res.status(204).end();
  } catch (err) {
    return res.status(502).json({ error: 'store unavailable' });
  }
};
