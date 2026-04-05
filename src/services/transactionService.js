const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');
const {
  HTTP_STATUS, ERROR_CODES, PAGINATION, USER_ROLES, TRANSACTION_TYPES,
} = require('../config/constants');
const logger = require('../utils/logger');
const { formatTransaction, toId } = require('../utils/serializer');
const { toCsv } = require('../utils/csv.utils');

/**
 * Transaction Service
 * Handles transaction CRUD and filtering operations
 */

/**
 * Create a new transaction
 */
const createTransaction = async (userId, transactionData) => {
  try {
    const transaction = new Transaction({
      userId,
      amount: transactionData.amount,
      type: transactionData.type,
      category: transactionData.category,
      date: transactionData.date,
      notes: transactionData.notes || '',
    });

    await transaction.save();

    logger.info(`Transaction created: ${transaction._id} by user ${userId}`);

    return formatTransaction(transaction);
  } catch (error) {
    logger.error(`Create transaction error: ${error.message}`);
    throw error;
  }
};

/**
 * Get all transactions with filtering and pagination
 */
const getAllTransactions = async (userId, filters = {}, isAdmin = false) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      type,
      startDate,
      endDate,
      minAmount,
      maxAmount,
    } = filters;

    const limitNum = Math.min(limit, PAGINATION.MAX_LIMIT);
    const pageNum = Math.max(page, 1);
    const skip = (pageNum - 1) * limitNum;

    // Build query
    const query = { isDeleted: false };

    // If not admin, only show user's own transactions
    if (!isAdmin) {
      query.userId = userId;
    }

    // Apply filters
    if (category) {
      query.category = category;
    }
    if (type) {
      query.type = type;
    }

    // Date range filter
    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        query.date.$lte = new Date(endDate);
      }
    }

    // Amount range filter
    if (minAmount || maxAmount) {
      query.amount = {};
      if (minAmount) {
        query.amount.$gte = Number.parseFloat(minAmount);
      }
      if (maxAmount) {
        query.amount.$lte = Number.parseFloat(maxAmount);
      }
    }

    // Get transactions
    const [transactions, total] = await Promise.all([
      Transaction.find(query)
        .populate('userId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Transaction.countDocuments(query),
    ]);

    const mappedTransactions = transactions.map((t) => formatTransaction(t));

    return {
      items: mappedTransactions,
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
    logger.error(`Get all transactions error: ${error.message}`);
    throw error;
  }
};

/**
 * Get transaction by ID
 */
const getTransactionById = async (transactionId, userId = null, isAdmin = false) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(transactionId)) {
      const invalidIdError = new Error('Transaction not found');
      invalidIdError.code = 'NOT_FOUND';
      invalidIdError.status = HTTP_STATUS.NOT_FOUND;
      throw invalidIdError;
    }

    const query = { _id: transactionId, isDeleted: false };

    // If not admin, check ownership
    if (!isAdmin && userId) {
      query.userId = userId;
    }

    const transactionQuery = Transaction.findOne(query);
    const transaction = typeof transactionQuery.populate === 'function'
      ? await transactionQuery.populate('userId', 'name email')
      : await transactionQuery;

    if (!transaction) {
      const error = new Error('Transaction not found');
      error.code = 'NOT_FOUND';
      error.status = HTTP_STATUS.NOT_FOUND;
      throw error;
    }

    return formatTransaction(transaction);
  } catch (error) {
    if (!error.status) {
      logger.error(`Get transaction error: ${error.message}`);
    }
    throw error;
  }
};

/**
 * Update transaction
 */
const updateTransaction = async (transactionId, updateData, userId = null, isAdmin = false) => {
  try {
    const query = { _id: transactionId, isDeleted: false };

    if (!isAdmin && userId) {
      query.userId = userId;
    }

    const transaction = await Transaction.findOneAndUpdate(query, updateData, {
      new: true,
      runValidators: true,
    });

    if (!transaction) {
      const error = new Error('Transaction not found');
      error.code = 'NOT_FOUND';
      error.status = HTTP_STATUS.NOT_FOUND;
      throw error;
    }

    logger.info(`Transaction updated: ${transactionId}`);

    return formatTransaction(transaction);
  } catch (error) {
    if (!error.status) {
      logger.error(`Update transaction error: ${error.message}`);
    }
    throw error;
  }
};

/**
 * Soft delete transaction
 */
const deleteTransaction = async (transactionId, userId, deletedBy = null, isAdmin = false) => {
  try {
    const query = { _id: transactionId, isDeleted: false };

    if (!isAdmin) {
      query.userId = userId;
    }

    const transaction = await Transaction.findOne(query);

    if (!transaction) {
      const error = new Error('Transaction not found');
      error.code = 'NOT_FOUND';
      error.status = HTTP_STATUS.NOT_FOUND;
      throw error;
    }

    // Use the softDelete method from model
    await transaction.softDelete(deletedBy || userId);

    logger.info(`Transaction soft deleted: ${transactionId}`);

    return {
      id: toId(transaction._id),
      message: 'Transaction deleted successfully',
    };
  } catch (error) {
    if (!error.status) {
      logger.error(`Delete transaction error: ${error.message}`);
    }
    throw error;
  }
};

/**
 * Restore soft-deleted transaction
 */
const restoreTransaction = async (transactionId, userId = null, isAdmin = false) => {
  try {
    const query = { _id: transactionId, isDeleted: true };

    if (!isAdmin && userId) {
      query.userId = userId;
    }

    const transactionQuery = Transaction.findOne(query);
    const transaction = typeof transactionQuery.setOptions === 'function'
      ? await transactionQuery.setOptions({ includeDeleted: true })
      : await transactionQuery;

    if (!transaction) {
      const error = new Error('Transaction not found or not deleted');
      error.code = 'NOT_FOUND';
      error.status = HTTP_STATUS.NOT_FOUND;
      throw error;
    }

    // Use the restore method from model
    await transaction.restore();

    logger.info(`Transaction restored: ${transactionId}`);

    return {
      id: toId(transaction._id),
      isDeleted: false,
      message: 'Transaction restored successfully',
    };
  } catch (error) {
    if (!error.status) {
      logger.error(`Restore transaction error: ${error.message}`);
    }
    throw error;
  }
};

/**
 * Search transactions
 */
const searchTransactions = async (userId, searchQuery = {}, isAdmin = false) => {
  try {
    const {
      q = '',
      minAmount,
      maxAmount,
      category,
      page = 1,
      limit = 10,
    } = searchQuery;

    const limitNum = Math.min(limit, PAGINATION.MAX_LIMIT);
    const pageNum = Math.max(page, 1);
    const skip = (pageNum - 1) * limitNum;

    const query = { isDeleted: false };

    // If not admin, only search user's transactions
    if (!isAdmin) {
      query.userId = userId;
    }

    // Text search in category and notes
    if (q) {
      query.$or = [
        { category: { $regex: q, $options: 'i' } },
        { notes: { $regex: q, $options: 'i' } },
      ];
    }

    // Amount range
    if (minAmount || maxAmount) {
      query.amount = {};
      if (minAmount) {
        query.amount.$gte = Number.parseFloat(minAmount);
      }
      if (maxAmount) {
        query.amount.$lte = Number.parseFloat(maxAmount);
      }
    }

    // Category filter
    if (category) {
      query.category = category;
    }

    const [transactions, total] = await Promise.all([
      Transaction.find(query)
        .populate('userId', 'name email')
        .sort({ date: -1 })
        .skip(skip)
        .limit(limitNum),
      Transaction.countDocuments(query),
    ]);

    const mappedTransactions = transactions.map((t) => formatTransaction(t));

    return {
      items: mappedTransactions,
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
    logger.error(`Search transactions error: ${error.message}`);
    throw error;
  }
};

const normalizeTransactionType = (type) => {
  if (!type) {
    return null;
  }

  const normalized = String(type).trim().toLowerCase();

  if (normalized === 'income') {
    return TRANSACTION_TYPES.INCOME;
  }

  if (normalized === 'expense') {
    return TRANSACTION_TYPES.EXPENSE;
  }

  const error = new Error('Invalid transaction type. Use income or expense.');
  error.code = ERROR_CODES.VALIDATION_ERROR;
  error.status = HTTP_STATUS.BAD_REQUEST;
  throw error;
};

const buildExportQuery = ({ requesterId, role, requestedUserId, filters }) => {
  const query = { isDeleted: false };

  if (role === USER_ROLES.ADMIN) {
    if (requestedUserId) {
      query.userId = requestedUserId;
    }
  } else if (role === USER_ROLES.ANALYST) {
    query.userId = requesterId;
  } else {
    const error = new Error('You are not allowed to export transactions');
    error.code = ERROR_CODES.FORBIDDEN;
    error.status = HTTP_STATUS.FORBIDDEN;
    throw error;
  }

  const normalizedType = normalizeTransactionType(filters.type);
  if (normalizedType) {
    query.type = normalizedType;
  }

  if (filters.category) {
    query.category = filters.category;
  }

  if (filters.startDate || filters.endDate) {
    query.date = {};

    if (filters.startDate) {
      query.date.$gte = new Date(filters.startDate);
    }

    if (filters.endDate) {
      query.date.$lte = new Date(filters.endDate);
    }
  }

  if (filters.search) {
    query.$or = [
      { category: { $regex: filters.search, $options: 'i' } },
      { notes: { $regex: filters.search, $options: 'i' } },
    ];
  }

  return query;
};

/**
 * Export transactions as CSV
 */
const exportTransactions = async ({
  requesterId,
  role,
  requestedUserId = null,
  filters = {},
}) => {
  try {
    const query = buildExportQuery({
      requesterId,
      role,
      requestedUserId,
      filters,
    });

    const page = Number.parseInt(filters.page, 10);
    const limit = Number.parseInt(filters.limit, 10);

    let txQuery = Transaction.find(query)
      .select('_id amount type category date notes')
      .sort({ date: -1, createdAt: -1 })
      .lean();

    if (Number.isInteger(page) && page > 0 && Number.isInteger(limit) && limit > 0) {
      const safeLimit = Math.min(limit, 5000);
      const skip = (page - 1) * safeLimit;
      txQuery = txQuery.skip(skip).limit(safeLimit);
    }

    const transactions = await txQuery;

    const rows = transactions.map((tx) => ({
      id: toId(tx._id),
      amount: tx.amount,
      type: String(tx.type || '').toLowerCase(),
      category: tx.category,
      date: tx.date ? new Date(tx.date).toISOString() : '',
      notes: String(tx.notes || '')
        .replace(/,/g, ';')
        .replace(/[\r\n]+/g, ' '),
    }));

    return toCsv(['id', 'amount', 'type', 'category', 'date', 'notes'], rows);
  } catch (error) {
    if (!error.status) {
      logger.error(`Export transactions error: ${error.message}`);
    }
    throw error;
  }
};

module.exports = {
  createTransaction,
  getAllTransactions,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
  restoreTransaction,
  searchTransactions,
  exportTransactions,
};
