const bcrypt = require('bcryptjs');
const logger = require('./logger');

/**
 * Hash a plain text password
 */
const hashPassword = async (plainPassword) => {
  try {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(plainPassword, salt);
  } catch (error) {
    logger.error(`Error hashing password: ${error.message}`);
    throw error;
  }
};

/**
 * Compare plain password against stored hash
 */
const comparePassword = async (plainPassword, hashedPassword) => {
  try {
    return bcrypt.compare(plainPassword, hashedPassword);
  } catch (error) {
    logger.error(`Password comparison error: ${error.message}`);
    throw error;
  }
};

module.exports = {
  hashPassword,
  comparePassword,
};
