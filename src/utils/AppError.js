/**
 * Custom AppError class for consistent error handling
 * Extends Error with status code, message, and optional details
 */
class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true; // Distinguishes operational errors from programming errors

    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Convert error to JSON for logging
   */
  toJSON() {
    return {
      message: this.message,
      statusCode: this.statusCode,
      details: this.details,
      stack: process.env.NODE_ENV === 'development' ? this.stack : undefined,
    };
  }

  /**
   * Convert error to string for logging
   */
  toString() {
    return `[${this.statusCode}] ${this.message}${this.details ? ` - ${JSON.stringify(this.details)}` : ''}`;
  }
}

module.exports = AppError;
