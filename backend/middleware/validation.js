const Joi = require('joi');

// ===========================================
// VALIDATION SCHEMAS
// ===========================================

// User schemas
const userSchemas = {
  register: Joi.object({
    name: Joi.string()
      .min(2)
      .max(100)
      .required()
      .messages({
        'string.min': 'Name must be at least 2 characters',
        'string.max': 'Name cannot exceed 100 characters',
        'any.required': 'Name is required'
      }),
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'Please enter a valid email',
        'any.required': 'Email is required'
      }),
    password: Joi.string()
      .min(8)
      .max(128)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .required()
      .messages({
        'string.min': 'Password must be at least 8 characters',
        'string.max': 'Password cannot exceed 128 characters',
        'string.pattern.base': 'Password must contain uppercase, lowercase, number, and special character',
        'any.required': 'Password is required'
      })
  }),

  login: Joi.object({
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'Please enter a valid email',
        'any.required': 'Email is required'
      }),
    password: Joi.string()
      .required()
      .messages({
        'any.required': 'Password is required'
      })
  }),

  updateProfile: Joi.object({
    name: Joi.string().min(2).max(100),
    avatar: Joi.string().uri(),
    bio: Joi.string().max(500)
  }),

  changePassword: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string()
      .min(8)
      .max(128)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .required()
      .messages({
        'string.pattern.base': 'Password must contain uppercase, lowercase, number, and special character'
      })
  }),

  forgotPassword: Joi.object({
    email: Joi.string().email().required()
  }),

  resetPassword: Joi.object({
    token: Joi.string().required(),
    password: Joi.string()
      .min(8)
      .max(128)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .required()
  })
};

// Meeting schemas
const meetingSchemas = {
  create: Joi.object({
    title: Joi.string()
      .min(1)
      .max(200)
      .required()
      .messages({
        'string.max': 'Title cannot exceed 200 characters',
        'any.required': 'Meeting title is required'
      }),
    description: Joi.string().max(2000),
    scheduledAt: Joi.date().min('now'),
    duration: Joi.number().min(5).max(480), // 5 min to 8 hours
    type: Joi.string().valid('instant', 'scheduled', 'recurring', 'webinar'),
    isPrivate: Joi.boolean(),
    password: Joi.string().min(4).max(20),
    maxParticipants: Joi.number().min(2).max(1000),
    settings: Joi.object({
      waitingRoom: Joi.boolean(),
      muteOnEntry: Joi.boolean(),
      allowRecording: Joi.boolean(),
      allowScreenShare: Joi.boolean(),
      allowChat: Joi.boolean()
    }),
    isPaid: Joi.boolean(),
    ticketPrice: Joi.number().min(0).when('isPaid', {
      is: true,
      then: Joi.number().min(1).required()
    }),
    isEducation: Joi.boolean()
  }),

  update: Joi.object({
    title: Joi.string().min(1).max(200),
    description: Joi.string().max(2000),
    scheduledAt: Joi.date(),
    duration: Joi.number().min(5).max(480),
    settings: Joi.object({
      waitingRoom: Joi.boolean(),
      muteOnEntry: Joi.boolean(),
      allowRecording: Joi.boolean(),
      allowScreenShare: Joi.boolean(),
      allowChat: Joi.boolean()
    })
  }),

  join: Joi.object({
    meetingId: Joi.string().required(),
    password: Joi.string()
  })
};

// Payment schemas
const paymentSchemas = {
  createOrder: Joi.object({
    planId: Joi.string().valid('pro', 'premium').required(),
    currency: Joi.string().default('INR')
  }),

  verifyPayment: Joi.object({
    razorpay_order_id: Joi.string().required(),
    razorpay_payment_id: Joi.string().required(),
    razorpay_signature: Joi.string().required()
  }),

  webinarPayment: Joi.object({
    meetingId: Joi.string().required()
  })
};

// Chat schemas
const chatSchemas = {
  sendMessage: Joi.object({
    meetingId: Joi.string().required(),
    content: Joi.string().min(1).max(5000).required(),
    type: Joi.string().valid('text', 'file', 'reaction')
  })
};

// Recording schemas
const recordingSchemas = {
  save: Joi.object({
    meetingId: Joi.string().required(),
    duration: Joi.number().min(0),
    size: Joi.number().min(0)
  })
};

// Admin schemas
const adminSchemas = {
  createAdmin: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    role: Joi.string().valid('admin', 'super-admin').default('admin')
  }),

  updateUser: Joi.object({
    name: Joi.string().min(2).max(100),
    role: Joi.string().valid('user', 'admin', 'super-admin'),
    status: Joi.string().valid('active', 'blocked', 'suspended'),
    plan: Joi.string().valid('free', 'pro', 'premium')
  }),

  updatePricing: Joi.object({
    plans: Joi.array().items(
      Joi.object({
        id: Joi.string().required(),
        name: Joi.string().required(),
        price: Joi.number().min(0).required(),
        features: Joi.array().items(Joi.string())
      })
    )
  })
};

// ===========================================
// VALIDATION MIDDLEWARE FACTORY
// ===========================================

const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        errors
      });
    }

    // Replace body with validated and sanitized data
    req.body = value;
    next();
  };
};

const validateQuery = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        error: 'Invalid query parameters',
        errors
      });
    }

    req.query = value;
    next();
  };
};

const validateParams = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.params, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        error: 'Invalid parameters',
        errors
      });
    }

    req.params = value;
    next();
  };
};

// ===========================================
// COMMON QUERY SCHEMAS
// ===========================================

const paginationSchema = Joi.object({
  page: Joi.number().min(1).default(1),
  limit: Joi.number().min(1).max(100).default(20),
  sort: Joi.string().default('-createdAt'),
  search: Joi.string().max(100)
});

const dateRangeSchema = Joi.object({
  startDate: Joi.date(),
  endDate: Joi.date().min(Joi.ref('startDate')),
  period: Joi.string().valid('day', 'week', 'month', 'year')
});

// ===========================================
// ID VALIDATION
// ===========================================

const mongoIdSchema = Joi.object({
  id: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'Invalid ID format'
    })
});

const validateMongoId = validateParams(mongoIdSchema);

// ===========================================
// EXPORTS
// ===========================================

module.exports = {
  // Schemas
  userSchemas,
  meetingSchemas,
  paymentSchemas,
  chatSchemas,
  recordingSchemas,
  adminSchemas,
  paginationSchema,
  dateRangeSchema,
  mongoIdSchema,

  // Middleware
  validate,
  validateQuery,
  validateParams,
  validateMongoId
};
