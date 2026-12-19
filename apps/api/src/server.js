const { nodeEnv, port, mongodbUri, mongodbDnsServers } = require('./config/env');
const { configureMongoDns } = require('./config/mongo-dns');

async function startServer() {
  // Configure DNS before loading the MongoDB driver, which captures resolver functions.
  if (mongodbUri.startsWith('mongodb+srv://')) configureMongoDns(mongodbDnsServers);
  const { connectDatabase, disconnectDatabase } = require('./config/database');
  const app = require('./app');

  if (mongodbUri || nodeEnv === 'production') {
    await connectDatabase(mongodbUri);
    console.log('MongoDB connected.');
  } else {
    console.warn('MONGODB_URI is not configured. Database readiness is unavailable.');
  }

  const server = app.listen(port, () => {
    console.log(`SmartDeals API listening on port ${port}`);
  });

  let shuttingDown = false;
  async function shutdown() {
    if (shuttingDown) return;
    shuttingDown = true;
    server.close(() => {
      disconnectDatabase().catch(() => {
        console.error('MongoDB disconnection failed.');
        process.exitCode = 1;
      });
    });
  }
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  return server;
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { startServer };
