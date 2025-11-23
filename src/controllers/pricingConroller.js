const pricingService = require('../services/pricingService');
const ApiResponse = require('../utils/apiResponse');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * Set special prices for specific dates
 * POST /api/pricing/special
 * @access Admin
 */
const setSpecialPrices = asyncHandler(async (req, res) => {
  const { hotelId, prices } = req.body;

  const result = await pricingService.setSpecialPrices(
    hotelId,
    prices,
    req.user._id
  );

  ApiResponse.success(res, 'Special prices set successfully', result);
});

/**
 * Set special price for a date range
 * POST /api/pricing/special/range
 * @access Admin
 */
const setSpecialPriceRange = asyncHandler(async (req, res) => {
  const { hotelId, startDate, endDate, price, reason } = req.body;

  const result = await pricingService.setSpecialPriceRange(
    hotelId,
    startDate,
    endDate,
    price,
    reason,
    req.user._id
  );

  ApiResponse.success(res, 'Special prices set for date range', result);
});

/**
 * Get special prices for a hotel
 * GET /api/pricing/special/:hotelId
 * @access Public
 */
const getSpecialPrices = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const result = await pricingService.getSpecialPrices(
    req.params.hotelId,
    startDate,
    endDate
  );

  ApiResponse.success(res, 'Special prices retrieved successfully', result);
});

/**
 * Calculate price for a stay
 * GET /api/pricing/calculate/:hotelId
 * @access Public
 */
const calculatePrice = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return ApiResponse.badRequest(res, 'startDate and endDate are required');
  }

  const result = await pricingService.calculateTotalPrice(
    req.params.hotelId,
    startDate,
    endDate
  );

  ApiResponse.success(res, 'Price calculated successfully', result);
});

/**
 * Delete special prices for specific dates
 * DELETE /api/pricing/special
 * @access Admin
 */
const deleteSpecialPrices = asyncHandler(async (req, res) => {
  const { hotelId, dates } = req.body;

  if (!hotelId || !dates || !Array.isArray(dates) || dates.length === 0) {
    return ApiResponse.badRequest(res, 'hotelId and dates array are required');
  }

  const result = await pricingService.deleteSpecialPrices(hotelId, dates);

  ApiResponse.success(res, 'Special prices deleted successfully', result);
});

/**
 * Update default price for a hotel
 * PUT /api/pricing/default/:hotelId
 * @access Admin
 */
const updateDefaultPrice = asyncHandler(async (req, res) => {
  const { price } = req.body;

  if (price === undefined || price < 0) {
    return ApiResponse.badRequest(res, 'Valid price is required');
  }

  const Hotel = require('../models/Hotel');
  const hotel = await Hotel.findByIdAndUpdate(
    req.params.hotelId,
    { defaultPrice: price },
    { new: true, runValidators: true }
  );

  if (!hotel) {
    return ApiResponse.notFound(res, 'Hotel not found');
  }

  ApiResponse.success(res, 'Default price updated successfully', {
    hotelId: hotel._id,
    defaultPrice: hotel.defaultPrice,
    currency: hotel.currency,
  });
});

module.exports = {
  setSpecialPrices,
  setSpecialPriceRange,
  getSpecialPrices,
  calculatePrice,
  deleteSpecialPrices,
  updateDefaultPrice,
};