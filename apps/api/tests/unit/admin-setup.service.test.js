const AdminUser = require('../../src/modules/admin/admin-user.model');
const AdminSetupState = require('../../src/modules/admin/admin-setup-state.model');
const { createInitialAdmin, SetupUnavailableError } = require('../../src/modules/admin/admin-setup.service');

const details = { name: 'Test Admin', email: 'admin@example.com', password: 'a-long-test-password' };

beforeEach(() => {
  jest.spyOn(AdminUser, 'exists').mockResolvedValue(null);
  jest.spyOn(AdminUser.prototype, 'setPassword').mockResolvedValue();
  jest.spyOn(AdminUser.prototype, 'save').mockResolvedValue();
  jest.spyOn(AdminSetupState, 'create').mockResolvedValue();
});

afterEach(() => jest.restoreAllMocks());

test('claims setup and saves a server-controlled administrator', async () => {
  const admin = await createInitialAdmin(details);
  expect(AdminUser.prototype.setPassword).toHaveBeenCalledWith(details.password);
  expect(AdminSetupState.create).toHaveBeenCalledWith({ _id: 'initial-admin', createdAt: expect.any(Date) });
  expect(AdminUser.prototype.save).toHaveBeenCalledTimes(1);
  expect(admin).toEqual({ id: expect.any(String), name: details.name, email: details.email, role: 'admin' });
  expect(admin).not.toHaveProperty('password');
});

test('an existing administrator prevents setup', async () => {
  AdminUser.exists.mockResolvedValue({ _id: 'existing' });
  await expect(createInitialAdmin(details)).rejects.toBeInstanceOf(SetupUnavailableError);
  expect(AdminSetupState.create).not.toHaveBeenCalled();
  expect(AdminUser.prototype.save).not.toHaveBeenCalled();
});

test('a duplicate permanent claim prevents concurrent or later setup', async () => {
  AdminSetupState.create.mockRejectedValue(Object.assign(new Error('duplicate'), { code: 11000 }));
  await expect(createInitialAdmin(details)).rejects.toBeInstanceOf(SetupUnavailableError);
  expect(AdminUser.prototype.save).not.toHaveBeenCalled();
});

test('a failed save leaves the permanent claim in place', async () => {
  AdminUser.prototype.save.mockRejectedValue(new Error('save failed'));
  await expect(createInitialAdmin(details)).rejects.toThrow('save failed');
  expect(AdminSetupState.create).toHaveBeenCalledTimes(1);
});
