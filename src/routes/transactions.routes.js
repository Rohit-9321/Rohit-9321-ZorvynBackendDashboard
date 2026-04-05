const express = require('express');
const { authMiddleware } = require('../middleware/auth.middleware');
const { authorizeRole } = require('../middleware/authorization.middleware');
const { validateRequest } = require('../middleware/validation.middleware');
const { transactionSchemas } = require('../services/validationService');
const {
  createTransaction,
  getAllTransactions,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
  restoreTransaction,
  searchTransactions,
  exportTransactions,
} = require('../controllers/transactionController');

const router = express.Router();


router.use(authMiddleware);
router.post('/', authorizeRole('Admin'), validateRequest(transactionSchemas.create), createTransaction);
router.get('/', validateRequest(transactionSchemas.query, { queryParams: true }), getAllTransactions);
router.get('/export', authorizeRole('Admin', 'Analyst'), exportTransactions);
router.get('/search', validateRequest(transactionSchemas.search, { queryParams: true }), searchTransactions);
router.get('/:id', getTransactionById);
router.put('/:id', authorizeRole('Admin'), validateRequest(transactionSchemas.update), updateTransaction);
router.delete('/:id', authorizeRole('Admin'), deleteTransaction);
router.post('/:id/restore', restoreTransaction);

module.exports = router;
