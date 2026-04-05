/**
 * Integration Tests for Transaction APIs
 * Note: These tests require a test database setup
 */

const request = require('supertest');
const app = require('../../app');
const User = require('../../models/User');
const Transaction = require('../../models/Transaction');

describe('Transaction API Integration Tests', () => {
  let adminToken;
  let adminUser;
  let regularUser;
  let createdTransactionId;

  beforeAll(async () => {
    // Clean up
    await User.deleteMany({});
    await Transaction.deleteMany({});

    // Create admin user
    adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'adminPassword123',
      role: 'Admin',
    });

    // Create regular user
    regularUser = await User.create({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'userPassword123',
      role: 'Viewer',
    });

    // Get admin token
    const adminLoginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@example.com',
        password: 'adminPassword123',
      });
    adminToken = adminLoginResponse.body.data.accessToken;

    // Get user token
    // Login regular user (token not used in tests)
    // const userLoginResponse = await request(app)
    //   .post('/api/auth/login')
    //   .send({
    //     email: 'user@example.com',
    //     password: 'userPassword123',
    //   });
    // userToken = userLoginResponse.body.data.accessToken;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Transaction.deleteMany({});
  });

  describe('POST /api/transactions', () => {
    it('should create transaction as admin', async () => {
      const transactionData = {
        amount: 1500.00,
        type: 'Expense',
        category: 'Food',
        date: new Date('2024-01-15'),
        notes: 'Groceries and dinner',
      };

      const response = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(transactionData)
        .expect(201);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data).toHaveProperty('amount', 1500.00);
      expect(response.body.data).toHaveProperty('category', 'Food');

      createdTransactionId = response.body.data.id;
    });

    it('should fail to create transaction without authentication', async () => {
      const response = await request(app)
        .post('/api/transactions')
        .send({
          amount: 500,
          type: 'Income',
          category: 'Salary',
          date: new Date(),
          notes: 'Monthly salary',
        })
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should fail to create transaction with invalid data', async () => {
      const response = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          amount: -100, // Invalid negative amount
          type: 'Income',
          category: 'Salary',
          date: new Date(),
        })
        .expect(422);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
    });
  });

  describe('GET /api/transactions', () => {
    beforeAll(async () => {
      // Create sample transactions
      await Transaction.create([
        {
          userId: adminUser._id,
          amount: 2000,
          type: 'Income',
          category: 'Salary',
          date: new Date('2024-01-01'),
          notes: 'Monthly salary',
        },
        {
          userId: adminUser._id,
          amount: 500,
          type: 'Expense',
          category: 'Food',
          date: new Date('2024-01-05'),
          notes: 'Groceries',
        },
        {
          userId: regularUser._id,
          amount: 300,
          type: 'Expense',
          category: 'Transport',
          date: new Date('2024-01-10'),
          notes: 'Taxi fare',
        },
      ]);
    });

    it('should get all transactions with pagination', async () => {
      const response = await request(app)
        .get('/api/transactions?page=1&limit=10')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('items');
      expect(response.body.data).toHaveProperty('pagination');
      expect(response.body.data.pagination).toHaveProperty('page', 1);
      expect(response.body.data.pagination).toHaveProperty('limit', 10);
      expect(Array.isArray(response.body.data.items)).toBe(true);
    });

    it('should filter transactions by category', async () => {
      const response = await request(app)
        .get('/api/transactions?category=Food')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      response.body.data.items.forEach((transaction) => {
        expect(transaction.category).toBe('Food');
      });
    });

    it('should filter transactions by type', async () => {
      const response = await request(app)
        .get('/api/transactions?type=Income')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      response.body.data.items.forEach((transaction) => {
        expect(transaction.type).toBe('Income');
      });
    });

    it('should filter transactions by amount range', async () => {
      const response = await request(app)
        .get('/api/transactions?minAmount=400&maxAmount=600')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      response.body.data.items.forEach((transaction) => {
        expect(transaction.amount).toBeGreaterThanOrEqual(400);
        expect(transaction.amount).toBeLessThanOrEqual(600);
      });
    });

    it('should filter transactions by date range', async () => {
      const response = await request(app)
        .get('/api/transactions?startDate=2024-01-05&endDate=2024-01-15')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      response.body.data.items.forEach((transaction) => {
        const tDate = new Date(transaction.date);
        expect(tDate.getTime()).toBeGreaterThanOrEqual(new Date('2024-01-05').getTime());
        expect(tDate.getTime()).toBeLessThanOrEqual(new Date('2024-01-15').getTime());
      });
    });
  });

  describe('GET /api/transactions/search', () => {
    it('should search transactions by category name', async () => {
      const response = await request(app)
        .get('/api/transactions/search?q=salary')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data.items.length).toBeGreaterThan(0);
    });

    it('should search with amount range', async () => {
      const response = await request(app)
        .get('/api/transactions/search?minAmount=100&maxAmount=1000')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      response.body.data.items.forEach((transaction) => {
        expect(transaction.amount).toBeGreaterThanOrEqual(100);
        expect(transaction.amount).toBeLessThanOrEqual(1000);
      });
    });
  });

  describe('GET /api/transactions/:id', () => {
    it('should get transaction by id', async () => {
      const response = await request(app)
        .get(`/api/transactions/${createdTransactionId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('id', createdTransactionId.toString());
    });

    it('should return 404 for non-existent transaction', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const response = await request(app)
        .get(`/api/transactions/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'NOT_FOUND');
    });
  });

  describe('PUT /api/transactions/:id', () => {
    it('should update transaction as admin', async () => {
      const updateData = {
        amount: 2000.00,
        notes: 'Updated notes',
      };

      const response = await request(app)
        .put(`/api/transactions/${createdTransactionId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('amount', 2000.00);
      expect(response.body.data).toHaveProperty('notes', 'Updated notes');
    });
  });

  describe('DELETE /api/transactions/:id (Soft Delete)', () => {
    it('should soft delete transaction', async () => {
      const response = await request(app)
        .delete(`/api/transactions/${createdTransactionId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('message', 'Transaction deleted successfully');
    });

    it('should not return soft deleted transaction in list', async () => {
      const response = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const ids = response.body.data.items.map((t) => t.id.toString());
      expect(ids).not.toContain(createdTransactionId.toString());
    });
  });

  describe('POST /api/transactions/:id/restore', () => {
    it('should restore soft deleted transaction', async () => {
      const response = await request(app)
        .post(`/api/transactions/${createdTransactionId}/restore`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('message', 'Transaction restored successfully');
    });

    it('should show restored transaction in list', async () => {
      const response = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const ids = response.body.data.items.map((t) => t.id.toString());
      expect(ids).toContain(createdTransactionId.toString());
    });
  });
});
