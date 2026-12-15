require('dotenv').config();

const port = Number.parseInt(process.env.PORT || '5000', 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port number.');
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
};
