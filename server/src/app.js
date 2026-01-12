/**
 * Express Application
 *
 * Initializes and configures the Express application.
 * Sets up middleware, routes, and error handling.
 */

const express = require('express');
const path = require('path');
const errorHandler = require('./middleware/errorHandler');

// Initialize Express app
const app = express();

// Middleware: Parse JSON request bodies
app.use(express.json());

// Middleware: Parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/health', require('./routes/health'));
app.use('/issues', require('./routes/issues'));

// Serve static frontend files from public directory
const publicPath = path.join(__dirname, '../public');
app.use(express.static(publicPath));

// SPA fallback: serve index.html for all non-API routes
app.get('*', (req, res, next) => {
  // Skip API routes
  if (req.path.startsWith('/health') || req.path.startsWith('/issues')) {
    return next();
  }
  res.sendFile(path.join(publicPath, 'index.html'));
});

// Error handling middleware (must be registered LAST)
app.use(errorHandler);

module.exports = app;
