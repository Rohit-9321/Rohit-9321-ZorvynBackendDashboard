const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('express-async-errors');

const config = require('./config/environment');
const { globalRateLimiter, healthRateLimiter } = require('./middleware/rateLimit.middleware');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler.middleware');

const app = express();
const morganFormat = config.nodeEnv === 'production' ? 'combined' : 'dev';

//Middleware: Security & Logging
app.use(helmet()); 
app.use(cors()); 
app.use(morgan(morganFormat)); 

//Middleware: Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

//Middleware: Rate limiting (if enabled)
if (config.enableRateLimit) {
  app.use(globalRateLimiter);
}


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

// Root endpoint for deployed base URL checks
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      message: 'Finance Dashboard API is running',
      health: '/api/health',
      endpoints: ['/api/auth', '/api/users', '/api/transactions', '/api/dashboard'],
    },
  });
});

// API Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/users.routes'));
app.use('/api/transactions', require('./routes/transactions.routes'));
app.use('/api/dashboard', require('./routes/dashboard.routes'));

// 404 handler (must be after all other routes)
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

module.exports = app;
