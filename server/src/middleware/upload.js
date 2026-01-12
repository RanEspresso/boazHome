/**
 * File Upload Middleware
 *
 * Multer configuration for handling CSV file uploads.
 * Uses memory storage for small files (< 1MB).
 */

const multer = require('multer');

/**
 * Multer configuration for CSV uploads
 * - Memory storage (no disk I/O)
 * - 1MB max file size
 * - Single file only
 * - CSV files only
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 1 * 1024 * 1024, // 1MB max
    files: 1
  },
  fileFilter: (req, file, cb) => {
    // Accept CSV files by mimetype or extension
    const isCSV = file.mimetype === 'text/csv' ||
                  file.mimetype === 'application/csv' ||
                  file.originalname.toLowerCase().endsWith('.csv');

    if (isCSV) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  }
});

module.exports = upload;
