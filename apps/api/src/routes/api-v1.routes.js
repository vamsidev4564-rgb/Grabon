const express = require('express');
const { isDatabaseReady } = require('../config/database');
const adminAuthRoutes = require('../modules/admin/admin-auth.routes');
const adminStoreRoutes = require('../modules/stores/admin-store.routes');
const publicStoreRoutes = require('../modules/stores/public-store.routes');
const adminCategoryRoutes = require('../modules/categories/admin-category.routes');
const publicCategoryRoutes = require('../modules/categories/public-category.routes');
const adminCouponRoutes = require('../modules/coupons/admin-coupon.routes');
const publicCouponRoutes = require('../modules/coupons/public-coupon.routes');
const anonymousSessionRoutes = require('../modules/sessions/anonymous-session.routes');
const publicTrendingRoutes = require('../modules/analytics/public-trending.routes');
const adminAnalyticsRoutes = require('../modules/analytics/admin-trending.routes');
const adminDashboardRoutes = require('../modules/dashboard/admin-dashboard.routes');
const adminReportRoutes = require('../modules/reports/admin-report.routes');

const router = express.Router();

router.use('/auth', adminAuthRoutes);
router.use('/admin/stores', adminStoreRoutes);
router.use('/stores', publicStoreRoutes);
router.use('/admin/categories', adminCategoryRoutes);
router.use('/categories', publicCategoryRoutes);
router.use('/admin/coupons', adminCouponRoutes);
router.use('/coupons', publicCouponRoutes);
router.use('/sessions', anonymousSessionRoutes);
router.use('/trending', publicTrendingRoutes);
router.use('/admin/analytics', adminAnalyticsRoutes);
router.use('/admin/dashboard', adminDashboardRoutes);
router.use('/admin/reports', adminReportRoutes);

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
    },
  });
});

router.get('/health/ready', (req, res) => {
  const ready = isDatabaseReady();
  res.status(ready ? 200 : 503).json({
    success: ready,
    data: { status: ready ? 'ready' : 'not_ready', database: ready ? 'connected' : 'disconnected' },
  });
});

module.exports = router;
