const express = require('express');
const Product2Controller = require('../controllers/Product2Controller');
const { authMiddleware } = require('../middleware/auth');
const { validateRequest, validateParams } = require('../middleware/validator');
const { createProduct2Schema, updateProduct2Schema, product2IdSchema } = require('../validators/product2Schemas');

const router = express.Router();

/**
 * POST /api/product2s
 * Create a new product2
 * Requires: authentication
 */
router.post(
  '/',
  authMiddleware,
  validateRequest(createProduct2Schema),
  (req, res, next) => Product2Controller.create(req, res, next)
);

/**
 * GET /api/product2s
 * Get all product2s
 * Requires: authentication
 */
router.get(
  '/',
  authMiddleware,
  (req, res, next) => Product2Controller.getAll(req, res, next)
);

/**
 * GET /api/product2s/:id
 * Get product2 by ID
 * Requires: authentication
 */
router.get(
  '/:id',
  authMiddleware,
  validateParams(product2IdSchema),
  (req, res, next) => Product2Controller.getById(req, res, next)
);

/**
 * PUT /api/product2s/:id
 * Update a product2
 * Requires: authentication
 */
router.put(
  '/:id',
  authMiddleware,
  validateParams(product2IdSchema),
  validateRequest(updateProduct2Schema),
  (req, res, next) => Product2Controller.update(req, res, next)
);

/**
 * DELETE /api/product2s/:id
 * Delete a product2
 * Requires: authentication
 */
router.delete(
  '/:id',
  authMiddleware,
  validateParams(product2IdSchema),
  (req, res, next) => Product2Controller.delete(req, res, next)
);

module.exports = router;
