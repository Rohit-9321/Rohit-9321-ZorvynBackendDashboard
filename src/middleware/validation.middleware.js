const { HTTP_STATUS, ERROR_CODES } = require('../config/constants');

/**
 * Input Validation Middleware
 * Validates request body/query/params using Joi schema
 */
const validateRequest = (schema, options = {}) => async (req, res, next) => {
  try {
    const dataToValidate = options.queryParams ? req.query : req.body;

    const { error, value } = schema.validate(dataToValidate, {
      abortEarly: false,
      stripUnknown: true,
      ...options,
    });

    if (error) {
      const details = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      return res.status(HTTP_STATUS.UNPROCESSABLE_ENTITY).json({
        success: false,
        error: {
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'Validation failed',
          details,
        },
      });
    }

    // Replace request data with validated data
    if (options.queryParams) {
      req.query = value;
    } else {
      req.body = value;
    }

    next();
  } catch (validationError) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: validationError.message,
      },
    });
  }
};

module.exports = {
  validateRequest,
};
