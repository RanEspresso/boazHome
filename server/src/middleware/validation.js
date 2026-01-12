/**
 * Validation Middleware
 *
 * Joi-based request validation middleware for Express.
 * Validates request body against provided schema and returns structured errors.
 */

/**
 * Creates validation middleware for a given Joi schema
 * @param {Object} schema - Joi validation schema
 * @returns {Function} Express middleware function
 */
function validateRequest(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false });

    if (error) {
      // Extract field-level error details
      const details = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        error: 'Validation failed',
        details
      });
    }

    // Store validated data for use in route handlers
    req.validatedBody = value;
    next();
  };
}

module.exports = { validateRequest };
