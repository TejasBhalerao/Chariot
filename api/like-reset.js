// One-off admin reset for the like count. Needs the LIKE_RESET_TOKEN env var as a bearer token.
const crypto = require('crypto');
const { createClient } = require('redis');

module.exports = async (req, res) => {
  const expected = process.env.LIKE_RESET_TOKEN || '';
  const given = String(req.headers.authorization || '').replace(/^Bearer /, '');
  if (!expected || given.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const client = createClient({ url: process.env.REDIS_URL });
  client.on('error', () => {});
  try {
    await client.connect();
    await client.set('chariot-likes', '2');
    return res.status(200).json({ count: 2 });
  } catch (err) {
    return res.status(502).json({ error: 'store unavailable' });
  } finally {
    await client.quit().catch(() => {});
  }
};
