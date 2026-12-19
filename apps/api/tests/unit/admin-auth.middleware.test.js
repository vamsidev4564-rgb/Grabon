const AdminUser = require('../../src/modules/admin/admin-user.model');
const AdminSession = require('../../src/modules/admin/admin-session.model');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const { ADMIN_COOKIE_NAME } = require('../../src/modules/admin/admin-session.utils');
const { frontendUrl } = require('../../src/config/env');

const token = 'a'.repeat(43);
const admin = { _id: '507f1f77bcf86cd799439011', name: 'Test', email: 'admin@example.com', role: 'admin' };

async function callAuth({ cookie = token, method = 'GET', origin } = {}) {
  const req = { cookies: { [ADMIN_COOKIE_NAME]: cookie }, method, get: () => origin };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await requireAdmin(req, res, next);
  return { req, res, next };
}

beforeEach(() => {
  jest.spyOn(AdminSession, 'findOneAndUpdate').mockResolvedValue({ _id: 'session-id', adminId: admin._id });
  jest.spyOn(AdminUser, 'findOne').mockReturnValue({ select: jest.fn().mockResolvedValue(admin) });
});
afterEach(() => jest.restoreAllMocks());

test('authenticates only a valid, unrevoked, unexpired session and active admin', async () => {
  const { req, next } = await callAuth();
  expect(AdminSession.findOneAndUpdate).toHaveBeenCalledWith(
    { sessionTokenHash: AdminSession.hashToken(token), revokedAt: null, expiresAt: { $gt: expect.any(Date) } },
    { $set: { lastActivityAt: expect.any(Date) } }, { new: true },
  );
  expect(AdminUser.findOne).toHaveBeenCalledWith({ _id: admin._id, status: 'active' });
  expect(req.admin).toEqual({ id: admin._id, name: admin.name, email: admin.email, role: admin.role });
  expect(next).toHaveBeenCalledWith();
});

test('rejects missing or malformed cookies and expired sessions', async () => {
  expect((await callAuth({ cookie: 'invalid' })).res.status).toHaveBeenCalledWith(401);
  expect(AdminSession.findOneAndUpdate).not.toHaveBeenCalled();
  AdminSession.findOneAndUpdate.mockResolvedValue(null);
  expect((await callAuth()).res.status).toHaveBeenCalledWith(401);
});

test('rejects inactive administrators', async () => {
  AdminUser.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });
  expect((await callAuth()).res.status).toHaveBeenCalledWith(401);
});

test('rejects sessions issued before a password change', async () => {
  AdminSession.findOneAndUpdate.mockResolvedValue({ _id: 'session-id', adminId: admin._id, authVersion: 0 });
  AdminUser.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue({ ...admin, authVersion: 1 }) });
  const { res, next } = await callAuth();
  expect(res.status).toHaveBeenCalledWith(401);
  expect(next).not.toHaveBeenCalled();
});

test('requires a trusted origin for cookie-authenticated writes', async () => {
  expect((await callAuth({ method: 'POST' })).res.status).toHaveBeenCalledWith(403);
  expect((await callAuth({ method: 'POST', origin: 'https://evil.example' })).res.status).toHaveBeenCalledWith(403);
  expect((await callAuth({ method: 'POST', origin: new URL(frontendUrl).origin })).next).toHaveBeenCalledWith();
});

test('sanitizes database failures', async () => {
  AdminSession.findOneAndUpdate.mockRejectedValue(new Error('private details'));
  expect((await callAuth()).next).toHaveBeenCalledWith(new Error('Administrator authentication failed.'));
});
