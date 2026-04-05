/**
 * Standardized response format helper
 */

const error = ({ code = 'INTERNAL_ERROR', message = 'Error', details = null }) => ({
  success: false,
  error: {
    code,
    message,
    ...(details !== null && { details }),
  },
});

module.exports = {
  error,
};
