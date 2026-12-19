const cors = require('cors');
const cookieParser = require('cookie-parser');
const express = require('express');
const helmet = require('helmet');

const { frontendUrl, mongodbUri, mongodbDnsServers, nodeEnv } = require('./config/env');
const { configureMongoDns } = require('./config/mongo-dns');
if (mongodbUri.startsWith('mongodb+srv://')) configureMongoDns(mongodbDnsServers);
const { connectDatabase, isDatabaseReady } = require('./config/database');
const apiV1Routes = require('./routes/api-v1.routes');

const app = express();
let databaseConnectionPromise;

async function connectDatabaseForRequest(req, res, next) {
  if (req.path === '/health' || (!mongodbUri && nodeEnv !== 'production') || isDatabaseReady()) return next();
  if (!databaseConnectionPromise) {
    databaseConnectionPromise = connectDatabase(mongodbUri).finally(() => {
      databaseConnectionPromise = null;
    });
  }
  try {
    await databaseConnectionPromise;
    return next();
  } catch (error) {
    return next(error);
  }
}

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: frontendUrl, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Connect lazily for serverless entrypoints; the local server connects before listening.
app.use('/api/v1', connectDatabaseForRequest);
app.use('/api/v1', apiV1Routes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON body' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body too large' });
  }
  // Request parsing and database errors can contain credentials.
  console.error('Request failed.');
  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
});

module.exports = app;
