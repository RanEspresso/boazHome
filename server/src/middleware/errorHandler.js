/**
 * Error Handling Middleware
 *
 * Catches all errors from route handlers, sanitizes them using errorSanitizer,
 * and returns structured JSON responses with appropriate HTTP status codes.
 */

const { sanitizeError } = require('./errorSanitizer');

/**
 * Express error handling middleware
 * Must be registered AFTER all routes
 *
 * @param {Error} err - Error object thrown by route handlers
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
function errorHandler(err, req, res, next) {
  // Log the original error for debugging (server-side only)
  console.error('Error occurred:', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });

  // Sanitize the error to remove sensitive information
  const sanitized = sanitizeError(err);

  // Determine HTTP status code
  const statusCode = determineStatusCode(err, sanitized);

  // Send sanitized error response
  res.status(statusCode).json({
    status: 'error',
    message: sanitized.message,
    code: sanitized.code
  });
}

/**
 * Determines appropriate HTTP status code based on error type
 * @param {Error} originalError - Original error object
 * @param {Object} sanitizedError - Sanitized error object
 * @returns {number} HTTP status code
 */
function determineStatusCode(originalError, sanitizedError) {
  // Explicit status code on error object
  if (originalError.statusCode) {
    return originalError.statusCode;
  }

  // Database connection errors = 503 Service Unavailable
  if (sanitizedError.code === 'CONNECTION_ERROR' ||
      sanitizedError.code === 'DATABASE_ERROR') {
    return 503;
  }

  // Validation errors = 400 Bad Request
  if (sanitizedError.code === 'VALIDATION_ERROR') {
    return 400;
  }

  // Not found errors = 404
  if (sanitizedError.code === 'NOT_FOUND') {
    return 404;
  }

  // Default to 500 Internal Server Error
  return 500;
}

module.exports = errorHandler;
