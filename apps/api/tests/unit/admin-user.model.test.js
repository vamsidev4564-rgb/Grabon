const AdminUser = require('../../src/modules/admin/admin-user.model');

test('hashes and compares passwords without exposing the hash', async () => {
  const admin = new AdminUser({ name: ' Platform Admin ', email: ' ADMIN@Example.com ' });
  await admin.setPassword('A private test password');
  await expect(admin.validate()).resolves.toBeUndefined();
  expect(admin.name).toBe('Platform Admin');
  expect(admin.email).toBe('admin@example.com');
  expect(admin.role).toBe('admin');
  expect(admin.status).toBe('active');
  expect(admin.lastLoginAt).toBeNull();
  expect(admin.passwordHash).toMatch(/^\$2[ab]\$12\$/);
  await expect(admin.comparePassword('A private test password')).resolves.toBe(true);
  await expect(admin.comparePassword('Wrong password')).resolves.toBe(false);
  expect(admin.toJSON()).not.toHaveProperty('passwordHash');
  expect(admin.toObject()).not.toHaveProperty('passwordHash');
}, 15000);

test('rejects plaintext hashes and invalid account fields', async () => {
  const error = await new AdminUser({
    name: '', email: 'invalid', passwordHash: 'plaintext', role: 'owner', status: 'unknown',
  }).validate().catch((e) => e);
  expect(Object.keys(error.errors)).toEqual(expect.arrayContaining([
    'name', 'email', 'passwordHash', 'role', 'status',
  ]));
});

test('requires a hash and rejects passwords beyond bcrypt’s byte limit', async () => {
  const admin = new AdminUser({ name: 'Admin', email: 'admin@example.com' });
  const error = await admin.validate().catch((e) => e);
  expect(error.errors.passwordHash).toBeDefined();
  await expect(admin.setPassword('')).rejects.toThrow('72 UTF-8 bytes');
  await expect(admin.setPassword('é'.repeat(37))).rejects.toThrow('72 UTF-8 bytes');
  await expect(admin.comparePassword('test')).rejects.toThrow('explicitly selected');
});

test('declares a normalized unique email index and hides hashes by default', () => {
  expect(AdminUser.collection.name).toBe('adminUsers');
  expect(AdminUser.schema.path('passwordHash').options.select).toBe(false);
  expect(AdminUser.schema.indexes()).toEqual(expect.arrayContaining([
    [{ email: 1 }, expect.objectContaining({ unique: true })],
    [{ status: 1 }, expect.any(Object)],
  ]));
});
