const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { adminSetup } = require('./admin-setup.controller');
const { adminLogin, currentAdmin } = require('./admin-login.controller');
const { adminLogout } = require('./admin-logout.controller');
const { changePassword } = require('./admin-password.controller');
const { requireAdmin } = require('./admin-auth.middleware');

const router = express.Router();
const setupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many setup attempts. Try again later.' },
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Try again later.' },
});
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many password change attempts. Try again later.' },
});

router.post('/setup', setupLimiter, adminSetup);
router.post('/login', loginLimiter, adminLogin);
router.post('/logout', requireAdmin, adminLogout);
router.post('/change-password', requireAdmin, passwordLimiter, changePassword);
router.get('/me', requireAdmin, currentAdmin);

module.exports = router;
