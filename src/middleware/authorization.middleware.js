const { HTTP_STATUS, ERROR_CODES, PERMISSIONS } = require('../config/constants');
const logger = require('../utils/logger');

/**
 * Authorization Middleware
 * Checks if user has required role
 */
const authorizeRole = (...allowedRoles) => (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: {
          code: ERROR_CODES.UNAUTHORIZED,
          message: 'User not authenticated',
        },
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      logger.warn(`Unauthorized access attempt by user ${req.user.id} with role ${req.user.role}`);
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        error: {
          code: ERROR_CODES.FORBIDDEN,
          message: `Access denied. Required role: ${allowedRoles.join(', ')}`,
        },
      });
    }

    next();
  } catch (error) {
    logger.error(error.message);
    return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      success: false,
      error: {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: 'Authorization error',
      },
    });
  }
};

/**
 * Permission Check Middleware
 * Checks if user has specific permission
 */
const checkPermission = (permission) => (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: {
          code: ERROR_CODES.UNAUTHORIZED,
          message: 'User not authenticated',
        },
      });
    }

    const rolePermissions = PERMISSIONS[req.user.role];

    if (!rolePermissions || !rolePermissions[permission]) {
      logger.warn(`Permission denied for user ${req.user.id}: ${permission}`);
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        error: {
          code: ERROR_CODES.FORBIDDEN,
          message: 'Insufficient permissions',
        },
      });
    }

    next();
  } catch (error) {
    logger.error(error.message);
    return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      success: false,
      error: {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: 'Permission check error',
      },
    });
  }
};

module.exports = {
  authorizeRole,
  checkPermission,
};
