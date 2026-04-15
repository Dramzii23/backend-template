const jwt = require('jsonwebtoken');
const bcryptjs = require('bcryptjs');
const UserRepository = require('../repositories/UserRepository');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');

/**
 * AuthService - Business logic for authentication operations
 * Handles registration, login, and token generation
 */
class AuthService {
  /**
   * Register a new user
   * @param {string} name - User name
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<Object>} Object with user and token
   * @throws {AppError} If registration fails
   */
  async register(name, email, password) {
    try {
      // Check if user already exists
      const existingUser = await UserRepository.findByEmail(email);
      if (existingUser) {
        throw new AppError('Email already registered', 409, { field: 'email' });
      }

      // Create new user
      const userData = { name, email, password };
      const user = await UserRepository.createUser(userData);

      // Generate JWT token
      const token = this.generateToken(user._id);

      logger.info(`User registered successfully: ${email}`);

      return {
        user,
        token,
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      logger.error(`Registration failed for ${email}`, { error: error.message });
      throw new AppError('Registration failed', 500, { error: error.message });
    }
  }

  /**
   * Login user with email and password
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<Object>} Object with user and token
   * @throws {AppError} If login fails
   */
  async login(email, password) {
    try {
      // Find user by email (need password for comparison)
      const user = await UserRepository.findByEmail(email);
      if (!user) {
        throw new AppError('Invalid email or password', 401);
      }

      // Get user with password field for comparison
      const User = require('../models/User');
      const userWithPassword = await User.findById(user._id).select('+password');

      // Compare password
      const isPasswordValid = await userWithPassword.comparePassword(password);
      if (!isPasswordValid) {
        throw new AppError('Invalid email or password', 401);
      }

      // Generate JWT token
      const token = this.generateToken(user._id);

      logger.info(`User logged in successfully: ${email}`);

      return {
        user,
        token,
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      logger.error(`Login failed for ${email}`, { error: error.message });
      throw new AppError('Login failed', 500, { error: error.message });
    }
  }

  /**
   * Generate JWT token
   * @param {string} userId - User ID
   * @returns {string} JWT token
   */
  generateToken(userId) {
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

    return jwt.sign({ userId }, secret, { expiresIn });
  }

  /**
   * Verify JWT token
   * @param {string} token - JWT token
   * @returns {Object} Decoded token payload
   * @throws {AppError} If token is invalid or expired
   */
  verifyToken(token) {
    try {
      const secret = process.env.JWT_SECRET || 'your-secret-key';
      return jwt.verify(token, secret);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new AppError('Token has expired', 401, { code: 'TOKEN_EXPIRED' });
      }
      if (error.name === 'JsonWebTokenError') {
        throw new AppError('Invalid token', 401, { code: 'INVALID_TOKEN' });
      }
      throw new AppError('Token verification failed', 401, { error: error.message });
    }
  }
}

module.exports = new AuthService();
