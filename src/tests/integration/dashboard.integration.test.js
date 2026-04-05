/**
 * Integration Tests for Dashboard APIs
 * Note: These tests require a test database setup
 */

const request = require('supertest');
const app = require('../../app');
const User = require('../../models/User');
const Transaction = require('../../models/Transaction');

describe('Dashboard API Integration Tests', () => {
  let adminToken;
  let analystToken;
  let viewerToken;
  let adminUser;

  beforeAll(async () => {
    // Clean up
    await User.deleteMany({});
    await Transaction.deleteMany({});

    // Create users with different roles
    adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'adminPassword123',
      role: 'Admin',
    });

    await User.create({
      name: 'Analyst User',
      email: 'analyst@example.com',
      password: 'analystPassword123',
      role: 'Analyst',
    });

    await User.create({
      name: 'Viewer User',
      email: 'viewer@example.com',
      password: 'viewerPassword123',
      role: 'Viewer',
    });

    // Get tokens
    const adminLoginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@example.com',
        password: 'adminPassword123',
      });
    adminToken = adminLoginResponse.body.data.accessToken;

    const analystLoginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'analyst@example.com',
        password: 'analystPassword123',
      });
    analystToken = analystLoginResponse.body.data.accessToken;

    const viewerLoginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'viewer@example.com',
        password: 'viewerPassword123',
      });
    viewerToken = viewerLoginResponse.body.data.accessToken;

    // Create sample transactions for dashboard
    const now = new Date();
    await Transaction.create([
      {
        userId: adminUser._id,
        amount: 5000,
        type: 'Income',
        category: 'Salary',
        date: new Date(now.getFullYear(), now.getMonth(), 1),
        notes: 'Monthly salary',
      },
      {
        userId: adminUser._id,
        amount: 1200,
        type: 'Expense',
        category: 'Food',
        date: new Date(now.getFullYear(), now.getMonth(), 5),
        notes: 'Monthly groceries and food',
      },
      {
        userId: adminUser._id,
        amount: 800,
        type: 'Expense',
        category: 'Transport',
        date: new Date(now.getFullYear(), now.getMonth(), 10),
        notes: 'Fuel and maintenance',
      },
      {
        userId: adminUser._id,
        amount: 300,
        type: 'Expense',
        category: 'Entertainment',
        date: new Date(now.getFullYear(), now.getMonth(), 15),
        notes: 'Movies and games',
      },
      {
        userId: adminUser._id,
        amount: 3000,
        type: 'Income',
        category: 'Freelance',
        date: new Date(now.getFullYear(), now.getMonth(), 20),
        notes: 'Project payment',
      },
    ]);
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Transaction.deleteMany({});
  });

  describe('GET /api/dashboard/summary', () => {
    it('should get financial summary for authenticated user', async () => {
      const response = await request(app)
        .get('/api/dashboard/summary')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('summary');
      expect(response.body.data.summary).toHaveProperty('totalIncome');
      expect(response.body.data.summary).toHaveProperty('totalExpense');
      expect(response.body.data.summary).toHaveProperty('netBalance');
      expect(response.body.data.summary).toHaveProperty('transactionCount');

      // Verify calculations
      expect(response.body.data.summary.totalIncome).toBe(8000); // 5000 + 3000
      expect(response.body.data.summary.totalExpense).toBe(2300); // 1200 + 800 + 300
      expect(response.body.data.summary.netBalance).toBe(5700); // 8000 - 2300
    });

    it('should fail without authentication', async () => {
      const response = await request(app)
        .get('/api/dashboard/summary')
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should filter summary by date range', async () => {
      const now = new Date();
      const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      const endDate = new Date(now.getFullYear(), now.getMonth(), 15);

      const response = await request(app)
        .get(
          `/api/dashboard/summary?startDate=${startDate.toISOString().split('T')[0]}&endDate=${endDate
            .toISOString()
            .split('T')[0]}`,
        )
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data.summary).toHaveProperty('totalIncome');
    });
  });

  describe('GET /api/dashboard/categories', () => {
    it('should get category breakdown', async () => {
      const response = await request(app)
        .get('/api/dashboard/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('categories');
      expect(Array.isArray(response.body.data.categories)).toBe(true);

      response.body.data.categories.forEach((category) => {
        expect(category).toHaveProperty('category');
        expect(category).toHaveProperty('amount');
        expect(category).toHaveProperty('transactionCount');
        expect(category).toHaveProperty('percentage');
      });
    });

    it('should include all expense categories', async () => {
      const response = await request(app)
        .get('/api/dashboard/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const categories = response.body.data.categories.map((c) => c.category);
      expect(categories).toContain('Food');
      expect(categories).toContain('Transport');
      expect(categories).toContain('Entertainment');
    });
  });

  describe('GET /api/dashboard/trends', () => {
    it('should get monthly trends', async () => {
      const response = await request(app)
        .get('/api/dashboard/trends')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('trends');
      expect(Array.isArray(response.body.data.trends)).toBe(true);

      response.body.data.trends.forEach((trend) => {
        expect(trend).toHaveProperty('year');
        expect(trend).toHaveProperty('month');
        expect(trend).toHaveProperty('income');
        expect(trend).toHaveProperty('expense');
      });
    });

    it('should support custom months parameter', async () => {
      const response = await request(app)
        .get('/api/dashboard/trends?months=6')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data.trends.length).toBeLessThanOrEqual(6);
    });
  });

  describe('GET /api/dashboard/recent', () => {
    it('should get recent transactions', async () => {
      const response = await request(app)
        .get('/api/dashboard/recent')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('transactions');
      expect(Array.isArray(response.body.data.transactions)).toBe(true);

      // Should be limited to recent transactions
      expect(response.body.data.transactions.length).toBeLessThanOrEqual(5);
    });

    it('should support custom limit parameter', async () => {
      const response = await request(app)
        .get('/api/dashboard/recent?limit=3')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data.transactions.length).toBeLessThanOrEqual(3);
    });

    it('should return transactions in descending order', async () => {
      const response = await request(app)
        .get('/api/dashboard/recent')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const dates = response.body.data.transactions.map((t) => new Date(t.date).getTime());
      for (let i = 0; i < dates.length - 1; i += 1) {
        expect(dates[i]).toBeGreaterThanOrEqual(dates[i + 1]);
      }
    });
  });

  describe('GET /api/dashboard/insights', () => {
    it('should allow analyst to view insights', async () => {
      const response = await request(app)
        .get('/api/dashboard/insights')
        .set('Authorization', `Bearer ${analystToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('insights');
      expect(response.body.data.insights).toHaveProperty('highestExpenseCategory');
      expect(response.body.data.insights).toHaveProperty('averageTransaction');
      expect(response.body.data.insights).toHaveProperty('savingsRate');
    });

    it('should allow admin to view insights', async () => {
      const response = await request(app)
        .get('/api/dashboard/insights')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('insights');
    });

    it('should deny viewer access to insights', async () => {
      const response = await request(app)
        .get('/api/dashboard/insights')
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'FORBIDDEN');
    });

    it('should return comprehensive insights data', async () => {
      const response = await request(app)
        .get('/api/dashboard/insights')
        .set('Authorization', `Bearer ${analystToken}`)
        .expect(200);

      const { insights } = response.body.data;
      expect(insights).toHaveProperty('highestExpenseCategory');
      expect(insights).toHaveProperty('averageTransaction');
      expect(insights).toHaveProperty('savingsRate');
      expect(insights).toHaveProperty('incomeToExpenseRatio');

      // Verify data types
      expect(typeof insights.averageTransaction).toBe('number');
      expect(typeof insights.savingsRate).toBe('number');
      expect(typeof insights.incomeToExpenseRatio).toBe('number');
    });
  });

  describe('Role-based access control', () => {
    it('viewer should access summary but not insights', async () => {
      const summaryResponse = await request(app)
        .get('/api/dashboard/summary')
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(200);

      expect(summaryResponse.body).toHaveProperty('success', true);

      const insightsResponse = await request(app)
        .get('/api/dashboard/insights')
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403);

      expect(insightsResponse.body).toHaveProperty('success', false);
    });

    it('analyst should access all dashboard endpoints', async () => {
      const endpoints = ['/api/dashboard/summary', '/api/dashboard/categories', '/api/dashboard/trends', '/api/dashboard/recent', '/api/dashboard/insights'];

      await Promise.all(endpoints.map(async (endpoint) => {
        const response = await request(app)
          .get(endpoint)
          .set('Authorization', `Bearer ${analystToken}`);

        expect(response.status).toBeLessThan(400);
      }));
    });
  });
});
