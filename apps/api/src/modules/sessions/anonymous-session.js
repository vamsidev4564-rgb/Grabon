const { createHash, randomBytes } = require('node:crypto');
const { nodeEnv } = require('../../config/env');

const secureCookies = nodeEnv === 'production';
const ANONYMOUS_COOKIE_NAME = secureCookies ? '__Host-smartdeals_visitor' : 'smartdeals_visitor';
const ANONYMOUS_SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function anonymousCookieOptions() {
  return { httpOnly: true, secure: secureCookies, sameSite: 'lax', path: '/', maxAge: ANONYMOUS_SESSION_MAX_AGE_MS };
}

function hashAnonymousToken(token) {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

function getOrCreateAnonymousSession(req, res) {
  let token = req.cookies?.[ANONYMOUS_COOKIE_NAME];
  if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) {
    token = randomBytes(32).toString('base64url');
    res.cookie(ANONYMOUS_COOKIE_NAME, token, anonymousCookieOptions());
  }
  // Only the hash is passed to activity and report services.
  return hashAnonymousToken(token);
}

function ensureAnonymousSession(req, res, next) {
  req.anonymousSessionId = getOrCreateAnonymousSession(req, res);
  return next();
}

module.exports = { ANONYMOUS_COOKIE_NAME, ANONYMOUS_SESSION_MAX_AGE_MS, anonymousCookieOptions, hashAnonymousToken, getOrCreateAnonymousSession, ensureAnonymousSession };
