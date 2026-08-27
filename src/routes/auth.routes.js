const express = require('express');
const { validateRequest } = require('../middleware/validation.middleware');
const { authMiddleware, refreshTokenMiddleware } = require('../middleware/auth.middleware');
const { loginRateLimiter } = require('../middleware/rateLimit.middleware');
const { authSchemas } = require('../services/validationService');
const express = require('express');
const { validateRequest } = require('../middleware/validation.middleware');
const { authMiddleware, refreshTokenMiddleware } = require('../middleware/auth.middleware');
const { loginRateLimiter } = require('../middleware/rateLimit.middleware');
const { authSchemas } = require('../services/validationService');
const {
  register,
  login,
  refreshToken,
  logout,
  getCurrentUser,
} = require('../controllers/authController');

const router = express.Router();

/**
 * Authentication Routes
 * POST /api/auth/register - Register new user
 * POST /api/auth/login - User login
 * POST /api/auth/refresh - Refresh access token
 * POST /api/auth/logout - User logout
 * GET /api/auth/me - Get current user
 */

// Public routes
router.post('/register', validateRequest(authSchemas.register), register);
router.post('/login', loginRateLimiter, validateRequest(authSchemas.login), login);
router.post('/refresh', refreshTokenMiddleware, refreshToken);

// Protected routes
router.post('/logout', authMiddleware, logout);
router.get('/me', authMiddleware, getCurrentUser);

module.exports = router;
