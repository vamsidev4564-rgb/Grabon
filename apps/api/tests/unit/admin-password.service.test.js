const AdminUser = require('../../src/modules/admin/admin-user.model');
const AdminSession = require('../../src/modules/admin/admin-session.model');
const { changeAdminPassword } = require('../../src/modules/admin/admin-password.service');

const id = '507f1f77bcf86cd799439011';
const oldPassword = 'old-test-password';
const newPassword = 'new-test-password';
let admin;

beforeEach(() => {
  admin = {
    passwordHash: 'old-hash',
    comparePassword: jest.fn().mockResolvedValue(true),
    setPassword: jest.fn(async function () { this.passwordHash = 'new-hash'; }),
  };
  jest.spyOn(AdminUser, 'findOne').mockReturnValue({ select: jest.fn().mockResolvedValue(admin) });
  jest.spyOn(AdminUser, 'updateOne').mockResolvedValue({ matchedCount: 1 });
  jest.spyOn(AdminSession, 'updateMany').mockResolvedValue({ modifiedCount: 2 });
});
afterEach(() => jest.restoreAllMocks());

test('verifies the old password, updates the hash and version, and revokes sessions', async () => {
  await expect(changeAdminPassword(id, oldPassword, newPassword)).resolves.toBe('changed');
  expect(admin.comparePassword).toHaveBeenCalledWith(oldPassword);
  expect(admin.setPassword).toHaveBeenCalledWith(newPassword);
  expect(AdminUser.updateOne).toHaveBeenCalledWith(
    { _id: id, status: 'active', passwordHash: 'old-hash' },
    { $set: { passwordHash: 'new-hash' }, $inc: { authVersion: 1 } }, { runValidators: true },
  );
  expect(AdminSession.updateMany).toHaveBeenCalledWith(
    { adminId: id, revokedAt: null }, { $set: { revokedAt: expect.any(Date) } },
  );
});

test('rejects an incorrect current password and an unchanged password', async () => {
  admin.comparePassword.mockResolvedValueOnce(false);
  await expect(changeAdminPassword(id, oldPassword, newPassword)).resolves.toBe('incorrect-password');
  await expect(changeAdminPassword(id, oldPassword, oldPassword)).resolves.toBe('same-password');
  expect(admin.setPassword).not.toHaveBeenCalled();
  expect(AdminUser.updateOne).not.toHaveBeenCalled();
  expect(AdminSession.updateMany).not.toHaveBeenCalled();
});

test('rejects an inactive account or a concurrent password change', async () => {
  AdminUser.findOne.mockReturnValueOnce({ select: jest.fn().mockResolvedValue(null) });
  await expect(changeAdminPassword(id, oldPassword, newPassword)).resolves.toBe('invalid-session');
  AdminUser.updateOne.mockResolvedValue({ matchedCount: 0 });
  await expect(changeAdminPassword(id, oldPassword, newPassword)).resolves.toBe('invalid-session');
  expect(AdminSession.updateMany).not.toHaveBeenCalled();
});

test('keeps the password change effective if recording revocations fails', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  AdminSession.updateMany.mockRejectedValue(new Error('private details'));
  await expect(changeAdminPassword(id, oldPassword, newPassword)).resolves.toBe('changed');
  expect(AdminUser.updateOne).toHaveBeenCalled();
  expect(log).toHaveBeenCalledWith('Session revocation records could not be updated after password change.');
});
