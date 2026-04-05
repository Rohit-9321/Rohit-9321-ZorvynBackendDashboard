const mongoose = require('mongoose');
const { USER_ROLES, USER_STATUS } = require('../config/constants');
const { hashPassword, comparePassword: comparePasswordUtil } = require('../utils/password.utils');

/**
 * User Schema
 * Represents application users with roles and authentication
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address',
      ],
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters long'],
      select: false, // Don't return password by default in queries
    },

    role: {
      type: String,
      enum: [USER_ROLES.VIEWER, USER_ROLES.ANALYST, USER_ROLES.ADMIN],
      default: USER_ROLES.VIEWER,
      required: true,
    },

    status: {
      type: String,
      enum: [USER_STATUS.ACTIVE, USER_STATUS.INACTIVE],
      default: USER_STATUS.ACTIVE,
    },

    lastLogin: {
      type: Date,
      default: null,
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },

    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

/**
 * Pre-save hook: Hash password before saving
 */
userSchema.pre('save', async function preSaveHash(next) {
  // Only hash password if it has been modified
  if (!this.isModified('password')) {
    return next();
  }

  try {
    this.password = await hashPassword(this.password);
    next();
  } catch (error) {
    next(error);
  }
});

/**
 * Method: Compare password
 * Used during login to verify password
 */
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return comparePasswordUtil(candidatePassword, this.password);
};

/**
 * Method: Get user info without sensitive data
 */
userSchema.methods.toJSON = function toJSON() {
  const user = this.toObject();
  delete user.password;
  return user;
};

/**
 * Index for faster email lookups
 */
userSchema.index({ email: 1 });
userSchema.index({ status: 1 });

const User = mongoose.model('User', userSchema);

module.exports = User;
