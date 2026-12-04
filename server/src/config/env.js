/**
 * Central place that reads environment variables.
 * WHY? So the rest of the code never touches process.env directly, defaults live
 * in one spot, and we fail fast if a required secret is missing in production.
 */
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';

const env = {
  nodeEnv,
  isTest: nodeEnv === 'test',
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || '',
  localDbPersist: process.env.LOCAL_DB_PERSIST !== 'false',
  localDbCacheGb: Number(process.env.LOCAL_DB_CACHE_GB) || 0.25,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-insecure-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};

if (env.isProduction && (!process.env.JWT_SECRET || env.jwtSecret.length < 32)) {
  throw new Error('JWT_SECRET must be set to a long random string (32+ chars) in production.');
}

module.exports = env;
