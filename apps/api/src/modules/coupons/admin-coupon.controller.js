const { createCouponSchema, updateCouponSchema, listCouponsSchema, couponIdSchema, couponDetailsQuerySchema, couponStatusSchema, couponVerificationSchema } = require('./admin-coupon.schema');
const { createAdminCoupon, listAdminCoupons, getAdminCoupon, updateAdminCoupon, updateCouponStatus, updateCouponVerification, deleteAdminCoupon, InvalidCouponReferenceError, InvalidCouponUpdateError } = require('./admin-coupon.service');

async function createCoupon(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const parsed = createCouponSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid coupon details.' });
  try {
    const coupon = await createAdminCoupon(parsed.data, req.admin.id);
    return res.status(201).json({ success: true, data: { coupon } });
  } catch (error) {
    if (error instanceof InvalidCouponReferenceError) {
      return res.status(400).json({ success: false, message: error.message });
    }
    return next(new Error('Coupon creation failed.'));
  }
}

async function listCoupons(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const parsed = listCouponsSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid coupon listing filters.' });
  try {
    const data = await listAdminCoupons(parsed.data);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(new Error('Coupon listing failed.'));
  }
}

async function getCoupon(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const id = couponIdSchema.safeParse(req.params.id);
  const query = couponDetailsQuerySchema.safeParse(req.query);
  if (!id.success || !query.success) {
    return res.status(400).json({ success: false, message: 'Invalid coupon details request.' });
  }
  try {
    const coupon = await getAdminCoupon(id.data, query.data.includeDeleted);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found.' });
    return res.status(200).json({ success: true, data: { coupon } });
  } catch (error) {
    return next(new Error('Coupon lookup failed.'));
  }
}

async function updateCoupon(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const id = couponIdSchema.safeParse(req.params.id);
  const parsed = updateCouponSchema.safeParse(req.body);
  if (!id.success || !parsed.success) {
    return res.status(400).json({ success: false, message: 'Invalid coupon update details.' });
  }
  try {
    const coupon = await updateAdminCoupon(id.data, parsed.data, req.admin.id);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found.' });
    return res.status(200).json({ success: true, data: { coupon } });
  } catch (error) {
    if (error instanceof InvalidCouponReferenceError || error instanceof InvalidCouponUpdateError) {
      return res.status(400).json({ success: false, message: error.message });
    }
    return next(new Error('Coupon update failed.'));
  }
}

async function changeCouponStatus(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const id = couponIdSchema.safeParse(req.params.id);
  const parsed = couponStatusSchema.safeParse(req.body);
  if (!id.success || !parsed.success) return res.status(400).json({ success: false, message: 'Invalid coupon status request.' });
  try {
    const coupon = await updateCouponStatus(id.data, parsed.data.status, req.admin.id);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found.' });
    return res.status(200).json({ success: true, data: { coupon } });
  } catch (error) {
    if (error instanceof InvalidCouponReferenceError || error instanceof InvalidCouponUpdateError) {
      return res.status(400).json({ success: false, message: error.message });
    }
    return next(new Error('Coupon status change failed.'));
  }
}

async function changeCouponVerification(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const id = couponIdSchema.safeParse(req.params.id);
  const parsed = couponVerificationSchema.safeParse(req.body);
  if (!id.success || !parsed.success) {
    return res.status(400).json({ success: false, message: 'Invalid coupon verification request.' });
  }
  try {
    const coupon = await updateCouponVerification(id.data, parsed.data.verificationStatus, req.admin.id);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found.' });
    return res.status(200).json({ success: true, data: { coupon } });
  } catch (error) {
    return next(new Error('Coupon verification change failed.'));
  }
}

async function deleteCoupon(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const id = couponIdSchema.safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ success: false, message: 'Invalid coupon ID.' });
  try {
    const coupon = await deleteAdminCoupon(id.data, req.admin.id);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found.' });
    return res.status(200).json({ success: true, message: 'Coupon deleted successfully.' });
  } catch (error) {
    return next(new Error('Coupon deletion failed.'));
  }
}

module.exports = { createCoupon, listCoupons, getCoupon, updateCoupon, changeCouponStatus, changeCouponVerification, deleteCoupon };
