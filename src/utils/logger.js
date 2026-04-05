const config = require('../config/environment');

/**
 * Simple Logger utility
 * In production, consider using Winston or Pino
 */
const logger = {
  info: (message) => {
    if (config.nodeEnv !== 'test') {
      console.log(`ℹ️  [INFO] ${new Date().toISOString()} - ${message}`);
    }
  },

  error: (message) => {
    if (config.nodeEnv !== 'test') {
      console.error(`❌ [ERROR] ${new Date().toISOString()} - ${message}`);
    }
  },

  warn: (message) => {
    if (config.nodeEnv !== 'test') {
      console.warn(`⚠️  [WARN] ${new Date().toISOString()} - ${message}`);
    }
  },

  debug: (message) => {
    if (config.logLevel === 'debug' && config.nodeEnv !== 'test') {
      console.log(`🐛 [DEBUG] ${new Date().toISOString()} - ${message}`);
    }
  },

  success: (message) => {
    if (config.nodeEnv !== 'test') {
      console.log(`✅ [SUCCESS] ${new Date().toISOString()} - ${message}`);
    }
  },
};

module.exports = logger;
