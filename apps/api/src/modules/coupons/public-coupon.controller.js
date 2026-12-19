const { publicCouponListSchema, publicCouponIdSchema } = require('./public-coupon.schema');
const { listPublicCoupons, getPublicCoupon } = require('./public-coupon.service');

async function listCoupons(req, res, next) {
  const parsed = publicCouponListSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid coupon listing filters.' });
  try {
    const { coupons, pagination } = await listPublicCoupons(parsed.data);
    return res.status(200).json({ success: true, data: coupons, pagination });
  } catch (error) {
    return next(new Error('Public coupon listing failed.'));
  }
}

async function getCoupon(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const id = publicCouponIdSchema.safeParse(req.params.id);
  if (!id.success) return res.status(404).json({ success: false, message: 'Coupon not found.' });
  try {
    const coupon = await getPublicCoupon(id.data);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found.' });
    return res.status(200).json({ success: true, data: { coupon } });
  } catch (error) {
    return next(new Error('Public coupon lookup failed.'));
  }
}

module.exports = { listCoupons, getCoupon };
