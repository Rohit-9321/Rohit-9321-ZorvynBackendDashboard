const rateLimit = require('express-rate-limit');
const config = require('../config/environment');
const { HTTP_STATUS, ERROR_CODES } = require('../config/constants');

/**
 * Global Rate Limiter
 * Applies to all routes by default
 */
const globalRateLimiter = rateLimit({
  windowMs: config.rateLimitWindow * 60 * 1000, // Convert minutes to milliseconds
  max: config.rateLimitMax, // Limit each IP to X requests per windowMs
  message: {
    success: false,
    error: {
      code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
      message: 'Too many requests from this IP, please try again later.',
    },
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skip: (req) => req.path === '/api/health',
  handler: (req, res) => {
    res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
      success: false,
      error: {
        code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
        message: 'Too many requests, please try again later.',
        retryAfter: req.rateLimit.resetTime,
      },
    });
  },
});

/**
 * Health Endpoint Rate Limiter
 * Lightweight cap to protect from abuse while allowing monitoring checks
 */
const healthRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // 50 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
      message: 'Too many health check requests, please try again later.',
    },
  },
  handler: (req, res) => {
    res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
      success: false,
      error: {
        code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
        message: 'Too many health check requests, please try again later.',
        retryAfter: req.rateLimit.resetTime,
      },
    });
  },
});

/**
 * Strict Rate Limiter for Login
 * More restrictive for authentication endpoints
 */
const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per windowMs
  message: {
    success: false,
    error: {
      code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
      message: 'Too many login attempts, please try again later.',
    },
  },
  skipSuccessfulRequests: true, // Don't count successful requests
  handler: (req, res) => {
    res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
      success: false,
      error: {
        code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
        message: 'Too many login attempts. Please try again in 15 minutes.',
      },
    });
  },
});

/**
 * API Rate Limiter
 * More lenient for general API endpoints
 */
const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 requests per minute
  message: {
    success: false,
    error: {
      code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
      message: 'Too many API requests, please try again later.',
    },
  },
});

module.exports = {
  globalRateLimiter,
  healthRateLimiter,
  loginRateLimiter,
  apiRateLimiter,
};
