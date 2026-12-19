const { getAdminDashboardSummary, getRecentAdminCoupons, getExpiringAdminCoupons, getRecentAdminReports } = require('./admin-dashboard.service');
const { z } = require('zod');

const recentCouponsQuery = z.object({
  limit: z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger).refine((value) => value <= 100).default(10),
}).strict();
const expiringCouponsQuery = z.object({
  days: z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger).refine((value) => value <= 90).default(7),
}).strict();
const recentReportsQuery = z.object({
  limit: z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger).refine((value) => value <= 100).default(10),
}).strict();

async function getDashboardSummary(req, res, next) {
  res.set('Cache-Control', 'no-store');
  try {
    const summary = await getAdminDashboardSummary();
    return res.status(200).json({ success: true, data: summary });
  } catch (error) {
    return next(new Error('Dashboard summary lookup failed.'));
  }
}

async function getRecentCoupons(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const parsed = recentCouponsQuery.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid recent coupon filters.' });
  try {
    const coupons = await getRecentAdminCoupons(parsed.data.limit);
    return res.status(200).json({ success: true, data: { coupons } });
  } catch (error) {
    return next(new Error('Recent coupons lookup failed.'));
  }
}

async function getExpiringCoupons(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const parsed = expiringCouponsQuery.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid expiring coupon filters.' });
  try {
    const coupons = await getExpiringAdminCoupons(parsed.data.days);
    return res.status(200).json({ success: true, data: { coupons, days: parsed.data.days } });
  } catch (error) {
    return next(new Error('Expiring coupons lookup failed.'));
  }
}

async function getRecentReports(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const parsed = recentReportsQuery.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid recent report filters.' });
  try {
    const reports = await getRecentAdminReports(parsed.data.limit);
    return res.status(200).json({ success: true, data: { reports } });
  } catch (error) {
    return next(new Error('Recent reports lookup failed.'));
  }
}

module.exports = { getDashboardSummary, getRecentCoupons, getExpiringCoupons, getRecentReports };
