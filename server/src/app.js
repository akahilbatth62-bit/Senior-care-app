/**
 * Builds the Express app WITHOUT starting it.
 * WHY separate from server.js? Tests import the app and call it with Supertest,
 * without opening a real network port or connecting to a production database.
 */
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.use(helmet()); // sensible security headers
  app.use(cors({ origin: env.clientOrigin })); // only our React app may call the API from a browser
  app.use(express.json({ limit: '100kb' })); // parse JSON bodies; the limit blocks huge payloads
  if (!env.isTest) app.use(morgan('dev')); // request logging (quiet during tests)

  // Slow down password guessing: max 20 login/register attempts per 15 minutes per IP.
  // Only these two routes: /auth/me runs on every page load and must not be limited.
  if (!env.isTest) {
    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 20,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: { message: 'Too many attempts. Please wait 15 minutes and try again.' } },
    });
    app.use(['/api/auth/login', '/api/auth/register'], authLimiter);
  }

  app.use('/api', routes);
  app.use('/api', notFound);
  app.use(errorHandler); // must be LAST

  return app;
}

module.exports = createApp;
