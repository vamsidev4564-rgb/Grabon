const { randomBytes } = require('node:crypto');
const { frontendUrl, nodeEnv } = require('../../config/env');

const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
const secureCookies = nodeEnv === 'production';
const ADMIN_COOKIE_NAME = secureCookies ? '__Host-smartdeals_admin' : 'smartdeals_admin';
const trustedOrigin = new URL(frontendUrl).origin;

function createSessionToken() {
  return randomBytes(32).toString('base64url');
}

function clearCookieOptions() {
  return { httpOnly: true, secure: secureCookies, sameSite: 'lax', path: '/' };
}

function cookieOptions() {
  return { ...clearCookieOptions(), maxAge: SESSION_DURATION_MS };
}

function isTrustedOrigin(origin) {
  return typeof origin === 'string' && origin === trustedOrigin;
}

function publicAdmin(admin) {
  return { id: admin._id.toString(), name: admin.name, email: admin.email, role: admin.role };
}

module.exports = {
  ADMIN_COOKIE_NAME, SESSION_DURATION_MS, createSessionToken, cookieOptions, clearCookieOptions, isTrustedOrigin, publicAdmin,
};
