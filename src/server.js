#!/usr/bin/env node

require('dotenv').config();

const app = require('./app');
const config = require('./config/environment');
const logger = require('./utils/logger');
const { connectDB, disconnectDB } = require('./config/database');

const PORT = config.port || 5000;
const HOST = '0.0.0.0';
let server;
let isShuttingDown = false;

/**
 * Start Server Properly (WAIT for DB)
 */
const startServer = async () => {
  try {
    await connectDB();
  } catch (error) {
    logger.error(`❌ Database startup failed: ${error.message}`);
    process.exit(1);
  }

  try {
    server = app.listen(PORT, HOST, () => {
      logger.success(`
╔════════════════════════════════════════════════════════╗
║   💰 Finance Dashboard Backend API                    ║
║   Started successfully                                ║
╚════════════════════════════════════════════════════════╝
      `);
      logger.info(`Server running on http://localhost:${PORT}`);
      logger.info(`Environment: ${config.nodeEnv}`);
      logger.info(`Rate limiting: ${config.enableRateLimit ? 'Enabled' : 'Disabled'}`);
    });

    /**
     * Handle server errors
     */
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        logger.error(`Port ${PORT} is already in use`);
      } else {
        logger.error(`Server error: ${error.message}`);
      }
      process.exit(1);
    });

    server.timeout = 300000;
  } catch (error) {
    logger.error(`❌ Failed to start HTTP server: ${error.message}`);
    process.exit(1);
  }
};

const gracefulShutdown = async (signal, exitCode = 0) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  logger.warn(`${signal} received, shutting down gracefully...`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      });
      logger.info('HTTP server closed');
    }

    await disconnectDB();
    process.exit(exitCode);
  } catch (error) {
    logger.error(`Error during shutdown: ${error.message}`);
    process.exit(1);
  }
};

process.on('SIGINT', () => {
  gracefulShutdown('SIGINT', 0);
});

process.on('SIGTERM', () => {
  gracefulShutdown('SIGTERM', 0);
});

/**
 * Global Error Handling
 */
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
  gracefulShutdown('unhandledRejection', 1);
});

process.on('uncaughtException', (error) => {
  logger.error(`Uncaught Exception: ${error.message}`);
  gracefulShutdown('uncaughtException', 1);
});

startServer();