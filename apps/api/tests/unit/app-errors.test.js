const app = require('../../src/app');

function handleError(error) {
  const handler = app.router.stack.find((layer) => layer.handle.length === 4).handle;
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  handler(error, {}, res, jest.fn());
  return res;
}

test.each([
  ['entity.parse.failed', 400],
  ['entity.too.large', 413],
])('handles %s without exposing the request body', (type, status) => {
  const res = handleError({ type, body: 'private password' });
  expect(res.status).toHaveBeenCalledWith(status);
  expect(JSON.stringify(res.json.mock.calls)).not.toContain('private password');
});

test('unexpected errors are logged without sensitive details', () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const res = handleError(new Error('private password'));
    expect(res.status).toHaveBeenCalledWith(500);
    expect(log).toHaveBeenCalledWith('Request failed.');
  } finally {
    log.mockRestore();
  }
});
