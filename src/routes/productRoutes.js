const express = require('express');
const ProductController = require('../controllers/ProductController');
const { authMiddleware } = require('../middleware/auth');
const { validateRequest, validateParams } = require('../middleware/validator');
const { createProductSchema, updateProductSchema, productIdSchema } = require('../validators/productSchemas');

const router = express.Router();

/**
 * POST /api/products
 * Create a new product
 * Requires: authentication
 */
router.post(
  '/',
  authMiddleware,
  validateRequest(createProductSchema),
  (req, res, next) => ProductController.create(req, res, next)
);

/**
 * GET /api/products
 * Get all products
 * Requires: authentication
 */
router.get(
  '/',
  authMiddleware,
  (req, res, next) => ProductController.getAll(req, res, next)
);

/**
 * GET /api/products/:id
 * Get product by ID
 * Requires: authentication
 */
router.get(
  '/:id',
  authMiddleware,
  validateParams(productIdSchema),
  (req, res, next) => ProductController.getById(req, res, next)
);

/**
 * PUT /api/products/:id
 * Update a product
 * Requires: authentication
 */
router.put(
  '/:id',
  authMiddleware,
  validateParams(productIdSchema),
  validateRequest(updateProductSchema),
  (req, res, next) => ProductController.update(req, res, next)
);

/**
 * DELETE /api/products/:id
 * Delete a product
 * Requires: authentication
 */
router.delete(
  '/:id',
  authMiddleware,
  validateParams(productIdSchema),
  (req, res, next) => ProductController.delete(req, res, next)
);

module.exports = router;
