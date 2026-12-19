const express = require('express');
const { requireAdmin } = require('../admin/admin-auth.middleware');
const { getAdminTrending } = require('./admin-trending.controller');

const router = express.Router();
router.get('/trending', requireAdmin, getAdminTrending);

module.exports = router;
