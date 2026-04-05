const { HTTP_STATUS } = require('../config/constants');
const userService = require('../services/userService');
const mongoose = require('mongoose');

/**
 * User Controller
 * Handles user management operations
 */

/**
 * Get all users
 * GET /api/users
 */
const getAllUsers = async (req, res, next) => {
  try {
    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 10;

    const result = await userService.getAllUsers(page, limit);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user by ID
 * GET /api/users/:id
 */
const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid user id',
        },
      });
    }

    const user = await userService.getUserById(id);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: user,
    });
  } catch (error) {
    if (error.status === HTTP_STATUS.NOT_FOUND || error.code === 'NOT_FOUND') {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'User not found',
        },
      });
    }

    next(error);
  }
};

/**
 * Update user
 * PUT /api/users/:id
 */
const updateUser = async (req, res, next) => {
  try {
    const updateData = req.body;
    const user = await userService.updateUser(req.params.id, updateData);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update user status
 * PATCH /api/users/:id/status
 */
const updateUserStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const result = await userService.updateUserStatus(req.params.id, status);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: {
        message: `User status updated to ${status}`,
        ...result,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete user (deactivate)
 * DELETE /api/users/:id
 */
const deleteUser = async (req, res, next) => {
  try {
    const result = await userService.deleteUser(req.params.id);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  deleteUser,
};
