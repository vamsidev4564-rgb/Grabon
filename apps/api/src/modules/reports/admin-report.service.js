const CouponReport = require('./coupon-report.model');

const SORTS = {
  latest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
};

async function listAdminReports({ status, reason, couponId, page, limit, sort }) {
  const filter = {};
  if (status) filter.status = status;
  if (reason) filter.reason = reason;
  if (couponId) filter.couponId = couponId;
  const [reports, total] = await Promise.all([
    CouponReport.find(filter)
      .select('couponId reason message status reviewedAt reviewedBy createdAt updatedAt')
      .populate({ path: 'couponId', select: 'title storeId', populate: { path: 'storeId', select: 'name slug' } })
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    CouponReport.countDocuments(filter),
  ]);
  return { reports, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

async function getAdminReport(id) {
  return CouponReport.findOne({ _id: id })
    .select('couponId reason message status reviewedAt reviewedBy createdAt updatedAt')
    .populate({ path: 'couponId', select: 'title storeId', populate: { path: 'storeId', select: 'name slug' } })
    .populate('reviewedBy', 'name')
    .lean();
}

async function updateAdminReportStatus(id, status, adminId, now = new Date()) {
  const review = status === 'pending'
    ? { reviewedAt: null, reviewedBy: null }
    : { reviewedAt: now, reviewedBy: adminId };
  return CouponReport.findOneAndUpdate(
    { _id: id },
    { $set: { status, ...review } },
    { new: true, runValidators: true },
  )
    .select('couponId reason message status reviewedAt reviewedBy createdAt updatedAt')
    .populate({ path: 'couponId', select: 'title storeId', populate: { path: 'storeId', select: 'name slug' } })
    .populate('reviewedBy', 'name')
    .lean();
}

module.exports = { listAdminReports, getAdminReport, updateAdminReportStatus };
