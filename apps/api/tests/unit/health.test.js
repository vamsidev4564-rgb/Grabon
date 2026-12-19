jest.mock('mongoose', () => ({
  connection: { readyState: 0 },
}));
jest.mock('../../src/modules/admin/admin-auth.routes', () => require('express').Router());
jest.mock('../../src/modules/stores/admin-store.routes', () => require('express').Router());
jest.mock('../../src/modules/stores/public-store.routes', () => require('express').Router());
jest.mock('../../src/modules/categories/admin-category.routes', () => require('express').Router());
jest.mock('../../src/modules/categories/public-category.routes', () => require('express').Router());
jest.mock('../../src/modules/coupons/admin-coupon.routes', () => require('express').Router());
jest.mock('../../src/modules/coupons/public-coupon.routes', () => require('express').Router());
jest.mock('../../src/modules/analytics/public-trending.routes', () => require('express').Router());
jest.mock('../../src/modules/analytics/admin-trending.routes', () => require('express').Router());
jest.mock('../../src/modules/dashboard/admin-dashboard.routes', () => require('express').Router());
jest.mock('../../src/modules/reports/admin-report.routes', () => require('express').Router());

const mongoose = require('mongoose');
const router = require('../../src/routes/api-v1.routes');

function callHealth(path) {
  const route = router.stack.find((layer) => layer.route?.path === path).route;
  const response = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  route.stack[0].handle({}, response);
  return response;
}

test('liveness remains available without a database', () => {
  const response = callHealth('/health');
  expect(response.status).toHaveBeenCalledWith(200);
  expect(response.json).toHaveBeenCalledWith({ success: true, data: { status: 'ok' } });
});

test.each([
  [0, 503, false, 'disconnected'],
  [1, 200, true, 'connected'],
  [2, 503, false, 'disconnected'],
])('readiness reflects MongoDB state %i', (state, status, ready, database) => {
  mongoose.connection.readyState = state;
  const response = callHealth('/health/ready');
  expect(response.status).toHaveBeenCalledWith(status);
  expect(response.json).toHaveBeenCalledWith({
    success: ready,
    data: { status: ready ? 'ready' : 'not_ready', database },
  });
});
