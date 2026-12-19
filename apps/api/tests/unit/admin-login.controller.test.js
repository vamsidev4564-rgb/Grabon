jest.mock('../../src/modules/admin/admin-login.service', () => ({ loginAdmin: jest.fn() }));
const { loginAdmin } = require('../../src/modules/admin/admin-login.service');
const { adminLogin, currentAdmin } = require('../../src/modules/admin/admin-login.controller');
const { ADMIN_COOKIE_NAME, cookieOptions } = require('../../src/modules/admin/admin-session.utils');

async function callLogin(body, origin) {
  const req = { body, get: () => origin };
  const res = { set: jest.fn(), cookie: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await adminLogin(req, res, next);
  return { res, next };
}

beforeEach(() => jest.resetAllMocks());

test('sets an HTTP-only cookie without returning the token in JSON', async () => {
  const admin = { id: '123', name: 'Test', email: 'admin@example.com', role: 'admin' };
  loginAdmin.mockResolvedValue({ admin, token: 'private-token' });
  const { res } = await callLogin({ email: ' ADMIN@EXAMPLE.COM ', password: 'password' });
  expect(loginAdmin).toHaveBeenCalledWith('admin@example.com', 'password');
  expect(res.cookie).toHaveBeenCalledWith(ADMIN_COOKIE_NAME, 'private-token', cookieOptions());
  expect(cookieOptions()).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/' });
  expect(res.json).toHaveBeenCalledWith({ success: true, message: 'Login successful', data: { admin } });
});

test('rejects invalid input, untrusted origins and bad credentials', async () => {
  expect((await callLogin({ email: 'bad', password: 'password' })).res.status).toHaveBeenCalledWith(400);
  const body = { email: 'admin@example.com', password: 'password' };
  expect((await callLogin(body, 'https://evil.example')).res.status).toHaveBeenCalledWith(403);
  loginAdmin.mockResolvedValue(null);
  const { res } = await callLogin(body);
  expect(res.status).toHaveBeenCalledWith(401);
  expect(res.cookie).not.toHaveBeenCalled();
});

test('returns current administrator without caching', () => {
  const res = { set: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn() };
  const admin = { id: '123' };
  currentAdmin({ admin }, res);
  expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { admin } });
});
