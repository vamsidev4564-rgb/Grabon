const mongoose = require('mongoose');
const CouponReport = require('../../src/modules/reports/coupon-report.model');

const validReport = () => ({
  couponId: new mongoose.Types.ObjectId(),
  sessionId: ' anonymous-session ',
  reason: 'code_not_working',
  message: ' Code was not accepted. ',
});

test('validates a report with pending review defaults', async () => {
  const report = new CouponReport(validReport());
  await expect(report.validate()).resolves.toBeUndefined();
  expect(report.status).toBe('pending');
  expect(report.message).toBe('Code was not accepted.');
  expect(report.sessionId).toBe('anonymous-session');
  expect(report.reviewedAt).toBeNull();
  expect(report.reviewedBy).toBeNull();
  expect(report.toJSON()).not.toHaveProperty('sessionId');
  expect(report.toObject()).not.toHaveProperty('sessionId');
});

test('requires a coupon, session and supported reason and status', async () => {
  const error = await new CouponReport({
    couponId: 'invalid', sessionId: ' ', reason: 'unknown', status: 'unknown',
  }).validate().catch((e) => e);
  expect(Object.keys(error.errors)).toEqual(expect.arrayContaining(['couponId', 'sessionId', 'reason', 'status']));
});

test('supports administrator review information', async () => {
  const reviewer = new mongoose.Types.ObjectId();
  const report = new CouponReport({
    ...validReport(), status: 'resolved', reviewedAt: new Date(), reviewedBy: reviewer,
  });
  await expect(report.validate()).resolves.toBeUndefined();
  expect(report.reviewedBy.equals(reviewer)).toBe(true);
});

test('declares reporting indexes without a permanent unique restriction', () => {
  const indexes = CouponReport.schema.indexes();
  expect(CouponReport.collection.name).toBe('couponReports');
  expect(CouponReport.schema.path('sessionId').options.select).toBe(false);
  expect(indexes).toEqual(expect.arrayContaining([
    [{ couponId: 1 }, expect.any(Object)],
    [{ sessionId: 1 }, expect.any(Object)],
    [{ status: 1 }, expect.any(Object)],
    [{ createdAt: -1 }, expect.any(Object)],
    [{ couponId: 1, sessionId: 1, createdAt: -1 }, expect.not.objectContaining({ unique: true })],
  ]));
});
