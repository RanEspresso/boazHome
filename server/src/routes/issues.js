/**
 * Issues Routes
 *
 * CRUD endpoints for clinical trial issues.
 * Handles create, read, list, update, delete, search, filter, dashboard, and CSV import.
 */

const express = require('express');
const { parse } = require('csv-parse');
const { pool } = require('../config/database');
const { issueSchema, issueUpdateSchema, issueQuerySchema, csvRowSchema } = require('../models/issue');
const { validateRequest } = require('../middleware/validation');
const upload = require('../middleware/upload');

const router = express.Router();

// Maximum rows allowed in CSV import
const MAX_CSV_ROWS = 1000;

/**
 * CREATE: POST /issues
 * Create a new issue with validation
 */
router.post('/', validateRequest(issueSchema), async (req, res, next) => {
  const { title, description, site, severity, status } = req.validatedBody;

  try {
    const result = await pool.query(
      `INSERT INTO issues (title, description, site, severity, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, title, description, site, severity, status, created_at, updated_at`,
      [title, description, site, severity, status]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

/**
 * DASHBOARD: GET /issues/dashboard
 * Get aggregate counts by status and severity
 */
router.get('/dashboard', async (req, res, next) => {
  try {
    // Get counts by status
    const statusResult = await pool.query(
      'SELECT status, COUNT(*)::int as count FROM issues GROUP BY status'
    );

    // Get counts by severity
    const severityResult = await pool.query(
      'SELECT severity, COUNT(*)::int as count FROM issues GROUP BY severity'
    );

    // Build response with default values of 0
    const statusCounts = {
      open: 0,
      in_progress: 0,
      resolved: 0
    };
    statusResult.rows.forEach(row => {
      statusCounts[row.status] = row.count;
    });

    const severityCounts = {
      minor: 0,
      major: 0,
      critical: 0
    };
    severityResult.rows.forEach(row => {
      severityCounts[row.severity] = row.count;
    });

    res.json({ statusCounts, severityCounts });
  } catch (error) {
    next(error);
  }
});

/**
 * LIST: GET /issues
 * Get all issues with search, filters, and pagination
 *
 * Query Parameters:
 * - q: Search term for full-text search on title
 * - status: Filter by status (open, in_progress, resolved)
 * - severity: Filter by severity (minor, major, critical)
 * - page: Page number (default 1)
 * - pageSize: Items per page (default 20, max 100)
 */
router.get('/', async (req, res, next) => {
  try {
    // Validate query parameters
    const { error, value } = issueQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: 'Invalid query parameters',
        details: error.details.map(d => ({
          field: d.path.join('.'),
          message: d.message
        }))
      });
    }

    const { q, status, severity, page, pageSize } = value;
    const offset = (page - 1) * pageSize;

    // Build dynamic WHERE clause
    const whereConditions = [];
    const params = [];
    let paramIndex = 1;

    // Full-text search on title
    if (q && q.trim() !== '') {
      whereConditions.push(`title_search @@ plainto_tsquery('english', $${paramIndex})`);
      params.push(q.trim());
      paramIndex++;
    }

    // Status filter
    if (status) {
      whereConditions.push(`status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }

    // Severity filter
    if (severity) {
      whereConditions.push(`severity = $${paramIndex}`);
      params.push(severity);
      paramIndex++;
    }

    const whereClause = whereConditions.length > 0
      ? `WHERE ${whereConditions.join(' AND ')}`
      : '';

    // Determine sort order: relevance when searching, created_at otherwise
    let orderClause;
    if (q && q.trim() !== '') {
      orderClause = `ORDER BY ts_rank(title_search, plainto_tsquery('english', $1)) DESC, created_at DESC`;
    } else {
      orderClause = 'ORDER BY created_at DESC';
    }

    // Get total count with filters
    const countQuery = `SELECT COUNT(*) FROM issues ${whereClause}`;
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);

    // Get paginated data with filters (exclude title_search from results)
    const dataQuery = `
      SELECT id, title, description, site, severity, status, created_at, updated_at
      FROM issues
      ${whereClause}
      ${orderClause}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    const dataResult = await pool.query(dataQuery, [...params, pageSize, offset]);

    res.json({
      issues: dataResult.rows,
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * READ: GET /issues/:id
 * Get a single issue by ID
 */
router.get('/:id', async (req, res, next) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      'SELECT id, title, description, site, severity, status, created_at, updated_at FROM issues WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Issue not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

/**
 * UPDATE: PUT /issues/:id
 * Update an existing issue with validation and locking
 */
router.put('/:id', validateRequest(issueUpdateSchema), async (req, res, next) => {
  const { id } = req.params;
  const updates = req.validatedBody;

  const fields = Object.keys(updates);
  const values = Object.values(updates);

  if (fields.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  // Build SET clause dynamically
  const setClause = fields.map((field, index) => `${field} = $${index + 2}`).join(', ');

  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Lock row for update (concurrent write protection)
      const lockResult = await client.query(
        'SELECT * FROM issues WHERE id = $1 FOR UPDATE',
        [id]
      );

      if (lockResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Issue not found' });
      }

      // Perform update
      const updateResult = await client.query(
        `UPDATE issues SET ${setClause} WHERE id = $1 RETURNING id, title, description, site, severity, status, created_at, updated_at`,
        [id, ...values]
      );

      await client.query('COMMIT');
      res.json(updateResult.rows[0]);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE: DELETE /issues/:id
 * Permanently delete an issue
 */
router.delete('/:id', async (req, res, next) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      'DELETE FROM issues WHERE id = $1',
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Issue not found' });
    }

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

/**
 * IMPORT: POST /issues/import
 * Bulk import issues from CSV file
 *
 * File Format:
 * - CSV with headers: title, description, site, severity, status
 * - Max 1000 rows
 * - Max 1MB file size
 *
 * Transaction Semantics:
 * - All-or-nothing: if any row fails validation, no rows are imported
 */
router.post('/import', upload.single('file'), async (req, res, next) => {
  // Check if file was uploaded
  if (!req.file) {
    return res.status(400).json({
      error: 'No file uploaded',
      details: [{ message: 'A CSV file is required' }]
    });
  }

  try {
    const records = [];
    const errors = [];

    // Parse CSV from buffer
    const parser = parse(req.file.buffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    });

    // Required columns
    const requiredColumns = ['title', 'description', 'site', 'severity', 'status'];

    let rowNumber = 1; // Header is row 1, data starts at row 2
    let headersValidated = false;

    for await (const record of parser) {
      rowNumber++;

      // Validate headers on first data row
      if (!headersValidated) {
        const headers = Object.keys(record);
        const missingColumns = requiredColumns.filter(col => !headers.includes(col));
        if (missingColumns.length > 0) {
          return res.status(400).json({
            error: 'Invalid CSV headers',
            details: missingColumns.map(col => ({
              message: `Missing required column: ${col}`
            }))
          });
        }
        headersValidated = true;
      }

      // Check row limit
      if (records.length >= MAX_CSV_ROWS) {
        return res.status(400).json({
          error: 'CSV exceeds maximum row limit',
          details: [{
            message: `Maximum ${MAX_CSV_ROWS} rows allowed`
          }]
        });
      }

      // Validate row using schema
      const { error, value } = csvRowSchema.validate(record, { abortEarly: false });
      if (error) {
        error.details.forEach(detail => {
          errors.push({
            row: rowNumber,
            field: detail.path.join('.'),
            message: detail.message
          });
        });
      } else {
        records.push(value);
      }
    }

    // If validation errors, return all of them
    if (errors.length > 0) {
      return res.status(400).json({
        error: 'CSV validation failed',
        details: errors
      });
    }

    // Handle empty file (headers only)
    if (records.length === 0) {
      return res.status(201).json({
        message: 'Successfully imported 0 issues',
        count: 0
      });
    }

    // Bulk insert in transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      for (const record of records) {
        if (record.createdAt) {
          // Insert with provided createdAt timestamp
          await client.query(
            `INSERT INTO issues (title, description, site, severity, status, created_at)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [record.title, record.description, record.site, record.severity, record.status, record.createdAt]
          );
        } else {
          // Use default timestamp
          await client.query(
            `INSERT INTO issues (title, description, site, severity, status)
             VALUES ($1, $2, $3, $4, $5)`,
            [record.title, record.description, record.site, record.severity, record.status]
          );
        }
      }

      await client.query('COMMIT');

      res.status(201).json({
        message: `Successfully imported ${records.length} issues`,
        count: records.length
      });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (error) {
    // Handle CSV parsing errors
    if (error.code === 'CSV_RECORD_INCONSISTENT_COLUMNS') {
      return res.status(400).json({
        error: 'Invalid CSV format',
        details: [{ message: 'Inconsistent number of columns' }]
      });
    }
    next(error);
  }
});

module.exports = router;
