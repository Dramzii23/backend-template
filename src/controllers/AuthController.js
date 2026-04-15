const AuthService = require('../services/AuthService');
const UserService = require('../services/UserService');
const { sendSuccess, sendError } = require('../utils/responses');
const logger = require('../config/logger');

/**
 * AuthController - HTTP handlers for authentication endpoints
 */
class AuthController {
  /**
   * Register a new user
   * POST /api/auth/register
   */
  async register(req, res, next) {
    try {
      const { name, email, password } = req.body;

      const result = await AuthService.register(name, email, password);

      logger.info(`User registered: ${email}`);
      sendSuccess(res, result, 'User registered successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Login user
   * POST /api/auth/login
   */
  async login(req, res, next) {
    try {
      const { email, password } = req.body;

      const result = await AuthService.login(email, password);

      logger.info(`User logged in: ${email}`);
      sendSuccess(res, result, 'Login successful', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user profile
   * GET /api/auth/profile
   * Requires authentication
   */
  async getProfile(req, res, next) {
    try {
      const userId = req.userId;

      const user = await UserService.getProfile(userId);

      sendSuccess(res, user, 'Profile retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update user profile
   * PUT /api/auth/profile
   * Requires authentication
   */
  async updateProfile(req, res, next) {
    try {
      const userId = req.userId;
      const { name, email } = req.body;

      const updateData = {};
      if (name) updateData.name = name;
      if (email) updateData.email = email;

      const user = await UserService.updateProfile(userId, updateData);

      logger.info(`User profile updated: ${userId}`);
      sendSuccess(res, user, 'Profile updated successfully', 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();
