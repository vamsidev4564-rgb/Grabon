const { createSessionToken, cookieOptions, isTrustedOrigin } = require('../../src/modules/admin/admin-session.utils');
const { frontendUrl } = require('../../src/config/env');

test('generates distinct opaque tokens and restricts origins', () => {
  const first = createSessionToken();
  expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(createSessionToken()).not.toBe(first);
  expect(isTrustedOrigin(new URL(frontendUrl).origin)).toBe(true);
  expect(isTrustedOrigin('https://evil.example')).toBe(false);
  expect(isTrustedOrigin(undefined)).toBe(false);
});

test('production cookies are secure and host-only', () => {
  jest.doMock('../../src/config/env', () => ({ nodeEnv: 'production', frontendUrl: 'https://example.com' }));
  try {
    jest.isolateModules(() => {
      const production = require('../../src/modules/admin/admin-session.utils');
      expect(production.ADMIN_COOKIE_NAME).toBe('__Host-smartdeals_admin');
      expect(production.cookieOptions()).toEqual({
        httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 8 * 60 * 60 * 1000,
      });
    });
  } finally {
    jest.dontMock('../../src/config/env');
  }
  expect(cookieOptions().httpOnly).toBe(true);
});
