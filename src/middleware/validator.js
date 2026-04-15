const AppError = require('../utils/AppError');

/**
 * Joi Validation Middleware Factory
 * Creates middleware that validates request body against a Joi schema
 * @param {Object} schema - Joi schema for validation
 * @returns {Function} Express middleware function
 */
const validateRequest = (schema) => {
  return (req, res, next) => {
    try {
      // Validate request body against schema
      const { error, value } = schema.validate(req.body, {
        abortEarly: false, // Collect all errors
        stripUnknown: true, // Remove unknown fields
      });

      if (error) {
        // Format validation errors
        const details = error.details.map(err => ({
          field: err.path.join('.'),
          message: err.message,
          type: err.type,
        }));

        throw new AppError('Validation failed', 400, details);
      }

      // Replace request body with validated data
      req.body = value;
      next();
    } catch (err) {
      if (err instanceof AppError) {
        return next(err);
      }
      next(new AppError('Validation error', 400, { error: err.message }));
    }
  };
};

/**
 * Validate request parameters
 * @param {Object} schema - Joi schema for validation
 * @returns {Function} Express middleware function
 */
const validateParams = (schema) => {
  return (req, res, next) => {
    try {
      const { error, value } = schema.validate(req.params, {
        abortEarly: false,
        stripUnknown: true,
      });

      if (error) {
        const details = error.details.map(err => ({
          field: err.path.join('.'),
          message: err.message,
          type: err.type,
        }));

        throw new AppError('Validation failed', 400, details);
      }

      req.params = value;
      next();
    } catch (err) {
      if (err instanceof AppError) {
        return next(err);
      }
      next(new AppError('Validation error', 400, { error: err.message }));
    }
  };
};

/**
 * Validate request query
 * @param {Object} schema - Joi schema for validation
 * @returns {Function} Express middleware function
 */
const validateQuery = (schema) => {
  return (req, res, next) => {
    try {
      const { error, value } = schema.validate(req.query, {
        abortEarly: false,
        stripUnknown: true,
      });

      if (error) {
        const details = error.details.map(err => ({
          field: err.path.join('.'),
          message: err.message,
          type: err.type,
        }));

        throw new AppError('Validation failed', 400, details);
      }

      req.query = value;
      next();
    } catch (err) {
      if (err instanceof AppError) {
        return next(err);
      }
      next(new AppError('Validation error', 400, { error: err.message }));
    }
  };
};

module.exports = {
  validateRequest,
  validateParams,
  validateQuery,
};
