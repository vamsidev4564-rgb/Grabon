const { createAdminSetupHandler } = require('../../src/modules/admin/admin-setup.controller');
const { SetupUnavailableError } = require('../../src/modules/admin/admin-setup.service');

const secret = 's'.repeat(48);
const body = { name: ' Test Admin ', email: ' ADMIN@EXAMPLE.COM ', password: 'a-long-test-password' };

async function callSetup({ setupSecret = secret, supplied = secret, input = body, createAdmin = jest.fn() } = {}) {
  const req = { get: () => supplied, body: input };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await createAdminSetupHandler({ setupSecret, createAdmin })(req, res, next);
  return { res, next, createAdmin };
}

test('fails closed with an unconfigured or weak secret', async () => {
  const { res, createAdmin } = await callSetup({ setupSecret: '' });
  expect(res.status).toHaveBeenCalledWith(503);
  expect(createAdmin).not.toHaveBeenCalled();
});

test.each(['wrong', ''])('rejects an invalid setup credential', async (supplied) => {
  const { res, createAdmin } = await callSetup({ supplied });
  expect(res.status).toHaveBeenCalledWith(403);
  expect(createAdmin).not.toHaveBeenCalled();
});

test.each([
  { ...body, email: 'invalid' },
  { ...body, password: 'short' },
  { ...body, password: 'é'.repeat(37) },
  { ...body, role: 'admin' },
  { ...body, name: ' ' },
])('rejects invalid setup details', async (input) => {
  const { res, createAdmin } = await callSetup({ input });
  expect(res.status).toHaveBeenCalledWith(400);
  expect(createAdmin).not.toHaveBeenCalled();
});

test('normalizes details and returns only the public admin fields', async () => {
  const admin = { id: '123', name: 'Test Admin', email: 'admin@example.com', role: 'admin' };
  const { res, createAdmin } = await callSetup({ createAdmin: jest.fn().mockResolvedValue(admin) });
  expect(createAdmin).toHaveBeenCalledWith({ ...body, name: 'Test Admin', email: 'admin@example.com' });
  expect(res.status).toHaveBeenCalledWith(201);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { admin } });
});

test('reports setup already used and sanitizes unexpected failures', async () => {
  const conflict = await callSetup({ createAdmin: jest.fn().mockRejectedValue(new SetupUnavailableError()) });
  expect(conflict.res.status).toHaveBeenCalledWith(409);
  const failure = await callSetup({ createAdmin: jest.fn().mockRejectedValue(new Error('private details')) });
  expect(failure.next).toHaveBeenCalledWith(new Error('Administrator setup failed.'));
});
