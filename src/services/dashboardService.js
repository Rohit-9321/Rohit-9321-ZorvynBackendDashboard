const Transaction = require('../models/Transaction');
const logger = require('../utils/logger');

/**
 * Dashboard Service
 * Handles analytics and summary calculations
 */

/**
 * Get financial summary (income, expenses, balance)
 */
const getSummary = async (userId, startDate = null, endDate = null, isAdmin = false) => {
  try {
    const query = { isDeleted: false };

    // If not admin, filter by user
    if (!isAdmin) {
      query.userId = userId;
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

    // Get summary using aggregation
    const summary = await Transaction.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalIncome: {
            $sum: { $cond: [{ $eq: ['$type', 'Income'] }, '$amount', 0] },
          },
          totalExpense: {
            $sum: { $cond: [{ $eq: ['$type', 'Expense'] }, '$amount', 0] },
          },
          transactionCount: { $sum: 1 },
          incomeCount: {
            $sum: { $cond: [{ $eq: ['$type', 'Income'] }, 1, 0] },
          },
          expenseCount: {
            $sum: { $cond: [{ $eq: ['$type', 'Expense'] }, 1, 0] },
          },
        },
      },
    ]);

    const result = summary.length > 0 ? summary[0] : {
      totalIncome: 0,
      totalExpense: 0,
      transactionCount: 0,
      incomeCount: 0,
      expenseCount: 0,
    };

    return {
      totalIncome: result.totalIncome,
      totalExpense: result.totalExpense,
      netBalance: result.totalIncome - result.totalExpense,
      transactionCount: result.transactionCount,
      incomeCount: result.incomeCount,
      expenseCount: result.expenseCount,
    };
  } catch (error) {
    logger.error(`Get summary error: ${error.message}`);
    throw error;
  }
};

/**
 * Get category-wise breakdown
 */
const getCategoryBreakdown = async (userId, startDate = null, endDate = null, isAdmin = false) => {
  try {
    const query = { isDeleted: false };

    if (!isAdmin) {
      query.userId = userId;
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        query.date.$lte = new Date(endDate);
      }
    }

    // Get category totals
    const categories = await Transaction.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$category',
          amount: { $sum: '$amount' },
          type: { $first: '$type' },
          count: { $sum: 1 },
        },
      },
      { $sort: { amount: -1 } },
    ]);

    // Calculate total to get percentages
    const totalAmount = categories.reduce((sum, cat) => sum + cat.amount, 0);

    const breakdown = categories.map((cat) => ({
      category: cat._id,
      type: cat.type,
      amount: cat.amount,
      percentage: totalAmount > 0 ? Math.round((cat.amount / totalAmount) * 100) : 0,
      transactionCount: cat.count,
    }));

    return breakdown;
  } catch (error) {
    logger.error(`Get category breakdown error: ${error.message}`);
    throw error;
  }
};

/**
 * Get monthly trends
 */
const getMonthlyTrends = async (userId, months = 12, isAdmin = false) => {
  try {
    const query = { isDeleted: false };

    if (!isAdmin) {
      query.userId = userId;
    }

    // Calculate date range (last N months)
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - (months - 1));
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    query.date = {
      $gte: startDate,
      $lte: endDate,
    };

    // Get monthly data
    const trends = await Transaction.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
          },
          totalIncome: {
            $sum: { $cond: [{ $eq: ['$type', 'Income'] }, '$amount', 0] },
          },
          totalExpense: {
            $sum: { $cond: [{ $eq: ['$type', 'Expense'] }, '$amount', 0] },
          },
          transactionCount: { $sum: 1 },
        },
      },
      {
        $sort: {
          '_id.year': 1,
          '_id.month': 1,
        },
      },
    ]);

    // Format results
    const result = trends.map((trend) => ({
      year: trend._id.year,
      month: trend._id.month,
      income: trend.totalIncome,
      expense: trend.totalExpense,
      netBalance: trend.totalIncome - trend.totalExpense,
      transactionCount: trend.transactionCount,
    }));

    // Calculate summary statistics
    const avgMonthlyIncome = result.length > 0
      ? result.reduce((sum, t) => sum + t.income, 0) / result.length
      : 0;

    const avgMonthlyExpense = result.length > 0
      ? result.reduce((sum, t) => sum + t.expense, 0) / result.length
      : 0;

    return {
      trends: result,
      summary: {
        avgMonthlyIncome,
        avgMonthlyExpense,
        totalMonths: result.length,
      },
    };
  } catch (error) {
    logger.error(`Get monthly trends error: ${error.message}`);
    throw error;
  }
};

/**
 * Get recent transactions
 */
const getRecentTransactions = async (userId, limit = 5, isAdmin = false) => {
  try {
    const query = { isDeleted: false };

    if (!isAdmin) {
      query.userId = userId;
    }

    const recent = await Transaction.find(query)
      .populate('userId', 'name email')
      .sort({ date: -1, createdAt: -1 })
      .limit(Math.min(limit, 100));

    return recent.map((t) => ({
      id: t._id,
      userId: t.userId,
      amount: t.amount,
      type: t.type,
      category: t.category,
      date: t.date,
      notes: t.notes,
    }));
  } catch (error) {
    logger.error(`Get recent transactions error: ${error.message}`);
    throw error;
  }
};

/**
 * Get advanced insights (Analyst+ only)
 */
const getInsights = async (userId, startDate = null, endDate = null, isAdmin = false) => {
  try {
    const query = { isDeleted: false };

    if (!isAdmin) {
      query.userId = userId;
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        query.date.$lte = new Date(endDate);
      }
    }

    // Get summary first
    const summary = await Transaction.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalIncome: {
            $sum: { $cond: [{ $eq: ['$type', 'Income'] }, '$amount', 0] },
          },
          totalExpense: {
            $sum: { $cond: [{ $eq: ['$type', 'Expense'] }, '$amount', 0] },
          },
          avgTransaction: { $avg: '$amount' },
          txCount: { $sum: 1 },
        },
      },
    ]);

    const summaryData = summary.length > 0 ? summary[0] : {
      totalIncome: 0,
      totalExpense: 0,
      avgTransaction: 0,
      txCount: 0,
    };

    // Get highest expense category
    const topCategories = await Transaction.aggregate([
      { $match: { ...query, type: 'Expense' } },
      {
        $group: {
          _id: '$category',
          amount: { $sum: '$amount' },
        },
      },
      { $sort: { amount: -1 } },
      { $limit: 3 },
    ]);

    // Get largest transaction
    const largestTx = await Transaction.findOne(query)
      .sort({ amount: -1 })
      .lean();

    const { totalExpense } = summaryData;
    const savingsRate = summaryData.totalIncome > 0
      ? Math.round(
        ((summaryData.totalIncome - totalExpense) / summaryData.totalIncome) * 100,
      )
      : 0;

    return {
      highestExpenseCategory: topCategories.length > 0 ? {
        category: topCategories[0]._id,
        amount: topCategories[0].amount,
        percentage: totalExpense > 0
          ? Math.round((topCategories[0].amount / totalExpense) * 100)
          : 0,
      } : null,
      averageTransaction: Math.round(summaryData.avgTransaction * 100) / 100,
      largestTransaction: largestTx ? {
        id: largestTx._id,
        amount: largestTx.amount,
        category: largestTx.category,
        date: largestTx.date,
      } : null,
      topCategories: topCategories.map((cat) => ({
        category: cat._id,
        amount: cat.amount,
      })),
      incomeToExpenseRatio: (() => {
        if (summaryData.totalExpense > 0) {
          return Math.round((summaryData.totalIncome / summaryData.totalExpense) * 100) / 100;
        }
        return summaryData.totalIncome > 0 ? Infinity : 0;
      })(),
      savingsRate,
      totalTransactions: summaryData.txCount,
    };
  } catch (error) {
    logger.error(`Get insights error: ${error.message}`);
    throw error;
  }
};

module.exports = {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getRecentTransactions,
  getInsights,
};
