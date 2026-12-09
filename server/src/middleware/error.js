import { isTest } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`No API route matches ${req.method} ${req.originalUrl}.`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong on our side.';
  let fieldErrors = err.fieldErrors || null;

  if (err.name === 'ValidationError') {
    statusCode = 422;
    message = 'Please check the highlighted fields and try again.';
    fieldErrors = {};
    for (const [field, detail] of Object.entries(err.errors)) {
      fieldErrors[field] = detail.message;
    }
  } else if (err.name === 'CastError') {
    statusCode = 404;
    message = 'Resource not found.';
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'email';
    message = field === 'email' ? 'An account with this email already exists.' : 'This record already exists.';
    fieldErrors = { [field]: message };
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'The request is too large.';
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'The request body contains invalid JSON.';
  }

  if (statusCode >= 500 && !isTest) {
    console.error(`❌ ${req.method} ${req.originalUrl}`, err);
  }

  const payload = { message };
  if (fieldErrors) payload.fieldErrors = fieldErrors;

  res.status(statusCode).json(payload);
}
