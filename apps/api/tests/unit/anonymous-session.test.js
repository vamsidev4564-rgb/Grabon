const { createHash } = require('node:crypto');
const express = require('express');
const {
  ANONYMOUS_COOKIE_NAME, ANONYMOUS_SESSION_MAX_AGE_MS, anonymousCookieOptions, ensureAnonymousSession,
} = require('../../src/modules/sessions/anonymous-session');
const routes = require('../../src/modules/sessions/anonymous-session.routes');

function runMiddleware(cookies) {
  const req = { cookies };
  const res = { cookie: jest.fn() };
  const next = jest.fn();
  ensureAnonymousSession(req, res, next);
  return { req, res, next };
}

test('issues an opaque HTTP-only cookie and passes only its hash downstream', () => {
  const { req, res, next } = runMiddleware({});
  const [name, token, options] = res.cookie.mock.calls[0];
  expect(name).toBe(ANONYMOUS_COOKIE_NAME);
  expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(options).toEqual({ ...anonymousCookieOptions(), httpOnly: true, sameSite: 'lax', path: '/', maxAge: ANONYMOUS_SESSION_MAX_AGE_MS });
  expect(req.anonymousSessionId).toBe(createHash('sha256').update(token).digest('hex'));
  expect(next).toHaveBeenCalledTimes(1);
  expect(runMiddleware({}).res.cookie.mock.calls[0][1]).not.toBe(token);
});

test('reuses a valid cookie and replaces malformed cookies', () => {
  const token = 'A'.repeat(43);
  const existing = runMiddleware({ [ANONYMOUS_COOKIE_NAME]: token });
  expect(existing.res.cookie).not.toHaveBeenCalled();
  expect(existing.req.anonymousSessionId).toBe(createHash('sha256').update(token).digest('hex'));
  for (const value of ['', 'bad', ['bad'], { token }]) {
    expect(runMiddleware({ [ANONYMOUS_COOKIE_NAME]: value }).res.cookie).toHaveBeenCalledTimes(1);
  }
});

test('production uses a secure host-only cookie', () => {
  jest.doMock('../../src/config/env', () => ({ nodeEnv: 'production' }));
  try {
    jest.isolateModules(() => {
      const production = require('../../src/modules/sessions/anonymous-session');
      expect(production.ANONYMOUS_COOKIE_NAME).toBe('__Host-smartdeals_visitor');
      expect(production.anonymousCookieOptions()).toEqual({
        httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: ANONYMOUS_SESSION_MAX_AGE_MS,
      });
    });
  } finally {
    jest.dontMock('../../src/config/env');
  }
});

test('bootstraps a session without returning the token in JSON', () => {
  const route = routes.stack.find((layer) => layer.route?.path === '/anonymous').route;
  expect(route.methods.post).toBe(true);
  expect(route.stack[0].handle).toBe(ensureAnonymousSession);
  const res = {
    cookie: express.response.cookie, append: jest.fn(), set: jest.fn(),
    status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis(),
  };
  const req = { cookies: {} };
  res.req = req;
  route.stack[0].handle(req, res, () => route.stack[1].handle(req, res));
  expect(res.append).toHaveBeenCalledWith('Set-Cookie', expect.stringContaining('HttpOnly'));
  expect(res.append.mock.calls[0][1]).toContain('SameSite=Lax');
  expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true });
});
