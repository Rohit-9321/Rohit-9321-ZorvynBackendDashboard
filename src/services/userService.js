const User = require('../models/User');
const {
  HTTP_STATUS, ERROR_CODES, USER_STATUS, PAGINATION,
} = require('../config/constants');
const logger = require('../utils/logger');
const { formatUser, formatUserStatus, toId } = require('../utils/serializer');


const getAllUsers = async (page = 1, limit = 10) => {
  try {
    // Ensure limit doesn't exceed max
    const limitNum = Math.min(limit, PAGINATION.MAX_LIMIT);
    const pageNum = Math.max(page, 1);
    const skip = (pageNum - 1) * limitNum;

    // Get users
    const [users, total] = await Promise.all([
      User.find().skip(skip).limit(limitNum).sort({ createdAt: -1 }),
      User.countDocuments(),
    ]);

    return {
      items: users.map(formatUser),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
        hasNextPage: pageNum * limitNum < total,
        hasPrevPage: pageNum > 1,
      },
    };
  } catch (error) {
    logger.error(`Get all users error: ${error.message}`);
    throw error;
  }
};


const getUserById = async (userId) => {
  try {
    const user = await User.findById(userId);

    if (!user) {
      const error = new Error('User not found');
      error.code = 'NOT_FOUND';
      error.status = HTTP_STATUS.NOT_FOUND;
      throw error;
    }

    return formatUser(user);
  } catch (error) {
    if (!error.status) {
      logger.error(`Get user by ID error: ${error.message}`);
    }
    throw error;
  }
};


const updateUser = async (userId, updateData) => {
  try {
    // Check if updating email and if it already exists
    if (updateData.email) {
      const existingUser = await User.findOne({
        email: updateData.email,
        _id: { $ne: userId },
      });

      if (existingUser) {
        const error = new Error('Email already in use');
        error.code = ERROR_CODES.DUPLICATE_EMAIL;
        error.status = HTTP_STATUS.CONFLICT;
        throw error;
      }
    }

    const user = await User.findByIdAndUpdate(
      userId,
      {
        $set: updateData,
      },
      { new: true, runValidators: true },
    );

    if (!user) {
      const error = new Error('User not found');
      error.code = 'NOT_FOUND';
      error.status = HTTP_STATUS.NOT_FOUND;
      throw error;
    }

    logger.info(`User updated: ${user.email}`);

    return formatUser(user);
  } catch (error) {
    if (error.code === 11000) {
      const duplicateError = new Error('Email already in use');
      duplicateError.code = ERROR_CODES.DUPLICATE_EMAIL;
      duplicateError.status = HTTP_STATUS.CONFLICT;
      throw duplicateError;
    }

    if (!error.status) {
      logger.error(`Update user error: ${error.message}`);
    }
    throw error;
  }
};


const updateUserStatus = async (userId, status) => {
  try {
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { status } },
      { new: true, runValidators: true },
    );

    if (!user) {
      const error = new Error('User not found');
      error.code = 'NOT_FOUND';
      error.status = HTTP_STATUS.NOT_FOUND;
      throw error;
    }

    logger.info(`User status updated: ${user.email} → ${status}`);

    return formatUserStatus(user);
  } catch (error) {
    if (!error.status) {
      logger.error(`Update user status error: ${error.message}`);
    }
    throw error;
  }
};


const deleteUser = async (userId) => {
  try {
    // Find and deactivate user instead of deleting
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { status: USER_STATUS.INACTIVE } },
      { new: true },
    );

    if (!user) {
      const error = new Error('User not found');
      error.code = 'NOT_FOUND';
      error.status = HTTP_STATUS.NOT_FOUND;
      throw error;
    }

    logger.info(`User deactivated: ${user.email}`);

    return {
      id: toId(user._id),
      status: user.status,
      message: 'User has been deactivated',
    };
  } catch (error) {
    if (!error.status) {
      logger.error(`Delete user error: ${error.message}`);
    }
    throw error;
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  deleteUser,
};
