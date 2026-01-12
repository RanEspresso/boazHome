/**
 * Issue Model
 *
 * Joi validation schemas for Issue entity.
 * Defines validation rules for creating and updating issues.
 */

const Joi = require('joi');

/**
 * Validation schema for creating a new issue
 * All fields are required
 */
const issueSchema = Joi.object({
  title: Joi.string().max(500).required(),
  description: Joi.string().max(10000).required(),
  site: Joi.string().max(200).required(),
  severity: Joi.string().valid('minor', 'major', 'critical').required(),
  status: Joi.string().valid('open', 'in_progress', 'resolved').required()
});

/**
 * Validation schema for updating an existing issue
 * All fields are optional, but at least one must be provided
 */
const issueUpdateSchema = Joi.object({
  title: Joi.string().max(500),
  description: Joi.string().max(10000),
  site: Joi.string().max(200),
  severity: Joi.string().valid('minor', 'major', 'critical'),
  status: Joi.string().valid('open', 'in_progress', 'resolved')
}).min(1); // At least one field required for update

/**
 * Validation schema for query parameters (search & filter)
 * All fields are optional
 */
const issueQuerySchema = Joi.object({
  q: Joi.string().max(500).allow('').optional(),
  status: Joi.string().valid('open', 'in_progress', 'resolved').optional(),
  severity: Joi.string().valid('minor', 'major', 'critical').optional(),
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(100).default(20)
});

/**
 * Validation schema for CSV import row
 * Uses same rules as issueSchema for consistency
 * createdAt is optional - if not provided, uses current timestamp
 */
const csvRowSchema = Joi.object({
  title: Joi.string().max(500).required(),
  description: Joi.string().max(10000).required(),
  site: Joi.string().max(200).required(),
  severity: Joi.string().valid('minor', 'major', 'critical').required(),
  status: Joi.string().valid('open', 'in_progress', 'resolved').required(),
  createdAt: Joi.string().isoDate().optional()
});

module.exports = {
  issueSchema,
  issueUpdateSchema,
  issueQuerySchema,
  csvRowSchema
};
