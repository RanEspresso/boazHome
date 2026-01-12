/**
 * Environment Configuration Loader
 *
 * Loads and validates environment variables using dotenv.
 * Exports a validated configuration object for use across the application.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

/**
 * Validates that all required environment variables are present
 * @throws {Error} if any required variable is missing
 */
function validateEnv() {
  const required = [
    'DB_HOST',
    'DB_PORT',
    'DB_NAME',
    'DB_USER',
    'DB_PASSWORD',
    'NODE_ENV',
    'PORT'
  ];

  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      'Please create a .env file based on .env.example'
    );
  }
}

// Validate on module load
validateEnv();

/**
 * Exported configuration object
 * All environment variables are validated and ready for use
 */
const config = {
  db: {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
  },
  server: {
    port: parseInt(process.env.PORT, 10),
    env: process.env.NODE_ENV
  }
};

module.exports = config;
