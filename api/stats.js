// Read-only summary of the telemetry counts kept by /api/track. Needs the STATS_TOKEN env var as a bearer token.
// GET /api/stats?days=30  (1 to 90, default 30). Days are UTC dates.
// Returns one row per day, newest first, plus totals for the range and all-time likes and shares.

const crypto = require('crypto');
const { createClient } = require('redis');

const PARTS = ['atman', 'buddhi', 'manas', 'indriyas', 'sharira', 'vishaya', 'samsara', 'moksha', 'brahman'];

function dayList(n) {
  const out = [];
  const now = Date.now();
  for (let i = 0; i < n; i++) out.push(new Date(now - i * 86400000).toISOString().slice(0, 10));
  return out;
}

const num = (v) => Number(v) || 0;

module.exports = async (req, res) => {
  const expected = process.env.STATS_TOKEN || '';
  const given = String(req.headers.authorization || '').replace(/^Bearer /, '');
  if (!expected || given.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  if (req.method !== 'GET') return res.status(405).json({ error: 'method not allowed' });
  if (!process.env.REDIS_URL) return res.status(500).json({ error: 'store not configured' });

  const asked = Math.floor(Number(new URL(req.url, 'http://localhost').searchParams.get('days'))) || 30;
  const days = dayList(Math.min(90, Math.max(1, asked)));

  const client = createClient({ url: process.env.REDIS_URL });
  client.on('error', () => {});
  try {
    await client.connect();
    const rows = [];
    let totalSec = 0;
    for (const d of days) {
      const [visits, uv, sec, visitLang, country, taps, sound, starts, dones, reached, stopped] = await Promise.all([
        client.get(`chariot-t:visits:${d}`),
        client.pfCount(`chariot-t:uv:${d}`),
        client.get(`chariot-t:active-sec:${d}`),
        client.hGetAll(`chariot-t:visit-lang:${d}`),
        client.hGetAll(`chariot-t:country:${d}`),
        client.hGetAll(`chariot-t:lesson-taps:${d}`),
        client.hGetAll(`chariot-t:sound:${d}`),
        client.get(`chariot-t:journey-start:${d}`),
        client.get(`chariot-t:journey-done:${d}`),
        client.hGetAll(`chariot-t:journey-reached:${d}`),
        client.hGetAll(`chariot-t:journey-stopped-at:${d}`),
      ]);
      const v = num(visits);
      const s = num(starts);
      const dn = num(dones);
      const soundOn = num(sound.on);
      const soundOff = num(sound.off);
      totalSec += num(sec);
      rows.push({
        day: d,
        visits: v,
        unique_visitors: num(uv),
        avg_active_sec_per_visit: v ? Math.round(num(sec) / v) : null,
        visit_language: { en: num(visitLang.en), mr: num(visitLang.mr) },
        countries: country,
        lesson_taps: Object.fromEntries(PARTS.map((k) => [k, num(taps[k])])),
        sound_toggles: { on: soundOn, off: soundOff },
        journey: {
          starts: s,
          completions: dn,
          completion_rate: s ? Math.round((dn / s) * 1000) / 10 : null,
          reached_part: Object.fromEntries(PARTS.map((k) => [k, num(reached[k])])),
          stopped_on_part: Object.fromEntries(PARTS.map((k) => [k, num(stopped[k])])),
        },
      });
    }
    const totals = rows.reduce((acc, r) => {
      acc.visits += r.visits;
      acc.journey_starts += r.journey.starts;
      acc.journey_completions += r.journey.completions;
      return acc;
    }, { visits: 0, journey_starts: 0, journey_completions: 0 });
    totals.avg_active_sec_per_visit = totals.visits ? Math.round(totalSec / totals.visits) : null;
    totals.completion_rate = totals.journey_starts ? Math.round((totals.journey_completions / totals.journey_starts) * 1000) / 10 : null;
    // Likes and shares are all-time counters from /api/like and /api/share (no per-day history).
    const [likes, shares] = await Promise.all([client.get('chariot-likes'), client.get('chariot-shares')]);
    return res.status(200).json({ days: rows, totals, all_time: { likes: num(likes), shares: num(shares) } });
  } catch (err) {
    return res.status(502).json({ error: 'store unavailable' });
  } finally {
    await client.quit().catch(() => {});
  }
};
