require('dotenv').config();

const nodeEnv = process.env.NODE_ENV || 'development';

const getJwtSecret = (envKey, testDefault) => {
  const value = process.env[envKey];

  if (value) {
    return value;
  }

  if (nodeEnv === 'test') {
    return testDefault;
  }

  throw new Error(`Missing required environment variable: ${envKey}`);
};

const config = {
  // Server
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv,
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:5000',

  // Database
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/finance-dashboard',

  // JWT
  jwtSecret: getJwtSecret('JWT_SECRET', 'test-jwt-secret'),
  jwtExpiry: process.env.JWT_EXPIRY || '24h',
  jwtRefreshSecret: getJwtSecret('JWT_REFRESH_SECRET', 'test-jwt-refresh-secret'),
  jwtRefreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',

  // Rate Limiting
  rateLimitWindow: parseInt(process.env.RATE_LIMIT_WINDOW, 10) || 15, // minutes
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100, // requests per window

  // Logging
  logLevel: process.env.LOG_LEVEL || 'development',

  // Features
  enableRateLimit: process.env.ENABLE_RATE_LIMIT !== 'false',
};

module.exports = config;
