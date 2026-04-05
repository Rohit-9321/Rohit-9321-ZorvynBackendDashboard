const { HTTP_STATUS } = require('../config/constants');
const dashboardService = require('../services/dashboardService');

/**
 * Dashboard Controller
 * Handles analytics and summary endpoints
 */

/**
 * Get financial summary
 * GET /api/dashboard/summary
 */
const getSummary = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'Admin';

    const summary = await dashboardService.getSummary(
      userId,
      req.query.startDate,
      req.query.endDate,
      isAdmin,
    );

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: {
        summary,
        period: {
          startDate: req.query.startDate || 'Current Month Start',
          endDate: req.query.endDate || 'Current Month End',
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get category breakdown
 * GET /api/dashboard/categories
 */
const getCategoryBreakdown = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'Admin';

    const categories = await dashboardService.getCategoryBreakdown(
      userId,
      req.query.startDate,
      req.query.endDate,
      isAdmin,
    );

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: {
        categories,
        period: {
          startDate: req.query.startDate || 'Current Month Start',
          endDate: req.query.endDate || 'Current Month End',
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get monthly trends
 * GET /api/dashboard/trends
 */
const getMonthlyTrends = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'Admin';
    const months = Number.parseInt(req.query.months, 10) || 12;

    const result = await dashboardService.getMonthlyTrends(userId, months, isAdmin);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get recent transactions
 * GET /api/dashboard/recent
 */
const getRecentTransactions = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'Admin';
    const limit = Number.parseInt(req.query.limit, 10) || 5;

    const transactions = await dashboardService.getRecentTransactions(userId, limit, isAdmin);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: {
        transactions,
        count: transactions.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get advanced insights (Analyst+ only)
 * GET /api/dashboard/insights
 */
const getInsights = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'Admin';
    const isAnalyst = req.user.role === 'Analyst' || isAdmin;

    // Only Analyst and Admin can access insights
    if (!isAnalyst) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Only Analyst and Admin users can access insights',
        },
      });
    }

    const insights = await dashboardService.getInsights(
      userId,
      req.query.startDate,
      req.query.endDate,
      isAdmin,
    );

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: {
        insights,
        period: {
          startDate: req.query.startDate || 'Current Month Start',
          endDate: req.query.endDate || 'Current Month End',
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getRecentTransactions,
  getInsights,
};
