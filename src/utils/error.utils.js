/**
 * Utility functions for custom application errors
 */

const createError = ({
  message, status = 500, code = 'INTERNAL_ERROR', details = null,
}) => {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  error.details = details;
  error.isCustomError = true;
  return error;
};

const isCustomError = (err) => err && err.isCustomError;

module.exports = {
  createError,
  isCustomError,
};
