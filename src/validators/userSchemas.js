const Joi = require('joi');

/**
 * Joi validation schemas for user management endpoints
 */

/**
 * User update schema (admin)
 * Validates: name, email, role, isActive
 */
const updateUserSchema = Joi.object({
  name: Joi.string()
    .optional()
    .min(2)
    .max(100)
    .trim()
    .messages({
      'string.min': 'Name must be at least 2 characters',
      'string.max': 'Name cannot exceed 100 characters',
    }),
  email: Joi.string()
    .optional()
    .email()
    .lowercase()
    .trim()
    .messages({
      'string.email': 'Please provide a valid email address',
    }),
  role: Joi.string()
    .optional()
    .valid('user', 'admin')
    .messages({
      'any.only': 'Role must be either "user" or "admin"',
    }),
  isActive: Joi.boolean()
    .optional()
    .messages({
      'boolean.base': 'isActive must be a boolean',
    }),
});

/**
 * User ID parameter schema
 * Validates: id (MongoDB ObjectId)
 */
const userIdSchema = Joi.object({
  id: Joi.string()
    .required()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'Invalid user ID format',
    }),
});

/**
 * Pagination query schema
 * Validates: page, limit
 */
const paginationSchema = Joi.object({
  page: Joi.number()
    .optional()
    .integer()
    .min(1)
    .default(1)
    .messages({
      'number.min': 'Page must be at least 1',
    }),
  limit: Joi.number()
    .optional()
    .integer()
    .min(1)
    .max(100)
    .default(10)
    .messages({
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100',
    }),
});

module.exports = {
  updateUserSchema,
  userIdSchema,
  paginationSchema,
};
