const { publicCouponIdSchema } = require('./public-coupon.schema');
const { findRevealableCoupon, recordCouponReveal } = require('./coupon-reveal.service');
const { getOrCreateAnonymousSession } = require('../sessions/anonymous-session');

async function revealCoupon(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const id = publicCouponIdSchema.safeParse(req.params.id);
  if (!id.success) return res.status(404).json({ success: false, message: 'Coupon not found.' });
  try {
    const coupon = await findRevealableCoupon(id.data);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found.' });
    const sessionId = getOrCreateAnonymousSession(req, res);
    await recordCouponReveal(coupon, sessionId);
    return res.status(200).json({
      success: true, message: 'Coupon code revealed successfully',
      data: { couponId: coupon._id.toString(), couponCode: coupon.couponCode },
    });
  } catch (error) {
    return next(new Error('Coupon reveal failed.'));
  }
}

module.exports = { revealCoupon };
