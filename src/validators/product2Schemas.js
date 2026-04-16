const Joi = require('joi');

/**
 * Joi validation schemas for Product2 endpoints
 */

/**
 * Create Product2 schema
 */
const createProduct2Schema = Joi.object({
  name: Joi.string().min(2).max(100)
    .required(),
  category: Joi.string().valid('electronics', 'clothing', 'food', 'general')
    .optional(),
});

/**
 * Update Product2 schema
 */
const updateProduct2Schema = Joi.object({
  name: Joi.string().min(2).max(100)
    .optional(),
  category: Joi.string().valid('electronics', 'clothing', 'food', 'general')
    .optional(),
});

/**
 * Product2 ID parameter schema
 */
const product2IdSchema = Joi.object({
  id: Joi.string()
    .required()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'Invalid product2 ID format',
    }),
});

module.exports = {
  createProduct2Schema,
  updateProduct2Schema,
  product2IdSchema,
};
