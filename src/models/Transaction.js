const mongoose = require('mongoose');
const { TRANSACTION_TYPES, TRANSACTION_CATEGORIES } = require('../config/constants');

/**
 * Transaction Schema
 * Represents financial transactions/entries
 */
const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },

    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
      max: [999999999.99, 'Amount is too large'],
      validate: {
        validator: (value) => /^\d+(\.\d{1,2})?$/.test(value.toString()),
        message: 'Amount must have at most 2 decimal places',
      },
    },

    type: {
      type: String,
      enum: [TRANSACTION_TYPES.INCOME, TRANSACTION_TYPES.EXPENSE],
      required: [true, 'Transaction type is required'],
      index: true,
    },

    category: {
      type: String,
      enum: TRANSACTION_CATEGORIES,
      required: [true, 'Category is required'],
      index: true,
    },

    date: {
      type: Date,
      required: [true, 'Transaction date is required'],
      index: true,
    },

    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },

    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },

    deletedAt: {
      type: Date,
      default: null,
    },

    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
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
 * Pre-find hook: Exclude soft-deleted records by default
 */
transactionSchema.pre(/^find/, function filterDeleted(next) {
  // Only filter out deleted records if the query doesn't explicitly include them
  if (!this.getOptions().includeDeleted) {
    this.where({ isDeleted: false });
  }
  next();
});

/**
 * Method: Soft delete a transaction
 */
transactionSchema.methods.softDelete = async function softDelete(userId) {
  this.isDeleted = true;
  this.deletedAt = new Date();
  this.deletedBy = userId;
  return this.save();
};

/**
 * Method: Restore a soft-deleted transaction
 */
transactionSchema.methods.restore = async function restore() {
  this.isDeleted = false;
  this.deletedAt = null;
  this.deletedBy = null;
  return this.save();
};

/**
 * Indexes for better query performance
 */
transactionSchema.index({ userId: 1, createdAt: -1 });
transactionSchema.index({ userId: 1, category: 1 });
transactionSchema.index({ userId: 1, type: 1 });
transactionSchema.index({ date: 1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = Transaction;
