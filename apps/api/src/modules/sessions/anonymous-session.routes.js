const express = require('express');
const { ensureAnonymousSession } = require('./anonymous-session');

const router = express.Router();

router.post('/anonymous', ensureAnonymousSession, (req, res) => {
  res.set('Cache-Control', 'no-store');
  return res.status(200).json({ success: true });
});

module.exports = router;
