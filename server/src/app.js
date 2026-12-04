/**
 * Builds the Express app WITHOUT starting it.
 * WHY separate from server.js? Tests import the app and call it with Supertest,
 * without opening a real network port or connecting to a production database.
 */
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// Where `npm run build` puts the React app (client/dist).
const DEFAULT_CLIENT_DIST = path.join(__dirname, '..', '..', 'client', 'dist');

/**
 * Serve the built React app from the SAME server as the API (one Render web service).
 * WHY? One URL, one free service, and no CORS: the browser calls /api on the same origin.
 */
function serveClient(app, distPath) {
  const indexHtml = path.join(distPath, 'index.html');
  if (!fs.existsSync(indexHtml)) return; // not built (e.g. during development/tests) -> API only

  // Hashed files in /assets never change, so browsers may cache them for a long time.
  app.use(
    '/assets',
    express.static(path.join(distPath, 'assets'), { immutable: true, maxAge: '1y' }),
  );
  app.use(express.static(distPath, { index: false }));

  // "SPA fallback": React Router handles URLs like /dashboard in the browser, so any other
  // GET page request gets index.html. (/api requests never reach here – see createApp.)
  app.use((req, res, next) => {
    if (req.method !== 'GET' || !req.accepts('html')) return next();
    res.sendFile(indexHtml);
  });
}

function createApp({ clientDistPath = DEFAULT_CLIENT_DIST } = {}) {
  const app = express();

  // Render (like most hosts) puts a proxy in front of the app. Trusting ONE proxy hop makes
  // req.ip the real visitor's IP, so the login rate limit is per person, not shared by all.
  if (env.isProduction) app.set('trust proxy', 1);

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
  app.use('/api', notFound); // unknown /api routes -> JSON 404 (never index.html)
  serveClient(app, clientDistPath);
  app.use(errorHandler); // must be LAST

  return app;
}

module.exports = createApp;
