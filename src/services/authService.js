const User = require('../models/User');
const { generateAccessToken, generateRefreshToken } = require('../utils/jwt.utils');
const { createError } = require('../utils/error.utils');
const { HTTP_STATUS, ERROR_CODES, USER_STATUS } = require('../config/constants');
const logger = require('../utils/logger');

/**
 * Auth Service
 * Handles registration, login, and token generation
 */

/**
 * Register a new user
 */
const register = async (userData) => {
  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email: userData.email });
    if (existingUser) {
      throw createError({
        message: 'Email already registered',
        code: ERROR_CODES.DUPLICATE_EMAIL,
        status: HTTP_STATUS.CONFLICT,
      });
    }

    // Create new user
    const user = new User({
      name: userData.name,
      email: userData.email,
      password: userData.password,
      role: userData.role || 'Viewer',
      status: USER_STATUS.ACTIVE,
    });

    await user.save();

    logger.info(`New user registered: ${user.email}`);

    // Return user data without password
    return {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
    };
  } catch (error) {
    if (!error.status) {
      logger.error(`Register error: ${error.message}`);
    }
    throw error;
  }
};

/**
 * Login user and generate tokens
 */
const login = async (email, password) => {
  try {
    // Find user by email with password field
    const userQuery = User.findOne({ email });
    const user = typeof userQuery.select === 'function'
      ? await userQuery.select('+password')
      : await userQuery;

    if (!user) {
      throw createError({
        message: 'Invalid email or password',
        code: ERROR_CODES.INVALID_CREDENTIALS,
        status: HTTP_STATUS.UNAUTHORIZED,
      });
    }

    // Check if user is active
    if (user.status === USER_STATUS.INACTIVE) {
      throw createError({
        message: 'User account is inactive',
        code: ERROR_CODES.USER_INACTIVE,
        status: HTTP_STATUS.FORBIDDEN,
      });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw createError({
        message: 'Invalid email or password',
        code: ERROR_CODES.INVALID_CREDENTIALS,
        status: HTTP_STATUS.UNAUTHORIZED,
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    logger.info(`User logged in: ${user.email}`);

    return {
      accessToken,
      refreshToken,
      expiresIn: 86400, // 24 hours in seconds
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    };
  } catch (error) {
    if (!error.status) {
      logger.error(`Login error: ${error.message}`);
    }
    throw error;
  }
};

/**
 * Refresh access token
 */
const refreshAccessToken = async (userId) => {
  try {
    const user = await User.findById(userId);

    if (!user) {
      throw createError({
        message: 'User not found',
        code: ERROR_CODES.USER_NOT_FOUND,
        status: HTTP_STATUS.NOT_FOUND,
      });
    }

    if (user.status === USER_STATUS.INACTIVE) {
      throw createError({
        message: 'User account is inactive',
        code: ERROR_CODES.USER_INACTIVE,
        status: HTTP_STATUS.FORBIDDEN,
      });
    }

    const accessToken = generateAccessToken(user);

    return {
      accessToken,
      expiresIn: 86400, // 24 hours
    };
  } catch (error) {
    if (!error.status) {
      logger.error(`Token refresh error: ${error.message}`);
    }
    throw error;
  }
};

/**
 * Verify user exists and is active
 */
const getUserById = async (userId) => {
  try {
    const user = await User.findById(userId);

    if (!user) {
      throw createError({
        message: 'User not found',
        code: ERROR_CODES.USER_NOT_FOUND,
        status: HTTP_STATUS.NOT_FOUND,
      });
    }

    return {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      lastLogin: user.lastLogin,
    };
  } catch (error) {
    if (!error.status) {
      logger.error(`Get user error: ${error.message}`);
    }
    throw error;
  }
};

module.exports = {
  register,
  login,
  refreshAccessToken,
  getUserById,
};
