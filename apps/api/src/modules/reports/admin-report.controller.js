const { listAdminReportsSchema, adminReportIdSchema, updateAdminReportStatusSchema } = require('./admin-report.schema');
const { listAdminReports, getAdminReport, updateAdminReportStatus } = require('./admin-report.service');

async function listReports(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const parsed = listAdminReportsSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid report listing filters.' });
  try {
    const data = await listAdminReports(parsed.data);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(new Error('Report listing failed.'));
  }
}

async function getReport(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const id = adminReportIdSchema.safeParse(req.params.id);
  if (!id.success) return res.status(404).json({ success: false, message: 'Report not found.' });
  try {
    const report = await getAdminReport(id.data);
    if (!report) return res.status(404).json({ success: false, message: 'Report not found.' });
    return res.status(200).json({ success: true, data: { report } });
  } catch (error) {
    return next(new Error('Report lookup failed.'));
  }
}

async function changeReportStatus(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const id = adminReportIdSchema.safeParse(req.params.id);
  const body = updateAdminReportStatusSchema.safeParse(req.body);
  if (!id.success) return res.status(404).json({ success: false, message: 'Report not found.' });
  if (!body.success) return res.status(400).json({ success: false, message: 'Invalid report status.' });
  try {
    const report = await updateAdminReportStatus(id.data, body.data.status, req.admin.id);
    if (!report) return res.status(404).json({ success: false, message: 'Report not found.' });
    return res.status(200).json({ success: true, data: { report } });
  } catch (error) {
    return next(new Error('Report status update failed.'));
  }
}

module.exports = { listReports, getReport, changeReportStatus };
