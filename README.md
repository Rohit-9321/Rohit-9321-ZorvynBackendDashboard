# Project Version 2

## 1. Document Purpose
This document is a detailed  report for the backend API manages financial records. It captures:
- What was built across authentication, users, transactions, and dashboard modules
- API design, validation, RBAC rules, and error handling behavior
- Test coverage and quality status
- Task-level implementation timeline and effort estimate

Date: 2026-04-05

## 2. Backend Summary
The backend is a Node.js + Express + MongoDB API with the following core capabilities:
- JWT authentication with access and refresh tokens
- Role-based access control (Viewer, Analyst, Admin)
- User management endpoints
- Transaction CRUD with soft delete and restore
- Analytics/dashboard endpoints for summary, categories, trends, recent activity, and insights
- Joi-based request validation
- Global and endpoint-specific rate limiting
- Centralized error handling and consistent response contract
- Full automated tests with Jest and Supertest

## 3. Technology Stack
- Runtime: Node.js
- Framework: Express
- Database: MongoDB (Mongoose)
- Auth: JWT (access + refresh)
- Validation: Joi
- Security: Helmet, CORS, express-rate-limit
- Logging: Morgan (env-based format) + custom logger utility
- Testing: Jest + Supertest

## 4. Project Structure (Functional)
- config: environment, constants, database
- middleware: authentication, authorization, validation, rate limiting, error handling
- models: User, Transaction
- services: business logic layer
- controllers: request/response orchestration
- routes: endpoint mapping
- utils: JWT, password, response, error, logger, serializer, csv
- tests: integration and unit tests

## 5. API Details (Complete)

### 5.1 Health Endpoint
- GET /api/health
- Purpose: service readiness and status check
- Auth: Public
- Rate limit: lightweight limiter (50 requests / 15 minutes)
- Response: server message, timestamp, environment

### 5.2 Authentication APIs
1) POST /api/auth/register
- Purpose: register new user account
- Validation: name, email, password, optional role
- Success: 201 with user object (without password)
- Failure: duplicate email (409), validation error (422)

2) POST /api/auth/login
- Purpose: authenticate user and issue tokens
- Validation: email, password
- Success: 200 with accessToken, refreshToken, expiresIn, user
- Failure: invalid credentials (401), inactive user (403)

3) POST /api/auth/refresh
- Purpose: issue new access token using valid refresh token
- Auth: refresh token middleware (Authorization: Bearer <refreshToken>)
- Success: 200 with new accessToken and expiresIn
- Failure: missing token (401), invalid/expired refresh token (401), inactive user (403)

4) POST /api/auth/logout
- Purpose: logical logout acknowledgment for JWT workflow
- Auth: Protected
- Success: 200 with message

5) GET /api/auth/me
- Purpose: return currently authenticated user profile
- Auth: Protected
- Success: 200 with user profile
- Failure: missing/invalid token (401)

### 5.3 Users APIs
1) GET /api/users
- Purpose: list users with pagination
- Auth: Protected + Admin only
- Query: page, limit
- Success format:
  {
    success: true,
    data: {
      items: [...],
      pagination: {...}
    }
  }

2) GET /api/users/:id
- Purpose: fetch single user by id
- Auth: Protected + (Admin or self)
- Lookup behavior: ObjectId-only strategy (no custom `id` fallback query)
- Edge handling:
  - invalid id format: 400 with validation error payload
  - not found: 404
- Success format:
  {
    success: true,
    data: user
  }

3) PUT /api/users/:id
- Purpose: update user profile/role fields
- Auth: Admin only
- Validation: update schema
- Failure: duplicate email (409), validation errors (422), not found (404)

4) PATCH /api/users/:id/status
- Purpose: activate/deactivate user account
- Auth: Admin only
- Validation: allowed statuses

5) DELETE /api/users/:id
- Purpose: deactivate user (soft delete behavior via status)
- Auth: Admin only
- Not found handling: 404

### 5.4 Transactions APIs
1) POST /api/transactions
- Purpose: create transaction
- Auth: Admin only
- Validation: amount, type, category, date, optional notes

2) GET /api/transactions
- Purpose: list transactions with filters and pagination
- Auth: Protected
- Query supported: page, limit, category, type, startDate, endDate, minAmount, maxAmount
- Data visibility:
  - Admin: can view all
  - Non-admin: own transactions only
- Success format:
  {
    success: true,
    data: {
      items: [...],
      pagination: {...}
    }
  }

3) GET /api/transactions/search
- Purpose: search/filter transactions by term and numeric ranges
- Auth: Protected
- Query: q, minAmount, maxAmount, category, page, limit
- Success format: items + pagination

4) GET /api/transactions/:id
- Purpose: get one transaction
- Auth: Protected
- Handling:
  - invalid id: not found style response
  - ownership/rbac constraints honored

5) PUT /api/transactions/:id
- Purpose: update transaction
- Auth: Admin only

6) DELETE /api/transactions/:id
- Purpose: soft delete transaction
- Auth: Admin only

7) POST /api/transactions/:id/restore
- Purpose: restore a soft-deleted transaction
- Auth: Protected (service logic enforces ownership/admin behavior)

8) GET /api/transactions/export
- Purpose: export transactions as CSV
- Auth and RBAC:
  - Admin: export all transactions (optional `userId` supported)
  - Analyst: export only own transactions
  - Viewer: forbidden (403)
- Query supported: `type`, `category`, `startDate`, `endDate`, `search`, optional `page`, `limit`, optional `userId` (Admin only)
- Security and quality:
  - JWT required
  - `userId` ObjectId validation for admin-scoped export
  - soft-deleted transactions excluded
  - CSV injection mitigation and value escaping applied
- Response headers:
  - `Content-Type: text/csv; charset=utf-8`
  - `Content-Disposition: attachment; filename="transactions-YYYY-MM-DD.csv"`
- CSV columns:
  - `id,amount,type,category,date,notes`

### 5.5 Dashboard APIs
All dashboard routes are protected.

1) GET /api/dashboard/summary
- Returns income, expense, net balance, counts

2) GET /api/dashboard/categories
- Returns category-wise aggregated spending breakdown

3) GET /api/dashboard/trends
- Returns month-by-month trend data
- Supports months query parameter

4) GET /api/dashboard/recent
- Returns recent transactions
- Supports limit query parameter

5) GET /api/dashboard/insights
- Access: Analyst or Admin only
- Returns advanced insights (top categories, average, ratio, savings rate)

## 6. Security and Access Control
- JWT auth middleware validates access token on protected routes
- Refresh-token middleware validates refresh token for /auth/refresh
- Role checks:
  - Users list/update/delete: Admin only
  - Users detail: Admin or self
  - Transactions create/update/delete: Admin only
  - Dashboard insights: Analyst/Admin
- Rate limiting:
  - Global limiter on app middleware chain
  - Dedicated health endpoint limiter (lighter cap)
  - Login endpoint specific stricter limiter
- Export security:
  - Transactions CSV export is restricted to Admin/Analyst
  - Export output is sanitized to reduce CSV formula injection risk

## 7. Validation and Error Handling
- Joi schemas validate body and query parameters before controller logic
- Centralized error handler maps validation, duplicate key, custom errors, and fallback internal errors
- Standard error response shape:
  {
    success: false,
    error: {
      code: string,
      message: string,
      details?: any
    }
  }

## 8. Data Model Notes
User model:
- Name, email, password, role, status, lastLogin
- Password hashing in pre-save hook
- comparePassword helper method

Transaction model:
- userId, amount, type, category, date, notes
- soft-delete fields: isDeleted, deletedAt, deletedBy
- helper methods for softDelete and restore

## 9. Testing Report (Detailed)
### 9.1 Framework and Scope
- Jest and Supertest
- Integration tests for:
  - Authentication
  - Users
  - Transactions
  - Dashboard
- Unit tests for:
  - Auth service
  - Transaction service

### 9.2 Covered Scenarios
Authentication:
- Register success/failure variants
- Login success/invalid credentials/non-existent user
- Refresh token success/invalid/missing
- Current user endpoint with valid and invalid auth
- Logout success
- Token middleware checks:
  - expired JWT
  - invalid JWT
  - missing Bearer prefix

Users:
- Admin list access and pagination behavior
- Non-admin denial on list
- Single user fetch (admin and self)
- Denial on fetching other user
- Not found behavior
- Update with validation and duplicate email handling
- Status update with role and validation checks
- Delete/deactivate and post-delete verification
- Role hierarchy enforcement

Transactions:
- Create with validation/auth checks
- List + filter coverage (category/type/date/amount)
- Search with text and range filters
- Single fetch and not found handling
- Update flow
- Soft delete flow
- Restore flow and list verification
- CSV export flow with role-aware access and filtered output

Dashboard:
- Summary, categories, trends, recent, insights
- Role-based insights access rules
- Date/month/limit query behaviors

### 9.3 Current Result
- Full suite passing
- 6/6 test suites passing
- 93/93 tests passing


## 12. Production Readiness Notes
- API contract is stable and test-verified
- RBAC enforcement and token handling are covered by automated tests
- Error payload consistency is in place
- Rate limiting is active and testable
- Recommended next step: add coverage report threshold gating in CI for 90%+ enforcement

## 13. Final Status
Version 2 backend is complete for the current scope with:
- Fully implemented API modules
- Robust validation/security/error handling
- Comprehensive automated tests passing
- Consistent response design and documented behavior

## 14. Maintenance Update (2026-04-05)
- Removed confirmed-unused internal code to reduce maintenance overhead:
  - `checkEmailExists` from `userService`
  - `success` helper from `response.utils`
  - `querySchemas` from `validationService`
  - `decodeToken` from `jwt.utils`
- No API contract changes.
- Full regression suite re-run after cleanup: 6/6 suites and 93/93 tests passing.

## 15. Backend File Structure
```text
Backend/
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   ├── constants.js
│   │   ├── database.js
│   │   └── environment.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── transactionController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── authorization.middleware.js
│   │   ├── errorHandler.middleware.js
│   │   ├── rateLimit.middleware.js
│   │   └── validation.middleware.js
│   ├── models/
│   │   ├── Transaction.js
│   │   └── User.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── dashboard.routes.js
│   │   ├── transactions.routes.js
│   │   └── users.routes.js
│   ├── services/
│   │   ├── authService.js
│   │   ├── dashboardService.js
│   │   ├── transactionService.js
│   │   ├── userService.js
│   │   └── validationService.js
│   ├── tests/
│   │   ├── setup.js
│   │   ├── integration/
│   │   │   ├── auth.integration.test.js
│   │   │   ├── dashboard.integration.test.js
│   │   │   ├── transactions.integration.test.js
│   │   │   └── users.integration.test.js
│   │   └── unit/
│   │       ├── auth.test.js
│   │       └── transactions.test.js
│   ├── types/
│   │   └── index.js
│   └── utils/
│       ├── csv.utils.js
│       ├── error.utils.js
│       ├── jwt.utils.js
│       ├── logger.js
│       ├── password.utils.js
│       ├── response.utils.js
│       └── serializer.js
├── .env
├── .env.example
├── .eslintrc.json
├── .gitignore
├── jest.config.js
├── package-lock.json
├── package.json
├── README.md
└── node_modules/
```
