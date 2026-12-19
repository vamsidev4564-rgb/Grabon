const { publicTrendingSchema } = require('./public-trending.schema');
const { listPublicTrending } = require('./public-trending.service');

async function getPublicTrending(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const parsed = publicTrendingSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid trending filters.' });
  try {
    const { coupons, period } = await listPublicTrending(parsed.data);
    return res.status(200).json({ success: true, data: coupons, period });
  } catch (error) {
    return next(new Error('Trending lookup failed.'));
  }
}

module.exports = { getPublicTrending };
