const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

/** 404 for any /api route that does not exist. */
function notFound(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Central error handler: EVERY error ends up here (Express 5 forwards rejected promises
 * from async handlers automatically). It maps known error types to the right HTTP status
 * and always answers with the same JSON shape: { error: { message, details? } }.
 */
// Express recognises error handlers by their 4 arguments, so `_next` must stay.
function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message || 'Something went wrong';
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Please check the highlighted fields';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    // MongoDB duplicate key (unique index) error
    status = 409;
    message = 'This already exists';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON';
  } else if (!(err instanceof ApiError) && status === 500) {
    // Unexpected bug: log it, but never send stack traces to the browser.
    if (!env.isTest) console.error(err);
    message = 'Something went wrong on our side. Please try again.';
  }

  res.status(status).json({ error: { message, ...(details ? { details } : {}) } });
}

module.exports = { notFound, errorHandler };
