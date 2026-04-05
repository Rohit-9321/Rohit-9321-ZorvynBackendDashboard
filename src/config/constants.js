/**
 * Application Constants
 */

// User Roles
const USER_ROLES = {
  VIEWER: 'Viewer',
  ANALYST: 'Analyst',
  ADMIN: 'Admin',
};

// User Status
const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
};

// Transaction Types
const TRANSACTION_TYPES = {
  INCOME: 'Income',
  EXPENSE: 'Expense',
};

// Transaction Categories
const TRANSACTION_CATEGORIES = [
  'Salary',
  'Freelance',
  'Food',
  'Transport',
  'Utilities',
  'Entertainment',
  'Medical',
  'Shopping',
  'Other',
];

// Error Codes
const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  USER_INACTIVE: 'USER_INACTIVE',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  TRANSACTION_NOT_FOUND: 'TRANSACTION_NOT_FOUND',
  DUPLICATE_EMAIL: 'DUPLICATE_EMAIL',
  INVALID_TOKEN: 'INVALID_TOKEN',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
};

// HTTP Status Codes
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
};

// Pagination
const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
};

// Access Control Permissions
const PERMISSIONS = {
  [USER_ROLES.VIEWER]: {
    canCreateTransactions: false,
    canUpdateTransactions: false,
    canDeleteTransactions: false,
    canViewOwnTransactions: true,
    canViewAllTransactions: false,
    canViewAnalytics: true,
    canViewInsights: false,
    canManageUsers: false,
  },
  [USER_ROLES.ANALYST]: {
    canCreateTransactions: false,
    canUpdateTransactions: false,
    canDeleteTransactions: false,
    canViewOwnTransactions: true,
    canViewAllTransactions: true,
    canViewAnalytics: true,
    canViewInsights: true,
    canManageUsers: false,
  },
  [USER_ROLES.ADMIN]: {
    canCreateTransactions: true,
    canUpdateTransactions: true,
    canDeleteTransactions: true,
    canViewOwnTransactions: true,
    canViewAllTransactions: true,
    canViewAnalytics: true,
    canViewInsights: true,
    canManageUsers: true,
  },
};

module.exports = {
  USER_ROLES,
  USER_STATUS,
  TRANSACTION_TYPES,
  TRANSACTION_CATEGORIES,
  ERROR_CODES,
  HTTP_STATUS,
  PAGINATION,
  PERMISSIONS,
};
