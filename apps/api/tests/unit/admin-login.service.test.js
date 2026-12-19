const bcrypt = require('bcrypt');
const AdminUser = require('../../src/modules/admin/admin-user.model');
const AdminSession = require('../../src/modules/admin/admin-session.model');
const { loginAdmin } = require('../../src/modules/admin/admin-login.service');
const { SESSION_DURATION_MS } = require('../../src/modules/admin/admin-session.utils');

const admin = {
  _id: '507f1f77bcf86cd799439011', name: 'Test Admin', email: 'admin@example.com',
  role: 'admin', status: 'active', authVersion: 3, passwordHash: 'stored-hash', comparePassword: jest.fn(),
};

beforeEach(() => {
  admin.status = 'active';
  admin.comparePassword.mockReset().mockResolvedValue(true);
  jest.spyOn(AdminUser, 'findOne').mockReturnValue({ select: jest.fn().mockResolvedValue(admin) });
  jest.spyOn(AdminUser, 'updateOne').mockResolvedValue({ matchedCount: 1 });
  jest.spyOn(AdminSession, 'create').mockResolvedValue({});
});

afterEach(() => jest.restoreAllMocks());

test('creates a random session and stores only its hash', async () => {
  const result = await loginAdmin(admin.email, 'test-password');
  expect(AdminUser.findOne).toHaveBeenCalledWith({ email: admin.email });
  expect(admin.comparePassword).toHaveBeenCalledWith('test-password');
  expect(result.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(result.admin).toEqual({ id: admin._id, name: admin.name, email: admin.email, role: 'admin' });
  const session = AdminSession.create.mock.calls[0][0];
  expect(session.authVersion).toBe(3);
  expect(session.sessionTokenHash).toBe(AdminSession.hashToken(result.token));
  expect(session.sessionTokenHash).not.toBe(result.token);
  expect(session.expiresAt.getTime() - session.lastActivityAt.getTime()).toBe(SESSION_DURATION_MS);
});

test.each(['wrong password', 'inactive account'])('rejects %s', async (reason) => {
  if (reason === 'wrong password') admin.comparePassword.mockResolvedValue(false);
  else admin.status = 'inactive';
  await expect(loginAdmin(admin.email, 'test-password')).resolves.toBeNull();
  expect(AdminSession.create).not.toHaveBeenCalled();
});

test('checks a dummy hash for an unknown account', async () => {
  AdminUser.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });
  const compare = jest.spyOn(bcrypt, 'compare').mockResolvedValue(false);
  await expect(loginAdmin('missing@example.com', 'test-password')).resolves.toBeNull();
  expect(compare).toHaveBeenCalledWith('test-password', expect.stringMatching(/^\$2b\$12\$/));
  expect(AdminSession.create).not.toHaveBeenCalled();
});

test('rejects a login if the account changed during verification', async () => {
  AdminUser.updateOne.mockResolvedValue({ matchedCount: 0 });
  await expect(loginAdmin(admin.email, 'test-password')).resolves.toBeNull();
  expect(AdminSession.create).not.toHaveBeenCalled();
});
