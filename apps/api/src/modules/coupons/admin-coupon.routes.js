const express = require('express');
const { requireAdmin } = require('../admin/admin-auth.middleware');
const { createCoupon, listCoupons, getCoupon, updateCoupon, changeCouponStatus, changeCouponVerification, deleteCoupon } = require('./admin-coupon.controller');

const router = express.Router();
router.post('/', requireAdmin, createCoupon);
router.get('/', requireAdmin, listCoupons);
router.get('/:id', requireAdmin, getCoupon);
router.patch('/:id', requireAdmin, updateCoupon);
router.patch('/:id/status', requireAdmin, changeCouponStatus);
router.patch('/:id/verification', requireAdmin, changeCouponVerification);
router.delete('/:id', requireAdmin, deleteCoupon);

module.exports = router;
