/**
 * Jest Setup File
 * Runs before all tests to configure testing environment
 */

const { connectDB, disconnectDB } = require('../config/database');

// Suppress console logs in testing unless explicitly needed
const originalError = console.error;
const originalLog = console.log;

beforeAll(() => {
  // Optional: suppress logs during tests
  // console.error = jest.fn((...args) => {
  //   // Only suppress specific messages
  //   if (args[0]?.includes?.('deprecation')) {
  //     return;
  //   }
  //   originalError.call(console, ...args);
  // });
});

beforeAll(async () => {
  await connectDB();
});

afterAll(() => {
  // Restore console functions
  console.error = originalError;
  console.log = originalLog;
});

afterAll(async () => {
  await disconnectDB();
});

// Global test timeout settings
jest.setTimeout(10000);

// Suppress specific warnings
process.env.NODE_ENV = 'test';
