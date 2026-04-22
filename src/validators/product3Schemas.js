const Joi = require('joi');

/**
 * Joi validation schemas for Product3 endpoints
 */

/**
 * Create Product3 schema
 */
const createProduct3Schema = Joi.object({
  name: Joi.string()
    .required(),
  category: Joi.string().valid('electronics', 'clothing', 'food', 'general')
    .optional(),
});

/**
 * Update Product3 schema
 */
const updateProduct3Schema = Joi.object({
  name: Joi.string()
    .optional(),
  category: Joi.string().valid('electronics', 'clothing', 'food', 'general')
    .optional(),
});

/**
 * Product3 ID parameter schema
 */
const product3IdSchema = Joi.object({
  id: Joi.string()
    .required()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'Invalid product3 ID format',
    }),
});

module.exports = {
  createProduct3Schema,
  updateProduct3Schema,
  product3IdSchema,
};
