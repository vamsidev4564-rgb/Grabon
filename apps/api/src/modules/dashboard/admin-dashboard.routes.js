const express = require('express');
const { requireAdmin } = require('../admin/admin-auth.middleware');
const { getDashboardSummary, getRecentCoupons, getExpiringCoupons, getRecentReports } = require('./admin-dashboard.controller');

const router = express.Router();
router.get('/summary', requireAdmin, getDashboardSummary);
router.get('/recent-coupons', requireAdmin, getRecentCoupons);
router.get('/expiring-coupons', requireAdmin, getExpiringCoupons);
router.get('/recent-reports', requireAdmin, getRecentReports);

module.exports = router;
