const mongoose = require('mongoose');

function connectionFailureMessage(error) {
  const servers = [...(error?.reason?.servers?.values?.() || [])];
  const errors = [error, ...servers.map((server) => server.error)].filter(Boolean);
  const details = errors.flatMap((item) => [item, item.cause]).filter(Boolean);
  const messages = details.map((item) => String(item.message || '')).join(' ');
  if (details.some((item) => item.code === 18) || /authentication failed|bad auth/i.test(messages)) {
    return 'MongoDB connection failed. Check the database username and password in the local API settings.';
  }
  if (/TLS|SSL|certificate/i.test(messages) || details.some((item) => /^ERR_(SSL|TLS)_/.test(String(item.code || '')))) {
    return 'MongoDB connection failed during TLS. Check this machine’s public IP in Atlas Network Access and its outbound network rules.';
  }
  if (/querySrv|queryTxt|ENOTFOUND/i.test(messages) || details.some((item) => item.code === 'ENOTFOUND')) {
    return 'MongoDB DNS lookup failed. Check the Atlas hostname and the API DNS resolver settings.';
  }
  return 'MongoDB connection failed. Check the URI, database user and Atlas network access.';
}

async function connectDatabase(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }

  if (!/^mongodb(?:\+srv)?:\/\//.test(uri)) {
    throw new Error('MONGODB_URI must begin with mongodb:// or mongodb+srv://.');
  }

  if (/<[^>]+>/.test(uri)) {
    throw new Error('MONGODB_URI still contains a placeholder. Set the Atlas database password locally.');
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  } catch (error) {
    // Driver errors can contain connection details. Keep them out of logs.
    throw new Error(connectionFailureMessage(error));
  }
}

function isDatabaseReady() {
  return mongoose.connection.readyState === 1;
}

async function disconnectDatabase() {
  await mongoose.disconnect();
}

module.exports = { connectDatabase, isDatabaseReady, disconnectDatabase };
