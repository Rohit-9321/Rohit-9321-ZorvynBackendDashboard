const { HTTP_STATUS } = require('../config/constants');
const authService = require('../services/authService');
const logger = require('../utils/logger');

/**
 * Auth Controller
 * Handles authentication logic
 */

/**
 * Register - Create new user account
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    // Validation is handled by middleware
    const userData = req.body;

    // Register user
    const newUser = await authService.register(userData);

    return res.status(HTTP_STATUS.CREATED).json({
      success: true,
      data: {
        message: 'User registered successfully',
        user: newUser,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Login - Authenticate user and return tokens
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Authenticate and get tokens
    const result = await authService.login(email, password);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Refresh Token - Get new access token
 * POST /api/auth/refresh
 */
const refreshToken = async (req, res, next) => {
  try {
    // User already verified by middleware
    const { id, email } = req.user;

    // Generate new access token
    const result = await authService.refreshAccessToken(id, email);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Logout - Invalidate session (for token-based auth, this is client-side)
 * POST /api/auth/logout
 */
const logout = async (req, res, next) => {
  try {
    // For JWT, logout is handled client-side by removing token
    // We can add logic to blacklist tokens if needed in production

    logger.info(`User ${req.user.email} logged out`);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: {
        message: 'Logged out successfully',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current user info
 * GET /api/auth/me
 */
const getCurrentUser = async (req, res, next) => {
  try {
    const user = await authService.getUserById(req.user.id);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  refreshToken,
  logout,
  getCurrentUser,
};
