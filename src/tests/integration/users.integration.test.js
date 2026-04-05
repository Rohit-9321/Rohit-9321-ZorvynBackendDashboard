/**
 * Integration Tests for User APIs
 * Note: These tests require a test database setup
 */

const request = require('supertest');
const app = require('../../app');
const User = require('../../models/User');

describe('User API Integration Tests', () => {
  let adminToken;
  let regularUserToken;
  let adminUser;
  let regularUser;
  let createdUserId;

  const uniqueEmail = (prefix) => `${prefix}.${Date.now()}.${Math.floor(Math.random() * 100000)}@example.com`;

  beforeAll(async () => {
    // Clean up
    await User.deleteMany({});

    // Create admin user
    adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'adminPassword123',
      role: 'Admin',
      status: 'active',
    });

    // Create regular user
    regularUser = await User.create({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'userPassword123',
      role: 'Viewer',
      status: 'active',
    });

    // Get tokens
    const adminLoginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@example.com',
        password: 'adminPassword123',
      });
    adminToken = adminLoginResponse.body.data.accessToken;

    const userLoginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'user@example.com',
        password: 'userPassword123',
      });
    regularUserToken = userLoginResponse.body.data.accessToken;
  });

  afterAll(async () => {
    await User.deleteMany({});
  });

  describe('GET /api/users', () => {
    it('should get all users as admin', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('items');
      expect(response.body.data).toHaveProperty('pagination');
      expect(Array.isArray(response.body.data.items)).toBe(true);
      expect(response.body.data.items.length).toBeGreaterThanOrEqual(2);
    });

    it('should support pagination', async () => {
      const response = await request(app)
        .get('/api/users?page=1&limit=10')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data.pagination).toHaveProperty('page', 1);
      expect(response.body.data.pagination).toHaveProperty('limit', 10);
      expect(response.body.data.pagination).toHaveProperty('total');
      expect(response.body.data.pagination).toHaveProperty('totalPages');
    });

    it('should exclude password field from response', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      response.body.data.items.forEach((user) => {
        expect(user).not.toHaveProperty('password');
      });
    });

    it('should deny access to non-admin users', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'FORBIDDEN');
    });

    it('should fail without authentication', async () => {
      const response = await request(app)
        .get('/api/users')
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
    });
  });

  describe('GET /api/users/:id', () => {
    it('should get user by id as admin', async () => {
      const response = await request(app)
        .get(`/api/users/${adminUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('email', adminUser.email);
      expect(response.body.data).toHaveProperty('name', adminUser.name);
      expect(response.body.data).not.toHaveProperty('password');
    });

    it('should allow user to view own profile', async () => {
      const response = await request(app)
        .get(`/api/users/${regularUser._id}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('email', regularUser.email);
    });

    it('should deny user viewing other profile', async () => {
      const response = await request(app)
        .get(`/api/users/${adminUser._id}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'FORBIDDEN');
    });

    it('should return 404 for non-existent user', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const response = await request(app)
        .get(`/api/users/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'NOT_FOUND');
    });
  });

  describe('PUT /api/users/:id', () => {
    beforeEach(async () => {
      // Create a fresh user for update tests
      const newUser = await User.create({
        name: 'Test User',
        email: uniqueEmail('testuser'),
        password: 'testPassword123',
        role: 'Viewer',
        status: 'active',
      });
      createdUserId = newUser._id;
    });

    it('should update user as admin', async () => {
      const updateData = {
        name: 'Updated Name',
        email: 'updated@example.com',
        role: 'Analyst',
      };

      const response = await request(app)
        .put(`/api/users/${createdUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('name', 'Updated Name');
      expect(response.body.data).toHaveProperty('email', 'updated@example.com');
      expect(response.body.data).toHaveProperty('role', 'Analyst');
    });

    it('should fail to update with duplicate email', async () => {
      const response = await request(app)
        .put(`/api/users/${createdUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'admin@example.com', // Already exists
        })
        .expect(409);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'DUPLICATE_EMAIL');
    });

    it('should fail update for non-admin', async () => {
      const response = await request(app)
        .put(`/api/users/${createdUserId}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          name: 'New Name',
        })
        .expect(403);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should validate email format', async () => {
      const response = await request(app)
        .put(`/api/users/${createdUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'invalid-email',
        })
        .expect(422);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
    });
  });

  describe('PATCH /api/users/:id/status', () => {
    beforeEach(async () => {
      // Create a fresh user for status tests
      const newUser = await User.create({
        name: 'Status Test User',
        email: uniqueEmail('statustest'),
        password: 'testPassword123',
        role: 'Viewer',
        status: 'active',
      });
      createdUserId = newUser._id;
    });

    it('should update user status to inactive', async () => {
      const response = await request(app)
        .patch(`/api/users/${createdUserId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'inactive' })
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('status', 'inactive');
    });

    it('should update user status to active', async () => {
      // First deactivate
      await request(app)
        .patch(`/api/users/${createdUserId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'inactive' });

      // Then reactivate
      const response = await request(app)
        .patch(`/api/users/${createdUserId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'active' })
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('status', 'active');
    });

    it('should fail with invalid status', async () => {
      const response = await request(app)
        .patch(`/api/users/${createdUserId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'invalid' })
        .expect(422);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should deny status update for non-admin', async () => {
      const response = await request(app)
        .patch(`/api/users/${createdUserId}/status`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({ status: 'inactive' })
        .expect(403);

      expect(response.body).toHaveProperty('success', false);
    });
  });

  describe('DELETE /api/users/:id', () => {
    beforeEach(async () => {
      // Create a fresh user for delete tests
      const newUser = await User.create({
        name: 'Delete Test User',
        email: uniqueEmail('deletetest'),
        password: 'testPassword123',
        role: 'Viewer',
        status: 'active',
      });
      createdUserId = newUser._id;
    });

    it('should deactivate user (soft delete)', async () => {
      const response = await request(app)
        .delete(`/api/users/${createdUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('status', 'inactive');
    });

    it('should still exist in database after deletion', async () => {
      await request(app)
        .delete(`/api/users/${createdUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const response = await request(app)
        .get(`/api/users/${createdUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('status', 'inactive');
    });

    it('should deny delete for non-admin', async () => {
      const newUser = await User.create({
        name: 'Delete Deny Test',
        email: 'deletedenied@example.com',
        password: 'testPassword123',
        role: 'Viewer',
        status: 'active',
      });

      const response = await request(app)
        .delete(`/api/users/${newUser._id}`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should return 404 for non-existent user', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const response = await request(app)
        .delete(`/api/users/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'NOT_FOUND');
    });
  });

  describe('User role and access control', () => {
    it('should create users with different roles', async () => {
      const roles = ['Viewer', 'Analyst', 'Admin'];

      await Promise.all(roles.map(async (role) => {
        await User.create({
          name: `${role} User`,
          email: uniqueEmail(role.toLowerCase()),
          password: 'password123',
          role,
          status: 'active',
        });
      }));
    });

    it('should enforce role hierarchy for permissions', async () => {
      const viewerResponse = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);

      const adminResponse = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(viewerResponse.body).toHaveProperty('success', false);
      expect(adminResponse.body).toHaveProperty('success', true);
    });
  });
});
