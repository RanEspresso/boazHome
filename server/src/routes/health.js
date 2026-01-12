/**
 * Health Check Route
 *
 * Implements GET /health endpoint that validates database connectivity
 * and returns structured JSON responses per the OpenAPI contract.
 */

const express = require('express');
const { pool } = require('../config/database');

const router = express.Router();

/**
 * GET /health
 *
 * Returns HTTP 200 with healthy status when database is connected.
 * Returns HTTP 503 when database is unreachable.
 *
 * @route GET /health
 * @returns {Object} HealthResponse - { status: "healthy", timestamp: ISO8601, database: "connected" }
 * @returns {Object} HealthErrorResponse - { status: "unhealthy", timestamp: ISO8601, database: "disconnected", message: string }
 */
router.get('/', async (req, res, next) => {
  const timestamp = new Date().toISOString();

  try {
    // Execute simple query to verify database connectivity
    await pool.query('SELECT 1');

    // Database is healthy
    res.status(200).json({
      status: 'healthy',
      timestamp,
      database: 'connected'
    });
  } catch (error) {
    // Database connection failed - pass to error handler
    // Error handler will sanitize and return 503
    error.statusCode = 503;
    next(error);
  }
});

module.exports = router;
