const AuthService = require('../services/AuthService');
const AppError = require('../utils/AppError');

/**
 * JWT Authentication Middleware
 * Verifies JWT token from Authorization header and attaches user ID to request
 */
const authMiddleware = (req, res, next) => {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authorization header missing or invalid', 401, {
        code: 'MISSING_TOKEN',
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = AuthService.verifyToken(token);

    // Attach user ID to request object
    req.userId = decoded.userId;
    req.user = { id: decoded.userId };

    next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }
    next(new AppError('Authentication failed', 401, { error: error.message }));
  }
};

/**
 * Optional Authentication Middleware
 * Attempts to verify JWT token but doesn't fail if missing
 */
const optionalAuthMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = AuthService.verifyToken(token);
      req.userId = decoded.userId;
      req.user = { id: decoded.userId };
    }
    next();
  } catch (error) {
    // Silently fail - user is optional
    next();
  }
};

module.exports = {
  authMiddleware,
  optionalAuthMiddleware,
};
