const ApiResponse = require('../utils/apiResponse');

/**
 * Validate request body against a Joi schema
 */
const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message.replace(/"/g, ''),
      }));
      return ApiResponse.badRequest(res, 'Validation failed', errors);
    }

    // Replace body with validated values (includes defaults)
    req.body = value;
    next();
  };
};

/**
 * Validate query parameters against a Joi schema
 */
const validateQuery = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message.replace(/"/g, ''),
      }));
      return ApiResponse.badRequest(res, 'Invalid query parameters', errors);
    }

    req.query = value;
    next();
  };
};

/**
 * Validate route parameters
 */
const validateParams = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.params, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message.replace(/"/g, ''),
      }));
      return ApiResponse.badRequest(res, 'Invalid parameters', errors);
    }

    req.params = value;
    next();
  };
};

module.exports = { validate, validateQuery, validateParams };