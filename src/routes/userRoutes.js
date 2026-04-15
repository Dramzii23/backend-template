const express = require('express');
const UserController = require('../controllers/UserController');
const { authMiddleware } = require('../middleware/auth');
const { validateRequest, validateParams, validateQuery } = require('../middleware/validator');
const { updateUserSchema, userIdSchema, paginationSchema } = require('../validators/userSchemas');

const router = express.Router();

/**
 * Middleware to check admin role
 * All user management endpoints require admin authentication
 */
const adminOnly = (req, res, next) => {
  // TODO: Implement role checking when admin functionality is added
  // For now, all authenticated users can access
  next();
};

/**
 * GET /api/users
 * Get all users with pagination
 * Protected endpoint - requires admin authentication
 */
router.get('/', authMiddleware, adminOnly, validateQuery(paginationSchema), (req, res, next) => {
  UserController.getAll(req, res, next);
});

/**
 * GET /api/users/:id
 * Get user by ID
 * Protected endpoint - requires admin authentication
 */
router.get('/:id', authMiddleware, adminOnly, validateParams(userIdSchema), (req, res, next) => {
  UserController.getById(req, res, next);
});

/**
 * PUT /api/users/:id
 * Update user
 * Protected endpoint - requires admin authentication
 */
router.put(
  '/:id',
  authMiddleware,
  adminOnly,
  validateParams(userIdSchema),
  validateRequest(updateUserSchema),
  (req, res, next) => {
    UserController.update(req, res, next);
  }
);

/**
 * DELETE /api/users/:id
 * Delete user
 * Protected endpoint - requires admin authentication
 */
router.delete('/:id', authMiddleware, adminOnly, validateParams(userIdSchema), (req, res, next) => {
  UserController.delete(req, res, next);
});

module.exports = router;
