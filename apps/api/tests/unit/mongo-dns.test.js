const dns = require('node:dns');
const { configureMongoDns } = require('../../src/config/mongo-dns');

afterEach(() => jest.restoreAllMocks());

test('leaves the default resolver unchanged when no servers are configured', () => {
  const setServers = jest.spyOn(dns, 'setServers').mockImplementation(() => {});
  configureMongoDns([]);
  expect(setServers).not.toHaveBeenCalled();
});

test('sets valid resolver addresses', () => {
  const setServers = jest.spyOn(dns, 'setServers').mockImplementation(() => {});
  configureMongoDns(['192.0.2.1', '2001:db8::1']);
  expect(setServers).toHaveBeenCalledWith(['192.0.2.1', '2001:db8::1']);
});

test('rejects invalid resolver addresses without changing DNS', () => {
  const setServers = jest.spyOn(dns, 'setServers').mockImplementation(() => {});
  expect(() => configureMongoDns(['invalid'])).toThrow('MONGODB_DNS_SERVERS');
  expect(setServers).not.toHaveBeenCalled();
});
