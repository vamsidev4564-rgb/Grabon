const app = require('../../src/app');
const routes = require('../../src/modules/admin/admin-auth.routes');

test('registers login and current-admin routes', () => {
  expect(routes.stack.find((layer) => layer.route?.path === '/login').route.methods.post).toBe(true);
  expect(routes.stack.find((layer) => layer.route?.path === '/me').route.methods.get).toBe(true);
});

test('limits repeated login attempts from the same IP', async () => {
  const limiter = routes.stack.find((layer) => layer.route?.path === '/login').route.stack[0].handle;
  const responses = [];
  for (let i = 0; i < 11; i++) {
    const req = { ip: '192.0.2.10', headers: {}, app, method: 'POST', originalUrl: '/api/v1/auth/login' };
    const res = { setHeader: jest.fn(), append: jest.fn(), status: jest.fn().mockReturnThis(), send: jest.fn() };
    const next = jest.fn();
    await limiter(req, res, next);
    expect(next.mock.calls.every(([error]) => !error)).toBe(true);
    responses.push({ res, next });
  }
  expect(responses.slice(0, 10).every(({ next }) => next.mock.calls.length === 1)).toBe(true);
  expect(responses[10].res.status).toHaveBeenCalledWith(429);
  expect(responses[10].next).not.toHaveBeenCalled();
});
