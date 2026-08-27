const express = require('express');
const { validateRequest } = require('../middleware/validation.middleware');
const { authMiddleware, refreshTokenMiddleware } = require('../middleware/auth.middleware');
const { loginRateLimiter } = require('../middleware/rateLimit.middleware');
const { authSchemas } = require('../services/validationService');
