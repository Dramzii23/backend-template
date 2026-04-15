const UserRepository = require('../repositories/UserRepository');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');

/**
 * UserService - Business logic for user management operations
 * Handles profile retrieval and updates
 */
class UserService {
  /**
   * Get user profile
   * @param {string} userId - User ID
   * @returns {Promise<Object>} User profile without password
   * @throws {AppError} If user not found
   */
  async getProfile(userId) {
    try {
      const user = await UserRepository.findById(userId);
      if (!user) {
        throw new AppError('User not found', 404, { field: 'userId' });
      }

      logger.info(`Profile retrieved for user: ${userId}`);
      return user;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      logger.error(`Failed to get profile for user: ${userId}`, { error: error.message });
      throw new AppError('Failed to retrieve profile', 500, { error: error.message });
    }
  }

  /**
   * Update user profile
   * @param {string} userId - User ID
   * @param {Object} updateData - Data to update (name, email)
   * @returns {Promise<Object>} Updated user profile
   * @throws {AppError} If update fails
   */
  async updateProfile(userId, updateData) {
    try {
      // Validate that user exists
      const user = await UserRepository.findById(userId);
      if (!user) {
        throw new AppError('User not found', 404, { field: 'userId' });
      }

      // Check if email is being changed and if it's already taken
      if (updateData.email && updateData.email !== user.email) {
        const existingUser = await UserRepository.findByEmail(updateData.email);
        if (existingUser) {
          throw new AppError('Email already in use', 409, { field: 'email' });
        }
      }

      // Update user
      const updatedUser = await UserRepository.updateUser(userId, updateData);

      logger.info(`Profile updated for user: ${userId}`);
      return updatedUser;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      logger.error(`Failed to update profile for user: ${userId}`, { error: error.message });
      throw new AppError('Failed to update profile', 500, { error: error.message });
    }
  }

  /**
   * Get all users (admin only)
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @returns {Promise<Object>} Users list with pagination
   * @throws {AppError} If query fails
   */
  async getAllUsers(page = 1, limit = 10) {
    try {
      const result = await UserRepository.findAll(page, limit);
      logger.info(`Retrieved users list - page: ${page}, limit: ${limit}`);
      return result;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      logger.error('Failed to retrieve users list', { error: error.message });
      throw new AppError('Failed to retrieve users', 500, { error: error.message });
    }
  }

  /**
   * Get user by ID (admin only)
   * @param {string} userId - User ID
   * @returns {Promise<Object>} User object
   * @throws {AppError} If user not found
   */
  async getUserById(userId) {
    try {
      const user = await UserRepository.findById(userId);
      if (!user) {
        throw new AppError('User not found', 404, { field: 'userId' });
      }

      logger.info(`Retrieved user: ${userId}`);
      return user;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      logger.error(`Failed to retrieve user: ${userId}`, { error: error.message });
      throw new AppError('Failed to retrieve user', 500, { error: error.message });
    }
  }

  /**
   * Delete user (admin only)
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Deleted user object
   * @throws {AppError} If deletion fails
   */
  async deleteUser(userId) {
    try {
      const user = await UserRepository.deleteUser(userId);
      logger.info(`User deleted: ${userId}`);
      return user;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      logger.error(`Failed to delete user: ${userId}`, { error: error.message });
      throw new AppError('Failed to delete user', 500, { error: error.message });
    }
  }
}

module.exports = new UserService();
