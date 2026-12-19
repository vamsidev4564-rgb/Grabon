const { publicCouponIdSchema } = require('../coupons/public-coupon.schema');
const { submitCouponReportSchema } = require('./public-report.schema');
const { submitCouponReport, DuplicateCouponReportError } = require('./public-report.service');
const { getOrCreateAnonymousSession } = require('../sessions/anonymous-session');

async function createCouponReport(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const couponId = publicCouponIdSchema.safeParse(req.params.id);
  const body = submitCouponReportSchema.safeParse(req.body);
  if (!couponId.success) return res.status(404).json({ success: false, message: 'Coupon not found.' });
  if (!body.success) return res.status(400).json({ success: false, message: 'Invalid coupon report details.' });
  try {
    const sessionId = getOrCreateAnonymousSession(req, res);
    const report = await submitCouponReport({ couponId: couponId.data, sessionId, ...body.data });
    if (!report) return res.status(404).json({ success: false, message: 'Coupon not found.' });
    return res.status(201).json({
      success: true,
      message: 'Your report has been submitted successfully',
      data: { reportId: report._id.toString(), status: report.status },
    });
  } catch (error) {
    if (error instanceof DuplicateCouponReportError) {
      return res.status(409).json({ success: false, message: 'A report for this coupon was already submitted within the last 24 hours.' });
    }
    return next(new Error('Coupon report submission failed.'));
  }
}

module.exports = { createCouponReport };
