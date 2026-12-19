const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const port = Number.parseInt(process.env.PORT || '5000', 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port number.');
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  adminSetupSecret: process.env.ADMIN_SETUP_SECRET || '',
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  mongodbDnsServers: (process.env.MONGODB_DNS_SERVERS || '')
    .split(',')
    .map((server) => server.trim())
    .filter(Boolean),
};
