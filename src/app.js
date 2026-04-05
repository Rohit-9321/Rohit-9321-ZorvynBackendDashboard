const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('express-async-errors');

const config = require('./config/environment');
const { globalRateLimiter, healthRateLimiter } = require('./middleware/rateLimit.middleware');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler.middleware');

// Initialize Express app
const app = express();
const morganFormat = config.nodeEnv === 'production' ? 'combined' : 'dev';

/**
 * Middleware: Security & Logging
 */
app.use(helmet()); // Security headers
app.use(cors()); // Cross-origin requests
app.use(morgan(morganFormat)); // HTTP request logging by environment

/**
 * Middleware: Body parsing
 */
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

/**
 * Middleware: Rate limiting (if enabled)
 */
if (config.enableRateLimit) {
  app.use(globalRateLimiter);
}

/**
 * Routes
 */

// Health check endpoint
app.get('/api/health', healthRateLimiter, (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      message: 'Server is running',
      timestamp: new Date().toISOString(),
      environment: config.nodeEnv,
    },
  });
});

// API Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/users.routes'));
app.use('/api/transactions', require('./routes/transactions.routes'));
app.use('/api/dashboard', require('./routes/dashboard.routes'));

/**
 * Error Handling
 */

// 404 handler (must be after all other routes)
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

module.exports = app;
