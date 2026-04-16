const Joi = require('joi');

/**
 * Joi validation schemas for Product endpoints
 */

/**
 * Create Product schema
 */
const createProductSchema = Joi.object({
  name: Joi.string()
    .required(),
  category: Joi.string().valid('electronics', 'clothing', 'food', 'general')
    .optional(),
});

/**
 * Update Product schema
 */
const updateProductSchema = Joi.object({
  name: Joi.string()
    .optional(),
  category: Joi.string().valid('electronics', 'clothing', 'food', 'general')
    .optional(),
});

/**
 * Product ID parameter schema
 */
const productIdSchema = Joi.object({
  id: Joi.string()
    .required()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'Invalid product ID format',
    }),
});

module.exports = {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
};
