const cors = require('cors');
const express = require('express');
const helmet = require('helmet');

const { frontendUrl } = require('./config/env');
const apiV1Routes = require('./routes/api-v1.routes');

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: frontendUrl, credentials: true }));
app.use(express.json({ limit: '1mb' }));

app.use('/api/v1', apiV1Routes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
});

module.exports = app;
