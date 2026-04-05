const express = require('express');
const { authMiddleware } = require('../middleware/auth.middleware');
const { authorizeRole } = require('../middleware/authorization.middleware');
const { validateRequest } = require('../middleware/validation.middleware');
const { userSchemas } = require('../services/validationService');
const {
  getAllUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  deleteUser,
} = require('../controllers/userController');

const router = express.Router();

/**
 * User Management Routes
 * All routes require authentication
 * Admin-only operations are protected
 */

// Middleware: All routes require authentication
router.use(authMiddleware);

/**
 * GET /api/users
 * Get all users (Admin only)
 */
router.get('/', authorizeRole('Admin'), getAllUsers);

/**
 * GET /api/users/:id
 * Get user by ID
 */
router.get('/:id', (req, res, next) => {
  const { id } = req.params;

  // Allow user to view own profile or admin can view anyone
  if (req.user.id !== id && req.user.role !== 'Admin') {
    return res.status(403).json({
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: 'You can only view your own profile',
      },
    });
  }
  next();
}, getUserById);

/**
 * PUT /api/users/:id
 * Update user (Admin only)
 */
router.put('/:id', authorizeRole('Admin'), validateRequest(userSchemas.update), updateUser);

/**
 * PATCH /api/users/:id/status
 * Update user status (Admin only)
 */
router.patch(
  '/:id/status',
  authorizeRole('Admin'),
  validateRequest(userSchemas.updateStatus),
  updateUserStatus,
);

/**
 * DELETE /api/users/:id
 * Delete/deactivate user (Admin only)
 */
router.delete('/:id', authorizeRole('Admin'), deleteUser);

module.exports = router;
