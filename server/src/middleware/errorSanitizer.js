/**
 * Error Sanitization Utility
 *
 * Maps database error codes and other sensitive errors to safe, user-friendly messages.
 * Prevents credential leakage and internal implementation details from being exposed.
 */

/**
 * Sanitizes database errors to prevent credential and schema leakage
 * @param {Error} error - The original error object
 * @returns {Object} Sanitized error with safe message and code
 */
function sanitizeDatabaseError(error) {
  // PostgreSQL error codes
  const errorCodeMap = {
    // Connection errors
    'ECONNREFUSED': 'Database connection failed',
    'ETIMEDOUT': 'Database connection timeout',
    'ENOTFOUND': 'Database host not found',

    // Authentication errors
    '28P01': 'Database authentication failed',
    '28000': 'Database authentication failed',

    // Database/schema errors
    '3D000': 'Database does not exist',
    '42P01': 'Database table not found',

    // Generic connection errors
    '08000': 'Database connection error',
    '08003': 'Database connection does not exist',
    '08006': 'Database connection failure'
  };

  // Check for PostgreSQL error codes
  if (error.code && errorCodeMap[error.code]) {
    return {
      message: errorCodeMap[error.code],
      code: 'DATABASE_ERROR'
    };
  }

  // Check for connection errors
  if (error.message && error.message.includes('connect')) {
    return {
      message: 'Database connection failed',
      code: 'CONNECTION_ERROR'
    };
  }

  // Generic database error (removes all details)
  return {
    message: 'Database operation failed',
    code: 'DATABASE_ERROR'
  };
}

/**
 * Sanitizes any error to prevent sensitive information leakage
 * @param {Error} error - The original error object
 * @returns {Object} Sanitized error object
 */
function sanitizeError(error) {
  // Database-related errors
  if (error.code || (error.message && error.message.toLowerCase().includes('database'))) {
    return sanitizeDatabaseError(error);
  }

  // Generic application errors (keep message if not sensitive)
  const isSensitive =
    error.message.includes('password') ||
    error.message.includes('credential') ||
    error.message.includes('secret') ||
    error.message.includes('token');

  if (isSensitive) {
    return {
      message: 'An error occurred',
      code: 'INTERNAL_ERROR'
    };
  }

  // Return safe error message
  return {
    message: error.message || 'An error occurred',
    code: error.code || 'INTERNAL_ERROR'
  };
}

module.exports = {
  sanitizeError,
  sanitizeDatabaseError
};
