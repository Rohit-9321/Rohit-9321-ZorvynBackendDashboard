const transactionService = require('../../services/transactionService');
const Transaction = require('../../models/Transaction');
const { TRANSACTION_TYPES } = require('../../config/constants');

// Mock the Transaction model
jest.mock('../../models/Transaction');

describe('Transaction Service', () => {
  const userId = '507f1f77bcf86cd799439011';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createTransaction', () => {
    it('should create a transaction successfully', async () => {
      const transactionData = {
        amount: 150.50,
        type: TRANSACTION_TYPES.EXPENSE,
        category: 'Food',
        date: new Date('2026-04-03'),
        notes: 'Lunch',
      };

      const mockTransaction = {
        _id: '607f1f77bcf86cd799439012',
        userId,
        ...transactionData,
        createdAt: new Date(),
        save: jest.fn().mockResolvedValue(true),
      };

      Transaction.mockImplementation(() => mockTransaction);

      const result = await transactionService.createTransaction(userId, transactionData);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('amount', transactionData.amount);
      expect(result).toHaveProperty('type', transactionData.type);
      expect(result).toHaveProperty('category', transactionData.category);
    });
  });

  describe('getAllTransactions', () => {
    it('should get all transactions for a user with pagination', async () => {
      const mockTransactions = [
        {
          _id: '607f1f77bcf86cd799439012',
          userId,
          amount: 150.50,
          type: TRANSACTION_TYPES.EXPENSE,
          category: 'Food',
          date: new Date(),
          notes: 'Lunch',
          createdAt: new Date(),
          populate: jest.fn().mockReturnThis(),
          sort: jest.fn().mockReturnThis(),
          skip: jest.fn().mockReturnThis(),
          limit: jest.fn().mockResolvedValue([
            {
              _id: '607f1f77bcf86cd799439012',
              userId: { name: 'John', email: 'john@example.com' },
              amount: 150.50,
              type: TRANSACTION_TYPES.EXPENSE,
              category: 'Food',
              date: new Date(),
              notes: 'Lunch',
            },
          ]),
        },
      ];

      Transaction.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockTransactions),
      });

      Transaction.countDocuments.mockResolvedValue(1);

      const result = await transactionService.getAllTransactions(userId, { page: 1, limit: 10 });

      expect(result).toHaveProperty('items');
      expect(result).toHaveProperty('pagination');
      expect(result.pagination).toHaveProperty('page', 1);
      expect(result.pagination).toHaveProperty('limit', 10);
      expect(result.pagination).toHaveProperty('total', 1);
    });

    it('should filter transactions by category', async () => {
      const filters = { page: 1, limit: 10, category: 'Food' };

      Transaction.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([]),
      });

      Transaction.countDocuments.mockResolvedValue(0);

      await transactionService.getAllTransactions(userId, filters);

      expect(Transaction.find).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'Food' }),
      );
    });

    it('should filter transactions by type', async () => {
      const filters = { page: 1, limit: 10, type: TRANSACTION_TYPES.INCOME };

      Transaction.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([]),
      });

      Transaction.countDocuments.mockResolvedValue(0);

      await transactionService.getAllTransactions(userId, filters);

      expect(Transaction.find).toHaveBeenCalledWith(
        expect.objectContaining({ type: TRANSACTION_TYPES.INCOME }),
      );
    });
  });

  describe('getTransactionById', () => {
    it('should get transaction by ID', async () => {
      const transactionId = '607f1f77bcf86cd799439012';
      const mockTransaction = {
        _id: transactionId,
        userId,
        amount: 150.50,
        type: TRANSACTION_TYPES.EXPENSE,
        category: 'Food',
        date: new Date(),
        notes: 'Lunch',
        createdAt: new Date(),
        updatedAt: new Date(),
        populate: jest.fn().mockReturnThis(),
      };

      Transaction.findOne.mockResolvedValue(mockTransaction);

      const result = await transactionService.getTransactionById(transactionId, userId);

      expect(result).toHaveProperty('id', transactionId);
      expect(result).toHaveProperty('amount', 150.50);
    });

    it('should throw error if transaction not found', async () => {
      Transaction.findOne.mockResolvedValue(null);

      await expect(
        transactionService.getTransactionById('invalidId', userId),
      ).rejects.toThrow('Transaction not found');
    });
  });

  describe('deleteTransaction (soft delete)', () => {
    it('should soft delete a transaction', async () => {
      const transactionId = '607f1f77bcf86cd799439012';
      const mockTransaction = {
        _id: transactionId,
        userId,
        amount: 150.50,
        isDeleted: false,
        softDelete: jest.fn().mockResolvedValue(true),
      };

      Transaction.findOne.mockResolvedValue(mockTransaction);

      const result = await transactionService.deleteTransaction(transactionId, userId);

      expect(result).toHaveProperty('message', 'Transaction deleted successfully');
      expect(mockTransaction.softDelete).toHaveBeenCalled();
    });

    it('should throw error if transaction not found for deletion', async () => {
      Transaction.findOne.mockResolvedValue(null);

      await expect(
        transactionService.deleteTransaction('invalidId', userId),
      ).rejects.toThrow('Transaction not found');
    });
  });

  describe('restoreTransaction', () => {
    it('should restore a soft-deleted transaction', async () => {
      const transactionId = '607f1f77bcf86cd799439012';
      const mockTransaction = {
        _id: transactionId,
        userId,
        isDeleted: true,
        restore: jest.fn().mockResolvedValue(true),
      };

      Transaction.findOne.mockResolvedValue(mockTransaction);

      const result = await transactionService.restoreTransaction(transactionId, userId);

      expect(result).toHaveProperty('isDeleted', false);
      expect(mockTransaction.restore).toHaveBeenCalled();
    });

    it('should throw error if transaction not found for restore', async () => {
      Transaction.findOne.mockResolvedValue(null);

      await expect(
        transactionService.restoreTransaction('invalidId', userId),
      ).rejects.toThrow('Transaction not found or not deleted');
    });
  });

  describe('searchTransactions', () => {
    it('should search transactions by query', async () => {
      const searchQuery = { q: 'food', page: 1, limit: 10 };

      Transaction.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([]),
      });

      Transaction.countDocuments.mockResolvedValue(0);

      const result = await transactionService.searchTransactions(userId, searchQuery);

      expect(result).toHaveProperty('items');
      expect(result).toHaveProperty('pagination');
    });

    it('should filter search results by amount range', async () => {
      const searchQuery = {
        minAmount: 50, maxAmount: 200, page: 1, limit: 10,
      };

      Transaction.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([]),
      });

      Transaction.countDocuments.mockResolvedValue(0);

      await transactionService.searchTransactions(userId, searchQuery);

      expect(Transaction.find).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: expect.objectContaining({
            $gte: 50,
            $lte: 200,
          }),
        }),
      );
    });
  });
});
