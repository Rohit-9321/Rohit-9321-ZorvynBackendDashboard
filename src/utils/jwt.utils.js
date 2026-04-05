const jwt = require('jsonwebtoken');
const config = require('../config/environment');
const logger = require('./logger');

/**
 * Generate Access Token
 * Expires in 24 hours by default
 */
const generateAccessToken = (user) => {
  const payload = {
    id: user._id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
  };

  try {
    const token = jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiry,
      algorithm: 'HS256',
    });
    return token;
  } catch (error) {
    logger.error(`Error generating access token: ${error.message}`);
    throw error;
  }
};

/**
 * Generate Refresh Token
 * Used to get new access token when it expires
 */
const generateRefreshToken = (user) => {
  const payload = {
    id: user._id,
    email: user.email,
  };

  try {
    const token = jwt.sign(payload, config.jwtRefreshSecret, {
      expiresIn: config.jwtRefreshExpiry,
      algorithm: 'HS256',
    });
    return token;
  } catch (error) {
    logger.error(`Error generating refresh token: ${error.message}`);
    throw error;
  }
};

/**
 * Verify Access Token
 */
const verifyAccessToken = (token) => {
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    return decoded;
  } catch (error) {
    logger.error(`Error verifying access token: ${error.message}`);
    throw error;
  }
};

/**
 * Verify Refresh Token
 */
const verifyRefreshToken = (token) => {
  try {
    const decoded = jwt.verify(token, config.jwtRefreshSecret);
    return decoded;
  } catch (error) {
    logger.error(`Error verifying refresh token: ${error.message}`);
    throw error;
  }
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
