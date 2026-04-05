const { HTTP_STATUS } = require('../config/constants');
const transactionService = require('../services/transactionService');
const mongoose = require('mongoose');

/**
 * Transaction Controller
 * Handles transaction operations
 */

/**
 * Create transaction
 * POST /api/transactions
 */
const createTransaction = async (req, res, next) => {
  try {
    const transactionData = req.body;
    const userId = req.user.id;

    const transaction = await transactionService.createTransaction(userId, transactionData);

    return res.status(HTTP_STATUS.CREATED).json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all transactions with filtering
 * GET /api/transactions
 */
const getAllTransactions = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'Admin';

    const filters = {
      page: Number.parseInt(req.query.page, 10) || 1,
      limit: Number.parseInt(req.query.limit, 10) || 10,
      category: req.query.category,
      type: req.query.type,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      minAmount: req.query.minAmount,
      maxAmount: req.query.maxAmount,
    };

    const result = await transactionService.getAllTransactions(userId, filters, isAdmin);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get transaction by ID
 * GET /api/transactions/:id
 */
const getTransactionById = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'Admin';

    const transaction = await transactionService.getTransactionById(
      req.params.id,
      userId,
      isAdmin,
    );

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update transaction
 * PUT /api/transactions/:id
 */
const updateTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'Admin';
    const updateData = req.body;

    const transaction = await transactionService.updateTransaction(
      req.params.id,
      updateData,
      userId,
      isAdmin,
    );

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Soft delete transaction
 * DELETE /api/transactions/:id
 */
const deleteTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'Admin';

    const result = await transactionService.deleteTransaction(
      req.params.id,
      userId,
      req.user.id,
      isAdmin,
    );

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Restore soft-deleted transaction
 * POST /api/transactions/:id/restore
 */
const restoreTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'Admin';

    const result = await transactionService.restoreTransaction(
      req.params.id,
      userId,
      isAdmin,
    );

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Search transactions
 * GET /api/transactions/search
 */
const searchTransactions = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'Admin';

    const searchQuery = {
      q: req.query.q,
      minAmount: req.query.minAmount,
      maxAmount: req.query.maxAmount,
      category: req.query.category,
      page: Number.parseInt(req.query.page, 10) || 1,
      limit: Number.parseInt(req.query.limit, 10) || 10,
    };

    const result = await transactionService.searchTransactions(userId, searchQuery, isAdmin);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Export transactions as CSV
 * GET /api/transactions/export
 */
const exportTransactions = async (req, res, next) => {
  try {
    const { id: requesterId, role } = req.user;
    const isAdmin = role === 'Admin';
    const isAnalyst = role === 'Analyst';

    if (!isAdmin && !isAnalyst) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Only Admin and Analyst can export transactions',
        },
      });
    }

    const requestedUserId = req.query.userId;

    if (requestedUserId && !isAdmin) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Only Admin can export transactions for another user',
        },
      });
    }

    if (requestedUserId && !mongoose.Types.ObjectId.isValid(requestedUserId)) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid userId format',
        },
      });
    }

    const csvContent = await transactionService.exportTransactions({
      requesterId,
      role,
      requestedUserId,
      filters: {
        type: req.query.type,
        category: req.query.category,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
        search: req.query.search,
        page: req.query.page,
        limit: req.query.limit,
      },
    });

    const timestamp = new Date().toISOString().split('T')[0];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="transactions-${timestamp}.csv"`);
    res.setHeader('Cache-Control', 'no-store');

    return res.status(HTTP_STATUS.OK).send(csvContent);
  } catch (error) {
    next(error);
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
