const AppError = require('../utils/AppError');
const logger = require('../config/logger');

/**
 * Global Error Handler Middleware
 * Catches all errors and formats them consistently
 * Must be the last middleware in the app
 */
const errorHandler = (err, req, res, next) => {
  // Default error values
  let error = err;
  let statusCode = 500;
  let errorCode = 'INTERNAL_ERROR';
  let message = 'Internal server error';
  let details = null;

  // Handle AppError instances
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
    errorCode = getErrorCode(statusCode, message);
  }
  // Handle Mongoose validation errors
  else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errorCode = 'VALIDATION_ERROR';
    details = Object.values(err.errors).map(e => ({
      field: e.path,
      message: e.message,
    }));
  }
  // Handle Mongoose duplicate key error
  else if (err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate field value';
    errorCode = 'DUPLICATE_ERROR';
    const field = Object.keys(err.keyPattern)[0];
    details = { field };
  }
  // Handle Mongoose cast error
  else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid ID format';
    errorCode = 'INVALID_ID';
    details = { field: err.path };
  }
  // Handle JWT errors
  else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
    errorCode = 'INVALID_TOKEN';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
    errorCode = 'TOKEN_EXPIRED';
  }
  // Handle unexpected errors
  else {
    statusCode = 500;
    message = 'Internal server error';
    errorCode = 'INTERNAL_ERROR';
    logger.error('Unexpected error', {
      error: err.message,
      stack: err.stack,
      url: req.originalUrl,
      method: req.method,
    });
  }

  // Log error
  const logLevel = statusCode >= 500 ? 'error' : 'warn';
  logger[logLevel](`[${statusCode}] ${message}`, {
    errorCode,
    url: req.originalUrl,
    method: req.method,
    userId: req.userId,
    details,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  // Send error response
  const response = {
    success: false,
    statusCode,
    errorCode,
    message,
  };

  if (details) {
    response.details = details;
  }

  // Include stack trace in development
  if (process.env.NODE_ENV === 'development' && err.stack) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

/**
 * Get error code based on status code and message
 * @param {number} statusCode - HTTP status code
 * @param {string} message - Error message
 * @returns {string} Error code
 */
const getErrorCode = (statusCode, message) => {
  const codeMap = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    409: 'CONFLICT',
    429: 'TOO_MANY_REQUESTS',
    500: 'INTERNAL_ERROR',
  };

  return codeMap[statusCode] || 'INTERNAL_ERROR';
};

/**
 * 404 Not Found Handler
 * Should be placed after all routes
 */
const notFoundHandler = (req, res, next) => {
  const error = new AppError(`Route ${req.originalUrl} not found`, 404, {
    method: req.method,
    path: req.originalUrl,
  });
  next(error);
};

module.exports = {
  errorHandler,
  notFoundHandler,
};
