const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { listCoupons, getCoupon } = require('./public-coupon.controller');
const { revealCoupon } = require('./coupon-reveal.controller');
const { redirectToMerchant } = require('./merchant-redirect.controller');
const { createCouponReport } = require('../reports/public-report.controller');

const router = express.Router();
const revealLimiter = rateLimit({
  windowMs: 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { success: false, message: 'Too many coupon reveal attempts. Try again later.' },
});
const redirectLimiter = rateLimit({
  windowMs: 60 * 1000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { success: false, message: 'Too many merchant redirect attempts. Try again later.' },
});
const reportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { success: false, message: 'Too many report attempts. Try again later.' },
});
const noStore = (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); };

router.get('/', listCoupons);
router.get('/:id', getCoupon);
router.post('/:id/reveal', noStore, revealLimiter, revealCoupon);
router.head('/:id/redirect', noStore, (req, res) => res.set('Allow', 'GET').status(405).end());
router.get('/:id/redirect', noStore, redirectLimiter, redirectToMerchant);
router.post('/:id/reports', noStore, reportLimiter, createCouponReport);

module.exports = router;
