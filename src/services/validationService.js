const Joi = require('joi');
const { USER_ROLES, TRANSACTION_TYPES, TRANSACTION_CATEGORIES } = require('../config/constants');


const authSchemas = {
  register: Joi.object({
    name: Joi.string()
      .trim()
      .min(2)
      .max(100)
      .required()
      .messages({
        'string.empty': 'Name is required',
        'string.min': 'Name must be at least 2 characters',
        'string.max': 'Name cannot exceed 100 characters',
      }),

    email: Joi.string()
      .email()
      .lowercase()
      .trim()
      .required()
      .messages({
        'string.email': 'Please provide a valid email address',
        'string.empty': 'Email is required',
      }),

    password: Joi.string()
      .min(8)
      .required()
      .messages({
        'string.min': 'Password must be at least 8 characters',
        'string.empty': 'Password is required',
      }),

    role: Joi.string()
      .valid(...Object.values(USER_ROLES))
      .default(USER_ROLES.VIEWER)
      .optional(),
  }),

  login: Joi.object({
    email: Joi.string()
      .email()
      .lowercase()
      .trim()
      .required()
      .messages({
        'string.email': 'Please provide a valid email address',
        'string.empty': 'Email is required',
      }),

    password: Joi.string()
      .required()
      .messages({
        'string.empty': 'Password is required',
      }),
  }),
};

const userSchemas = {
  update: Joi.object({
    name: Joi.string()
      .trim()
      .min(2)
      .max(100)
      .optional(),

    email: Joi.string()
      .email()
      .lowercase()
      .trim()
      .optional(),

    role: Joi.string()
      .valid(...Object.values(USER_ROLES))
      .optional(),

    status: Joi.string()
      .valid('active', 'inactive')
      .optional(),
  }).min(1), 

  updateStatus: Joi.object({
    status: Joi.string()
      .valid('active', 'inactive')
      .required()
      .messages({
        'string.empty': 'Status is required',
      }),
  }),
};


const transactionSchemas = {
  create: Joi.object({
    amount: Joi.number()
      .positive()
      .precision(2)
      .required()
      .messages({
        'number.positive': 'Amount must be greater than 0',
        'number.base': 'Amount must be a valid number',
        'any.required': 'Amount is required',
      }),

    type: Joi.string()
      .valid(...Object.values(TRANSACTION_TYPES))
      .required()
      .messages({
        'string.empty': 'Type is required',
        'any.only': `Type must be one of: ${Object.values(TRANSACTION_TYPES).join(', ')}`,
      }),

    category: Joi.string()
      .valid(...TRANSACTION_CATEGORIES)
      .required()
      .messages({
        'string.empty': 'Category is required',
        'any.only': `Category must be one of: ${TRANSACTION_CATEGORIES.join(', ')}`,
      }),

    date: Joi.date()
      .required()
      .messages({
        'date.base': 'Date must be a valid date',
        'any.required': 'Date is required',
      }),

    notes: Joi.string()
      .max(500)
      .optional()
      .messages({
        'string.max': 'Notes cannot exceed 500 characters',
      }),
  }),

  update: Joi.object({
    amount: Joi.number()
      .positive()
      .precision(2)
      .optional()
      .messages({
        'number.positive': 'Amount must be greater than 0',
      }),

    type: Joi.string()
      .valid(...Object.values(TRANSACTION_TYPES))
      .optional(),

    category: Joi.string()
      .valid(...TRANSACTION_CATEGORIES)
      .optional(),

    date: Joi.date()
      .optional()
      .messages({
        'date.base': 'Date must be a valid date',
      }),

    notes: Joi.string()
      .max(500)
      .optional(),
  }).min(1), 

  query: Joi.object({
    page: Joi.number()
      .integer()
      .min(1)
      .default(1)
      .optional(),

    limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(10)
      .optional(),

    search: Joi.string()
      .max(100)
      .optional(),

    category: Joi.string()
      .valid(...TRANSACTION_CATEGORIES)
      .optional(),

    type: Joi.string()
      .valid(...Object.values(TRANSACTION_TYPES))
      .optional(),

    startDate: Joi.date()
      .optional(),

    endDate: Joi.date()
      .optional(),

    minAmount: Joi.number()
      .positive()
      .optional(),

    maxAmount: Joi.number()
      .positive()
      .optional(),
  }),

  search: Joi.object({
    q: Joi.string()
      .max(100)
      .optional(),

    minAmount: Joi.number()
      .positive()
      .optional(),

    maxAmount: Joi.number()
      .positive()
      .optional(),

    category: Joi.string()
      .valid(...TRANSACTION_CATEGORIES)
      .optional(),

    page: Joi.number()
      .integer()
      .min(1)
      .default(1)
      .optional(),

    limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(10)
      .optional(),
  }),
};

module.exports = {
  authSchemas,
  userSchemas,
  transactionSchemas,
};
