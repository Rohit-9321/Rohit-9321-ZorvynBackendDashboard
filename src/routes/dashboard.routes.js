const express = require('express');
const { authMiddleware } = require('../middleware/auth.middleware');
const { authorizeRole } = require('../middleware/authorization.middleware');
const {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getRecentTransactions,
  getInsights,
} = require('../controllers/dashboardController');

const router = express.Router();

router.use(authMiddleware);
router.get('/summary', getSummary);
router.get('/categories', getCategoryBreakdown);
router.get('/trends', getMonthlyTrends);
router.get('/recent', getRecentTransactions);
router.get('/insights', authorizeRole('Analyst', 'Admin'), getInsights);

module.exports = router;
