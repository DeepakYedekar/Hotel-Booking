const Joi = require('joi');

// Custom validators
const objectId = Joi.string().regex(/^[0-9a-fA-F]{24}$/, 'valid ObjectId');
const coordinate = Joi.number();

// Auth schemas
const registerSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required',
  }),
  password: Joi.string().min(8).required().messages({
    'string.min': 'Password must be at least 8 characters',
    'any.required': 'Password is required',
  }),
  name: Joi.string().max(100).required().messages({
    'string.max': 'Name cannot exceed 100 characters',
    'any.required': 'Name is required',
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

// Hotel schemas
const createHotelSchema = Joi.object({
  name: Joi.string().max(200).required().messages({
    'any.required': 'Hotel name is required',
  }),
  description: Joi.string().max(2000).optional(),
  latitude: coordinate.min(-90).max(90).required().messages({
    'number.min': 'Latitude must be between -90 and 90',
    'number.max': 'Latitude must be between -90 and 90',
    'any.required': 'Latitude is required',
  }),
  longitude: coordinate.min(-180).max(180).required().messages({
    'number.min': 'Longitude must be between -180 and 180',
    'number.max': 'Longitude must be between -180 and 180',
    'any.required': 'Longitude is required',
  }),
  address: Joi.string().max(500).optional(),
  city: Joi.string().optional(),
  country: Joi.string().optional(),
  defaultPrice: Joi.number().min(0).required().messages({
    'number.min': 'Price cannot be negative',
    'any.required': 'Default price is required',
  }),
  currency: Joi.string().valid('INR', 'USD', 'EUR', 'GBP').default('INR'),
  amenities: Joi.array().items(Joi.string()).optional(),
  photos: Joi.array().items(Joi.string().uri()).max(20).optional(),
});

const updateHotelSchema = Joi.object({
  name: Joi.string().max(200).optional(),
  description: Joi.string().max(2000).optional(),
  latitude: coordinate.min(-90).max(90).optional(),
  longitude: coordinate.min(-180).max(180).optional(),
  address: Joi.string().max(500).optional(),
  city: Joi.string().optional(),
  country: Joi.string().optional(),
  defaultPrice: Joi.number().min(0).optional(),
  currency: Joi.string().valid('INR', 'USD', 'EUR', 'GBP').optional(),
  amenities: Joi.array().items(Joi.string()).optional(),
  photos: Joi.array().items(Joi.string().uri()).max(20).optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

// Search schema
const searchHotelsSchema = Joi.object({
  latitude: coordinate.min(-90).max(90).required(),
  longitude: coordinate.min(-180).max(180).required(),
  startDate: Joi.date().iso().required().messages({
    'date.format': 'Start date must be in ISO format (YYYY-MM-DD)',
    'any.required': 'Start date is required',
  }),
  endDate: Joi.date().iso().greater(Joi.ref('startDate')).required().messages({
    'date.greater': 'End date must be after start date',
    'any.required': 'End date is required',
  }),
  maxDistance: Joi.number().min(100).max(100000).default(10000),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  sortBy: Joi.string().valid('price', 'distance', 'rating').default('distance'),
  sortOrder: Joi.string().valid('asc', 'desc').default('asc'),
});

// Pricing schemas
const setPriceSchema = Joi.object({
  hotelId: objectId.required(),
  prices: Joi.array()
    .items(
      Joi.object({
        date: Joi.date().iso().required(),
        price: Joi.number().min(0).required(),
        reason: Joi.string().max(200).optional(),
      })
    )
    .min(1)
    .max(365)
    .required(),
});

const setPriceRangeSchema = Joi.object({
  hotelId: objectId.required(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().greater(Joi.ref('startDate')).required(),
  price: Joi.number().min(0).required(),
  reason: Joi.string().max(200).optional(),
});

module.exports = {
  registerSchema,
  loginSchema,
  createHotelSchema,
  updateHotelSchema,
  searchHotelsSchema,
  setPriceSchema,
  setPriceRangeSchema,
};