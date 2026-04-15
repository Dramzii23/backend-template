const express = require('express');
const AuthController = require('../controllers/AuthController');
const { authMiddleware } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validator');
const { registerSchema, loginSchema, updateProfileSchema } = require('../validators/authSchemas');

const router = express.Router();

/**
 * POST /api/auth/register
 * Register a new user
 * Public endpoint
 */
router.post('/register', validateRequest(registerSchema), (req, res, next) => {
  AuthController.register(req, res, next);
});

/**
 * POST /api/auth/login
 * Login user
 * Public endpoint
 */
router.post('/login', validateRequest(loginSchema), (req, res, next) => {
  AuthController.login(req, res, next);
});

/**
 * GET /api/auth/profile
 * Get user profile
 * Protected endpoint - requires JWT token
 */
router.get('/profile', authMiddleware, (req, res, next) => {
  AuthController.getProfile(req, res, next);
});

/**
 * PUT /api/auth/profile
 * Update user profile
 * Protected endpoint - requires JWT token
 */
router.put('/profile', authMiddleware, validateRequest(updateProfileSchema), (req, res, next) => {
  AuthController.updateProfile(req, res, next);
});

module.exports = router;
