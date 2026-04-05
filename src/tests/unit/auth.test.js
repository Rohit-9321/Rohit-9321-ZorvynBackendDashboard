const authService = require('../../services/authService');
const User = require('../../models/User');
const { USER_STATUS } = require('../../config/constants');

// Mock the User model
jest.mock('../../models/User');

describe('Auth Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        role: 'Viewer',
      };

      // Mock User.findOne to return null (user doesn't exist)
      User.findOne.mockResolvedValue(null);

      // Mock User constructor and save
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        name: userData.name,
        email: userData.email,
        password: userData.password,
        role: userData.role,
        status: USER_STATUS.ACTIVE,
        createdAt: new Date(),
        save: jest.fn().mockResolvedValue(true),
      };

      User.mockImplementation(() => mockUser);

      const result = await authService.register(userData);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name', userData.name);
      expect(result).toHaveProperty('email', userData.email);
      expect(result).not.toHaveProperty('password');
    });

    it('should throw error if email already exists', async () => {
      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
      };

      // Mock User.findOne to return existing user
      User.findOne.mockResolvedValue({ email: userData.email });

      await expect(authService.register(userData)).rejects.toThrow('Email already registered');
    });
  });

  describe('login', () => {
    it('should login user and return tokens', async () => {
      const email = 'john@example.com';
      const password = 'password123';

      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        name: 'John Doe',
        email,
        password: 'hashedPassword',
        role: 'Viewer',
        status: USER_STATUS.ACTIVE,
        lastLogin: null,
        comparePassword: jest.fn().mockResolvedValue(true),
        save: jest.fn().mockResolvedValue(true),
      };

      User.findOne.mockResolvedValue(mockUser);

      const result = await authService.login(email, password);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('expiresIn', 86400);
      expect(result.user).toHaveProperty('email', email);
      expect(result.user).not.toHaveProperty('password');
    });

    it('should throw error if user not found', async () => {
      User.findOne.mockResolvedValue(null);

      await expect(authService.login('nonexistent@example.com', 'password')).rejects.toThrow(
        'Invalid email or password',
      );
    });

    it('should throw error if user is inactive', async () => {
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        email: 'john@example.com',
        status: USER_STATUS.INACTIVE,
        comparePassword: jest.fn().mockResolvedValue(true),
      };

      User.findOne.mockResolvedValue(mockUser);

      await expect(authService.login('john@example.com', 'password')).rejects.toThrow(
        'User account is inactive',
      );
    });

    it('should throw error if password is invalid', async () => {
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        email: 'john@example.com',
        status: USER_STATUS.ACTIVE,
        comparePassword: jest.fn().mockResolvedValue(false),
      };

      User.findOne.mockResolvedValue(mockUser);

      await expect(authService.login('john@example.com', 'wrongpassword')).rejects.toThrow(
        'Invalid email or password',
      );
    });
  });

  describe('refreshAccessToken', () => {
    it('should generate new access token', async () => {
      const userId = '507f1f77bcf86cd799439011';
      const mockUser = {
        _id: userId,
        name: 'John Doe',
        email: 'john@example.com',
        role: 'Viewer',
        status: USER_STATUS.ACTIVE,
      };

      User.findById.mockResolvedValue(mockUser);

      const result = await authService.refreshAccessToken(userId, 'john@example.com');

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('expiresIn', 86400);
    });

    it('should throw error if user not found', async () => {
      User.findById.mockResolvedValue(null);

      await expect(authService.refreshAccessToken('invalidId', 'email@example.com')).rejects.toThrow(
        'User not found',
      );
    });
  });
});
