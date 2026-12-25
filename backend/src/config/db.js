const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;

async function connectDB() {
  mongoose.set('strictQuery', true);

  let uri = env.mongoUri;
  let mode = 'external';

  if (env.useMemoryDb || (!uri && env.nodeEnv !== 'production')) {
    if (!env.useMemoryDb && !uri) {
      console.warn(
        '[DB] MONGODB_URI is not set. Starting mongodb-memory-server for local development.\n' +
        '     Data will reset when the server restarts. Set MONGODB_URI in backend/.env for persistence.'
      );
    } else {
      console.log('[DB] USE_MEMORY_DB=true — starting local in-memory MongoDB server (dev mode)...');
    }

    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: {
        launchTimeout: 60000,
      },
    });
    uri = memoryServer.getUri('quillio');
    mode = 'memory';
  }

  if (!uri) {
    throw new Error('MONGODB_URI is required when NODE_ENV=production.');
  }

  await mongoose.connect(uri);
  console.log(`[DB] Connected to MongoDB (${mode}): ${mongoose.connection.host}/${mongoose.connection.name}`);
  return { mode, connection: mongoose.connection };
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
