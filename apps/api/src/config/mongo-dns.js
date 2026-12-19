const dns = require('node:dns');
const { isIP } = require('node:net');

function configureMongoDns(servers) {
  if (!servers.length) return;
  if (servers.some((server) => !isIP(server))) {
    throw new Error('MONGODB_DNS_SERVERS must contain comma-separated IP addresses.');
  }
  try {
    dns.setServers(servers);
  } catch {
    throw new Error('Could not configure MONGODB_DNS_SERVERS.');
  }
}

module.exports = { configureMongoDns };
