const express = require('express');
const { requireAdmin } = require('../admin/admin-auth.middleware');
const { listReports, getReport, changeReportStatus } = require('./admin-report.controller');

const router = express.Router();
router.get('/', requireAdmin, listReports);
router.get('/:id', requireAdmin, getReport);
router.patch('/:id/status', requireAdmin, changeReportStatus);

module.exports = router;
