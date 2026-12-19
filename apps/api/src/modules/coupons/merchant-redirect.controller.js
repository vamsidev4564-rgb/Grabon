const { publicCouponIdSchema } = require('./public-coupon.schema');
const { safeMerchantDestination, findRedirectableCoupon, recordMerchantClick } = require('./merchant-redirect.service');
const { getOrCreateAnonymousSession } = require('../sessions/anonymous-session');

function isPrefetch(req) {
  return ['Sec-Purpose', 'Purpose', 'X-Purpose', 'X-Moz'].some((header) =>
    /\b(prefetch|prerender|preview)\b/i.test(req.get(header) || ''));
}

async function redirectToMerchant(req, res, next) {
  res.set('Cache-Control', 'no-store');
  if (isPrefetch(req)) return res.status(204).end();
  const id = publicCouponIdSchema.safeParse(req.params.id);
  if (!id.success) return res.status(404).json({ success: false, message: 'Coupon not found.' });
  try {
    const coupon = await findRedirectableCoupon(id.data);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found.' });
    const destination = safeMerchantDestination(coupon.destinationUrl);
    if (!destination) return next(new Error('Merchant destination is invalid.'));
    const sessionId = getOrCreateAnonymousSession(req, res);
    await recordMerchantClick(coupon, sessionId);
    return res.redirect(302, destination);
  } catch (error) {
    return next(new Error('Merchant redirect failed.'));
  }
}

module.exports = { isPrefetch, redirectToMerchant };
