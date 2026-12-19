process.env.ADMIN_SETUP_SECRET = 's'.repeat(48);

jest.mock('../../src/modules/admin/admin-setup.service', () => ({
  createInitialAdmin: jest.fn(),
  SetupUnavailableError: class SetupUnavailableError extends Error {},
}));

const app = require('../../src/app');
const routes = require('../../src/modules/admin/admin-auth.routes');
const { createInitialAdmin, SetupUnavailableError } = require('../../src/modules/admin/admin-setup.service');

async function callRoute(body, secret) {
  const route = routes.stack.find((layer) => layer.route?.path === '/setup').route;
  const req = {
    ip: '127.0.0.1', headers: {}, app, method: 'POST', originalUrl: '/api/v1/auth/setup',
    body, get: () => secret,
  };
  const res = {
    setHeader: jest.fn(), append: jest.fn(), status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(), send: jest.fn().mockReturnThis(),
  };
  let allowed = false;
  let failure;
  const next = (error) => { failure = error; allowed = !error; };
  await route.stack[0].handle(req, res, next);
  if (failure) throw failure;
  if (allowed) await route.stack[1].handle(req, res, next);
  if (failure) throw failure;
  return res;
}

test('setup route protects creation and limits repeated attempts', async () => {
  const secret = process.env.ADMIN_SETUP_SECRET;
  const body = { name: 'Test Admin', email: 'admin@example.com', password: 'a-long-test-password' };
  const admin = { id: '123', name: body.name, email: body.email, role: 'admin' };

  expect((await callRoute(body)).status).toHaveBeenCalledWith(403);
  expect((await callRoute({ ...body, role: 'admin' }, secret)).status).toHaveBeenCalledWith(400);
  createInitialAdmin.mockResolvedValueOnce(admin);
  const created = await callRoute(body, secret);
  expect(created.status).toHaveBeenCalledWith(201);
  expect(created.json).toHaveBeenCalledWith({ success: true, data: { admin } });
  createInitialAdmin.mockRejectedValueOnce(new SetupUnavailableError('Setup unavailable.'));
  expect((await callRoute(body, secret)).status).toHaveBeenCalledWith(409);
  expect((await callRoute(body)).status).toHaveBeenCalledWith(403);
  expect((await callRoute(body)).status).toHaveBeenCalledWith(429);
  expect(createInitialAdmin).toHaveBeenCalledTimes(2);
});
