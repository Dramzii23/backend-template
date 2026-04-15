const User = require('../models/User');
const AppError = require('../utils/AppError');

/**
 * UserRepository - Data access layer for User model
 * Abstracts database operations and error handling
 */
class UserRepository {
  /**
   * Create a new user
   * @param {Object} userData - User data (name, email, password)
   * @returns {Promise<Object>} Created user object
   * @throws {AppError} If user creation fails
   */
  async createUser(userData) {
    try {
      const user = new User(userData);
      await user.save();
      return user.toJSON();
    } catch (error) {
      // Handle duplicate email error
      if (error.code === 11000 && error.keyPattern.email) {
        throw new AppError('Email already exists', 409, { field: 'email' });
      }
      // Handle validation errors
      if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message,
        }));
        throw new AppError('Validation failed', 400, details);
      }
      throw new AppError('Failed to create user', 500, { error: error.message });
    }
  }

  /**
   * Find user by email
   * @param {string} email - User email
   * @returns {Promise<Object|null>} User object or null if not found
   * @throws {AppError} If query fails
   */
  async findByEmail(email) {
    try {
      const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
      return user ? user.toJSON() : null;
    } catch (error) {
      throw new AppError('Failed to find user by email', 500, { error: error.message });
    }
  }

  /**
   * Find user by ID
   * @param {string} userId - User ID
   * @returns {Promise<Object|null>} User object or null if not found
   * @throws {AppError} If query fails
   */
  async findById(userId) {
    try {
      const user = await User.findById(userId);
      return user ? user.toJSON() : null;
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid user ID', 400, { field: 'userId' });
      }
      throw new AppError('Failed to find user by ID', 500, { error: error.message });
    }
  }

  /**
   * Find all users with pagination
   * @param {number} page - Page number (default: 1)
   * @param {number} limit - Items per page (default: 10)
   * @returns {Promise<Object>} Object with users array and pagination info
   * @throws {AppError} If query fails
   */
  async findAll(page = 1, limit = 10) {
    try {
      const skip = (page - 1) * limit;
      const users = await User.find().skip(skip).limit(limit);
      const total = await User.countDocuments();

      return {
        users: users.map(user => user.toJSON()),
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      };
    } catch (error) {
      throw new AppError('Failed to fetch users', 500, { error: error.message });
    }
  }

  /**
   * Update user
   * @param {string} userId - User ID
   * @param {Object} updateData - Data to update (name, email, role, isActive)
   * @returns {Promise<Object>} Updated user object
   * @throws {AppError} If update fails
   */
  async updateUser(userId, updateData) {
    try {
      // Don't allow password updates through this method
      delete updateData.password;

      const user = await User.findByIdAndUpdate(userId, updateData, {
        new: true,
        runValidators: true,
      });

      if (!user) {
        throw new AppError('User not found', 404, { field: 'userId' });
      }

      return user.toJSON();
    } catch (error) {
      // Handle duplicate email error
      if (error.code === 11000 && error.keyPattern.email) {
        throw new AppError('Email already exists', 409, { field: 'email' });
      }
      // Handle validation errors
      if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message,
        }));
        throw new AppError('Validation failed', 400, details);
      }
      // Handle CastError (invalid ID format)
      if (error.name === 'CastError') {
        throw new AppError('Invalid user ID', 400, { field: 'userId' });
      }
      // Re-throw AppError as-is
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to update user', 500, { error: error.message });
    }
  }

  /**
   * Delete user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Deleted user object
   * @throws {AppError} If deletion fails
   */
  async deleteUser(userId) {
    try {
      const user = await User.findByIdAndDelete(userId);

      if (!user) {
        throw new AppError('User not found', 404, { field: 'userId' });
      }

      return user.toJSON();
    } catch (error) {
      // Handle CastError (invalid ID format)
      if (error.name === 'CastError') {
        throw new AppError('Invalid user ID', 400, { field: 'userId' });
      }
      // Re-throw AppError as-is
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to delete user', 500, { error: error.message });
    }
  }
}

module.exports = new UserRepository();
