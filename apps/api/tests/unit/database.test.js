jest.mock('mongoose', () => ({
  connect: jest.fn(),
  disconnect: jest.fn(),
  connection: { readyState: 0 },
}));

const mongoose = require('mongoose');
const { connectDatabase, isDatabaseReady, disconnectDatabase } = require('../../src/config/database');

beforeEach(() => {
  jest.clearAllMocks();
  mongoose.connection.readyState = 0;
});

test('rejects missing and invalid connection strings before connecting', async () => {
  await expect(connectDatabase('')).rejects.toThrow('MONGODB_URI is required');
  await expect(connectDatabase('https://example.com')).rejects.toThrow('MONGODB_URI must begin');
  await expect(connectDatabase('mongodb+srv://user:<db_password>@example.net')).rejects.toThrow('placeholder');
  expect(mongoose.connect).not.toHaveBeenCalled();
});

test('connects with a bounded server selection timeout', async () => {
  const uri = 'mongodb://localhost:27017/smart_deal_discovery';
  await connectDatabase(uri);
  expect(mongoose.connect).toHaveBeenCalledWith(uri, { serverSelectionTimeoutMS: 10000 });
});

test('does not expose driver errors or credentials', async () => {
  mongoose.connect.mockRejectedValueOnce(new Error('secret credential'));
  await expect(connectDatabase('mongodb+srv://example')).rejects.toThrow('MongoDB connection failed');
  await expect((async () => {
    mongoose.connect.mockRejectedValueOnce(new Error('secret credential'));
    await connectDatabase('mongodb+srv://example');
  })()).rejects.not.toThrow('secret credential');
});

test('reports actionable TLS failures without exposing connection details', async () => {
  const error = new Error('private connection details');
  error.reason = { servers: new Map([['private host', { error: new Error('TLS handshake failed') }]]) };
  mongoose.connect.mockRejectedValueOnce(error);
  await expect(connectDatabase('mongodb+srv://example')).rejects.toThrow('during TLS');
  mongoose.connect.mockRejectedValueOnce(error);
  await expect(connectDatabase('mongodb+srv://example')).rejects.not.toThrow('private');
});

test('reports readiness only while connected and supports disconnecting', async () => {
  expect(isDatabaseReady()).toBe(false);
  mongoose.connection.readyState = 1;
  expect(isDatabaseReady()).toBe(true);
  mongoose.connection.readyState = 2;
  expect(isDatabaseReady()).toBe(false);
  await disconnectDatabase();
  expect(mongoose.disconnect).toHaveBeenCalledTimes(1);
});
