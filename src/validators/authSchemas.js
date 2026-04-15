const Joi = require('joi');

/**
 * Joi validation schemas for authentication endpoints
 */

/**
 * Registration schema
 * Validates: name, email, password
 */
const registerSchema = Joi.object({
  name: Joi.string()
    .required()
    .min(2)
    .max(100)
    .trim()
    .messages({
      'string.empty': 'Name is required',
      'string.min': 'Name must be at least 2 characters',
      'string.max': 'Name cannot exceed 100 characters',
    }),
  email: Joi.string()
    .required()
    .email()
    .lowercase()
    .trim()
    .messages({
      'string.empty': 'Email is required',
      'string.email': 'Please provide a valid email address',
    }),
  password: Joi.string()
    .required()
    .min(6)
    .messages({
      'string.empty': 'Password is required',
      'string.min': 'Password must be at least 6 characters',
    }),
});

/**
 * Login schema
 * Validates: email, password
 */
const loginSchema = Joi.object({
  email: Joi.string()
    .required()
    .email()
    .lowercase()
    .trim()
    .messages({
      'string.empty': 'Email is required',
      'string.email': 'Please provide a valid email address',
    }),
  password: Joi.string()
    .required()
    .messages({
      'string.empty': 'Password is required',
    }),
});

/**
 * Profile update schema
 * Validates: name, email (both optional)
 */
const updateProfileSchema = Joi.object({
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
});

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
};
