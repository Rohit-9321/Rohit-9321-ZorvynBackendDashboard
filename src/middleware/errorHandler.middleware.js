const { HTTP_STATUS, ERROR_CODES } = require('../config/constants');
const logger = require('../utils/logger');
const { error: errorResponse } = require('../utils/response.utils');

/**
 * Global Error Handler Middleware
 * Catches and formats all errors
 */
const errorHandler = (err, req, res, next) => {
  logger.error(`${err.status || HTTP_STATUS.INTERNAL_SERVER_ERROR} - ${err.message}`);

  // Mongoose Validation Error
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((error) => ({
      field: error.path,
      message: error.message,
    }));
    return res.status(HTTP_STATUS.UNPROCESSABLE_ENTITY).json(errorResponse({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Validation failed',
      details,
    }));
  }

  // Mongoose Duplicate Key Error
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(HTTP_STATUS.CONFLICT).json(errorResponse({
      code: ERROR_CODES.DUPLICATE_EMAIL,
      message: `${field} already exists`,
    }));
  }

  // Custom Application Error
  if (err.isCustomError) {
    return res.status(err.status || HTTP_STATUS.INTERNAL_SERVER_ERROR).json(errorResponse({
      code: err.code || ERROR_CODES.INTERNAL_ERROR,
      message: err.message,
      details: err.details || null,
    }));
  }

  // Service/Controller-thrown error with explicit status
  if (err.status) {
    return res.status(err.status).json(errorResponse({
      code: err.code || ERROR_CODES.INTERNAL_ERROR,
      message: err.message,
      details: err.details || null,
    }));
  }

  // Default Server Error
  return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(errorResponse({
    code: ERROR_CODES.INTERNAL_ERROR,
    message: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message,
  }));
};

/**
 * 404 Not Found Middleware
 * Handles requests to undefined routes
 */
const notFoundHandler = (req, res) => {
  res.status(HTTP_STATUS.NOT_FOUND).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route not found: ${req.originalUrl}`,
    },
  });
};

module.exports = {
  errorHandler,
  notFoundHandler,
};
