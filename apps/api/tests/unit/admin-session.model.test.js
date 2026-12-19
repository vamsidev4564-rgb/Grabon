const mongoose = require('mongoose');
const AdminSession = require('../../src/modules/admin/admin-session.model');

test('hashes tokens deterministically and validates a session', async () => {
  const hash = AdminSession.hashToken('abc');
  expect(hash).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  const session = new AdminSession({
    adminId: new mongoose.Types.ObjectId(),
    sessionTokenHash: hash,
    expiresAt: new Date('2030-01-01T00:00:00Z'),
  });
  await expect(session.validate()).resolves.toBeUndefined();
  expect(session.lastActivityAt).toBeInstanceOf(Date);
  expect(session.revokedAt).toBeNull();
  expect(session.toJSON()).not.toHaveProperty('sessionTokenHash');
  expect(session.toObject()).not.toHaveProperty('sessionTokenHash');
});

test('rejects missing fields and raw tokens', async () => {
  const error = await new AdminSession({ sessionTokenHash: 'raw-token' })
    .validate().catch((e) => e);
  expect(Object.keys(error.errors)).toEqual(expect.arrayContaining(['adminId', 'sessionTokenHash', 'expiresAt']));
  expect(() => AdminSession.hashToken('')).toThrow('session token');
});

test('declares expiry, uniqueness and admin indexes', () => {
  expect(AdminSession.collection.name).toBe('adminSessions');
  expect(AdminSession.schema.path('sessionTokenHash').options.select).toBe(false);
  expect(AdminSession.schema.path('adminId').options.ref).toBe('AdminUser');
  expect(AdminSession.schema.indexes()).toEqual(expect.arrayContaining([
    [{ adminId: 1 }, expect.any(Object)],
    [{ sessionTokenHash: 1 }, expect.objectContaining({ unique: true })],
    [{ expiresAt: 1 }, expect.objectContaining({ expireAfterSeconds: 0 })],
  ]));
});
