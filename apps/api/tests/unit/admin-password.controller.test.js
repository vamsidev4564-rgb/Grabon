jest.mock('../../src/modules/admin/admin-password.service', () => ({ changeAdminPassword: jest.fn() }));
const { changeAdminPassword } = require('../../src/modules/admin/admin-password.service');
const { changePassword } = require('../../src/modules/admin/admin-password.controller');
const { ADMIN_COOKIE_NAME, clearCookieOptions } = require('../../src/modules/admin/admin-session.utils');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/admin/admin-auth.routes');

const body = { oldPassword: 'old-test-password', newPassword: 'new-test-password' };

async function callChange(input = body) {
  const res = {
    set: jest.fn(), clearCookie: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis(),
  };
  const next = jest.fn();
  await changePassword({ admin: { id: 'admin-id' }, body: input }, res, next);
  return { res, next };
}

beforeEach(() => jest.resetAllMocks());

test('requires authentication and clears the cookie after a successful change', async () => {
  const route = routes.stack.find((layer) => layer.route?.path === '/change-password').route;
  expect(route.methods.post).toBe(true);
  expect(route.stack[0].handle).toBe(requireAdmin);
  changeAdminPassword.mockResolvedValue('changed');
  const { res } = await callChange();
  expect(changeAdminPassword).toHaveBeenCalledWith('admin-id', body.oldPassword, body.newPassword);
  expect(res.clearCookie).toHaveBeenCalledWith(ADMIN_COOKIE_NAME, clearCookieOptions());
  expect(res.status).toHaveBeenCalledWith(200);
});

test.each(['short', 'é'.repeat(37)])('rejects a new password outside the policy', async (newPassword) => {
  const { res } = await callChange({ ...body, newPassword });
  expect(res.status).toHaveBeenCalledWith(400);
  expect(changeAdminPassword).not.toHaveBeenCalled();
});

test.each([['incorrect-password', 400], ['same-password', 400], ['invalid-session', 401]])
  ('handles %s without clearing the cookie', async (result, status) => {
    changeAdminPassword.mockResolvedValue(result);
    const { res } = await callChange();
    expect(res.status).toHaveBeenCalledWith(status);
    expect(res.clearCookie).not.toHaveBeenCalled();
  });

test('sanitizes unexpected failures', async () => {
  changeAdminPassword.mockRejectedValue(new Error('private details'));
  const { next } = await callChange();
  expect(next).toHaveBeenCalledWith(new Error('Administrator password change failed.'));
});

test('fails closed for an unexpected service result', async () => {
  changeAdminPassword.mockResolvedValue(undefined);
  const { res, next } = await callChange();
  expect(res.clearCookie).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledWith(new Error('Administrator password change failed.'));
});
