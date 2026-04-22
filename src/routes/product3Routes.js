const express = require('express');
const Product3Controller = require('../controllers/Product3Controller');
const { authMiddleware } = require('../middleware/auth');
const { validateRequest, validateParams } = require('../middleware/validator');
const { createProduct3Schema, updateProduct3Schema, product3IdSchema } = require('../validators/product3Schemas');

const router = express.Router();

/**
 * POST /api/product3s
 * Create a new product3
 * Requires: authentication
 */
router.post(
  '/',
  authMiddleware,
  validateRequest(createProduct3Schema),
  (req, res, next) => Product3Controller.create(req, res, next)
);

/**
 * GET /api/product3s
 * Get all product3s
 * Requires: authentication
 */
router.get(
  '/',
  authMiddleware,
  (req, res, next) => Product3Controller.getAll(req, res, next)
);

/**
 * GET /api/product3s/:id
 * Get product3 by ID
 * Requires: authentication
 */
router.get(
  '/:id',
  authMiddleware,
  validateParams(product3IdSchema),
  (req, res, next) => Product3Controller.getById(req, res, next)
);

/**
 * PUT /api/product3s/:id
 * Update a product3
 * Requires: authentication
 */
router.put(
  '/:id',
  authMiddleware,
  validateParams(product3IdSchema),
  validateRequest(updateProduct3Schema),
  (req, res, next) => Product3Controller.update(req, res, next)
);

/**
 * DELETE /api/product3s/:id
 * Delete a product3
 * Requires: authentication
 */
router.delete(
  '/:id',
  authMiddleware,
  validateParams(product3IdSchema),
  (req, res, next) => Product3Controller.delete(req, res, next)
);

module.exports = router;
