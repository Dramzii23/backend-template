/**
 * Standardized response formatting utilities
 * Ensures consistent API response structure across all endpoints
 */

/**
 * Format successful response
 * @param {Object} data - Response data
 * @param {string} message - Optional response message
 * @param {number} statusCode - HTTP status code (default: 200)
 * @returns {Object} Formatted response object
 */
const successResponse = (data, message = 'Success', statusCode = 200) => {
  return {
    success: true,
    statusCode,
    message,
    data,
  };
};

/**
 * Format error response
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code (default: 500)
 * @param {string} errorCode - Error code for client handling
 * @param {Object} details - Optional error details
 * @returns {Object} Formatted error response object
 */
const errorResponse = (message, statusCode = 500, errorCode = 'INTERNAL_ERROR', details = null) => {
  return {
    success: false,
    statusCode,
    errorCode,
    message,
    details,
  };
};

/**
 * Format paginated response
 * @param {Array} data - Array of items
 * @param {number} total - Total number of items
 * @param {number} page - Current page number
 * @param {number} limit - Items per page
 * @param {string} message - Optional response message
 * @returns {Object} Formatted paginated response object
 */
const paginatedResponse = (data, total, page = 1, limit = 10, message = 'Success') => {
  return {
    success: true,
    statusCode: 200,
    message,
    data,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  };
};

/**
 * Send success response via Express response object
 * @param {Object} res - Express response object
 * @param {Object} data - Response data
 * @param {string} message - Optional response message
 * @param {number} statusCode - HTTP status code (default: 200)
 */
const sendSuccess = (res, data, message = 'Success', statusCode = 200) => {
  res.status(statusCode).json(successResponse(data, message, statusCode));
};

/**
 * Send error response via Express response object
 * @param {Object} res - Express response object
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code (default: 500)
 * @param {string} errorCode - Error code for client handling
 * @param {Object} details - Optional error details
 */
const sendError = (res, message, statusCode = 500, errorCode = 'INTERNAL_ERROR', details = null) => {
  res.status(statusCode).json(errorResponse(message, statusCode, errorCode, details));
};

/**
 * Send paginated response via Express response object
 * @param {Object} res - Express response object
 * @param {Array} data - Array of items
 * @param {number} total - Total number of items
 * @param {number} page - Current page number
 * @param {number} limit - Items per page
 * @param {string} message - Optional response message
 */
const sendPaginated = (res, data, total, page = 1, limit = 10, message = 'Success') => {
  res.status(200).json(paginatedResponse(data, total, page, limit, message));
};

module.exports = {
  successResponse,
  errorResponse,
  paginatedResponse,
  sendSuccess,
  sendError,
  sendPaginated,
};
