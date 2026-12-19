const { listAdminTrending } = require('./admin-trending.service');

async function getAdminTrending(req, res, next) {
  res.set('Cache-Control', 'no-store');
  try {
    const { coupons, period } = await listAdminTrending();
    return res.status(200).json({ success: true, data: coupons, period });
  } catch (error) {
    return next(new Error('Admin trending analytics lookup failed.'));
  }
}

module.exports = { getAdminTrending };
