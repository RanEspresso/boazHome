/**
 * Database Connection Pool
 *
 * Configures and exports a PostgreSQL connection pool using pg.Pool.
 * Handles connection pooling with configurable min/max connections,
 * timeouts, and graceful shutdown.
 */

const { Pool } = require('pg');
const config = require('./env');

/**
 * PostgreSQL connection pool
 * - Development: max 10 connections, no SSL
 * - Production: max 20 connections, SSL enabled (required for AWS RDS)
 * - Connection timeout: 30 seconds
 * - Idle timeout: 10 seconds
 */
const pool = new Pool({
  host: config.db.host,
  port: config.db.port,
  database: config.db.database,
  user: config.db.user,
  password: config.db.password,
  ssl: config.server.env === 'production' ? { rejectUnauthorized: false } : false,
  min: 2,
  max: config.server.env === 'production' ? 20 : 10,
  connectionTimeoutMillis: 30000,
  idleTimeoutMillis: 10000
});

/**
 * Error handler for pool errors
 * Logs errors but doesn't crash the application
 */
pool.on('error', (err, client) => {
  console.error('Unexpected error on idle client', err);
});

/**
 * Graceful shutdown function
 * Drains the pool and ends all connections
 */
async function shutdown() {
  try {
    await pool.end();
    console.log('Database pool has been shut down gracefully');
  } catch (err) {
    console.error('Error during database pool shutdown:', err);
    throw err;
  }
}

module.exports = {
  pool,
  shutdown
};
