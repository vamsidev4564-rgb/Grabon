const AdminUser = require('../../src/modules/admin/admin-user.model');
const AdminSession = require('../../src/modules/admin/admin-session.model');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const { adminLogout } = require('../../src/modules/admin/admin-logout.controller');
const { ADMIN_COOKIE_NAME, clearCookieOptions } = require('../../src/modules/admin/admin-session.utils');
const { frontendUrl } = require('../../src/config/env');
const routes = require('../../src/modules/admin/admin-auth.routes');

const token = 'a'.repeat(43);
const adminId = '507f1f77bcf86cd799439011';

function response() {
  return {
    set: jest.fn(), clearCookie: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis(),
  };
}

function request(origin = new URL(frontendUrl).origin) {
  return { method: 'POST', cookies: { [ADMIN_COOKIE_NAME]: token }, get: () => origin };
}

afterEach(() => jest.restoreAllMocks());

test('logout revokes the current session and clears its cookie', async () => {
  let revoked = false;
  jest.spyOn(AdminSession, 'findOneAndUpdate').mockImplementation(async (filter) => {
    expect(filter.sessionTokenHash).toBe(AdminSession.hashToken(token));
    return revoked ? null : { _id: 'session-id', adminId };
  });
  jest.spyOn(AdminUser, 'findOne').mockReturnValue({
    select: jest.fn().mockResolvedValue({ _id: adminId, name: 'Test', email: 'admin@example.com', role: 'admin' }),
  });
  jest.spyOn(AdminSession, 'updateOne').mockImplementation(async (filter, update) => {
    expect(filter).toEqual({ _id: 'session-id', adminId, revokedAt: null });
    expect(update.$set.revokedAt).toBeInstanceOf(Date);
    revoked = true;
    return { matchedCount: 1 };
  });

  const req = request();
  const res = response();
  const next = jest.fn();
  await requireAdmin(req, res, next);
  expect(next).toHaveBeenCalledWith();
  await adminLogout(req, res, next);
  expect(res.clearCookie).toHaveBeenCalledWith(ADMIN_COOKIE_NAME, clearCookieOptions());
  expect(clearCookieOptions()).not.toHaveProperty('maxAge');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, message: 'Logout successful' });

  const afterLogout = response();
  await requireAdmin(request(), afterLogout, jest.fn());
  expect(afterLogout.status).toHaveBeenCalledWith(401);
});

test('does not claim success or clear the cookie if revocation fails', async () => {
  jest.spyOn(AdminSession, 'updateOne').mockRejectedValue(new Error('private database error'));
  const res = response();
  const next = jest.fn();
  await adminLogout({ adminSessionId: 'session-id', admin: { id: adminId } }, res, next);
  expect(res.clearCookie).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledWith(new Error('Administrator logout failed.'));
});

test('requires authentication and a trusted origin before logout', async () => {
  const route = routes.stack.find((layer) => layer.route?.path === '/logout').route;
  expect(route.methods.post).toBe(true);
  expect(route.stack[0].handle).toBe(requireAdmin);
  const res = response();
  await requireAdmin(request('https://evil.example'), res, jest.fn());
  expect(res.status).toHaveBeenCalledWith(403);
  expect(res.clearCookie).not.toHaveBeenCalled();
});
