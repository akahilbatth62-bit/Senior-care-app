/**
 * Database connection helper.
 *
 * Two modes:
 * 1. MONGODB_URI is set (e.g. MongoDB Atlas)  -> connect to that real database.
 * 2. MONGODB_URI is empty (local demo / free hosting) -> start a MongoDB process ourselves
 *    using mongodb-memory-server. WHY? Beginners (especially on Windows) can run the whole app
 *    without installing or configuring MongoDB, and a free Render service needs no paid
 *    database. The binary is downloaded once (during `npm install`) and cached.
 */
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const env = require('./env');

let localServer = null;

async function startLocalMongo() {
  // Required lazily so production deployments never load it.
  const { MongoMemoryServer } = require('mongodb-memory-server');
  const instance = {
    // Keep MongoDB's memory cache small (default can be hundreds of MB). This lets the API
    // + database fit in a 512 MB free hosting plan (e.g. Render free tier).
    args: ['--wiredTigerCacheSizeGB', String(env.localDbCacheGb)],
  };
  if (env.localDbPersist) {
    // Storing data in a folder (instead of RAM only) keeps your demo data between restarts.
    const dbPath = path.join(__dirname, '..', '..', '.data', 'db');
    fs.mkdirSync(dbPath, { recursive: true });
    instance.dbPath = dbPath;
    instance.storageEngine = 'wiredTiger';
  }
  localServer = await MongoMemoryServer.create({ instance });
  return localServer.getUri('careconnect');
}

async function connectDB() {
  let uri = env.mongoUri;
  let mode = 'external';
  if (!uri) {
    uri = await startLocalMongo();
    mode = env.localDbPersist ? 'local (persistent, server/.data)' : 'local (in-memory)';
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return { mode };
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (localServer) {
    await localServer.stop();
    localServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
