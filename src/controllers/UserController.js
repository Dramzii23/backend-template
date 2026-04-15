const UserService = require('../services/UserService');
const { sendSuccess, sendPaginated, sendError } = require('../utils/responses');
const logger = require('../config/logger');

/**
 * UserController - HTTP handlers for user management endpoints
 * All endpoints require admin authentication
 */
class UserController {
  /**
   * Get all users with pagination
   * GET /api/users
   * Requires admin authentication
   */
  async getAll(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      const result = await UserService.getAllUsers(page, limit);

      sendPaginated(
        res,
        result.users,
        result.total,
        result.page,
        result.limit,
        'Users retrieved successfully'
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user by ID
   * GET /api/users/:id
   * Requires admin authentication
   */
  async getById(req, res, next) {
    try {
      const { id } = req.params;

      const user = await UserService.getUserById(id);

      sendSuccess(res, user, 'User retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update user
   * PUT /api/users/:id
   * Requires admin authentication
   */
  async update(req, res, next) {
    try {
      const { id } = req.params;
      const { name, email, role, isActive } = req.body;

      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (email !== undefined) updateData.email = email;
      if (role !== undefined) updateData.role = role;
      if (isActive !== undefined) updateData.isActive = isActive;

      const user = await UserService.updateProfile(id, updateData);

      logger.info(`User updated by admin: ${id}`);
      sendSuccess(res, user, 'User updated successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete user
   * DELETE /api/users/:id
   * Requires admin authentication
   */
  async delete(req, res, next) {
    try {
      const { id } = req.params;

      const user = await UserService.deleteUser(id);

      logger.info(`User deleted by admin: ${id}`);
      sendSuccess(res, { id: user._id }, 'User deleted successfully', 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();
