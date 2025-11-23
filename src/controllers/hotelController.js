const hotelService = require('../services/hotelService');
const ApiResponse = require('../utils/apiResponse');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * Create a new hotel
 * POST /api/hotels
 * @access Admin
 */
const createHotel = asyncHandler(async (req, res) => {
  const hotel = await hotelService.createHotel(req.body, req.user._id);
  ApiResponse.created(res, 'Hotel created successfully', { hotel });
});

/**
 * Update hotel
 * PUT /api/hotels/:id
 * @access Admin
 */
const updateHotel = asyncHandler(async (req, res) => {
  const hotel = await hotelService.updateHotel(
    req.params.id,
    req.body,
    req.user._id
  );
  ApiResponse.success(res, 'Hotel updated successfully', { hotel });
});

/**
 * Delete hotel
 * DELETE /api/hotels/:id
 * @access Admin
 */
const deleteHotel = asyncHandler(async (req, res) => {
  await hotelService.deleteHotel(req.params.id);
  ApiResponse.success(res, 'Hotel deleted successfully');
});

/**
 * Get hotel by ID
 * GET /api/hotels/:id
 * @access Public
 */
const getHotel = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const hotel = await hotelService.getHotelById(
    req.params.id,
    startDate,
    endDate
  );
  ApiResponse.success(res, 'Hotel retrieved successfully', { hotel });
});

/**
 * Search hotels by location
 * GET /api/hotels/search
 * @access Public
 */
const searchHotels = asyncHandler(async (req, res) => {
  const params = {
    latitude: parseFloat(req.query.latitude),
    longitude: parseFloat(req.query.longitude),
    startDate: req.query.startDate,
    endDate: req.query.endDate,
    maxDistance: parseInt(req.query.maxDistance) || 10000,
    page: parseInt(req.query.page) || 1,
    limit: parseInt(req.query.limit) || 10,
    sortBy: req.query.sortBy || 'distance',
    sortOrder: req.query.sortOrder || 'asc',
  };

  const result = await hotelService.searchHotels(params);

  ApiResponse.paginated(res, 'Hotels retrieved successfully', result.hotels, {
    page: result.page,
    limit: result.limit,
    total: result.total,
  });
});

/**
 * Get all hotels (admin)
 * GET /api/hotels
 * @access Admin
 */
const getAllHotels = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, isActive, city } = req.query;

  const filters = {};
  if (isActive !== undefined) filters.isActive = isActive === 'true';
  if (city) filters.city = city;

  const result = await hotelService.getAllHotels(
    parseInt(page),
    parseInt(limit),
    filters
  );

  ApiResponse.paginated(res, 'Hotels retrieved successfully', result.hotels, {
    page: result.page,
    limit: result.limit,
    total: result.total,
  });
});

/**
 * Add photos to hotel
 * POST /api/hotels/:id/photos
 * @access Admin
 */
const addPhotos = asyncHandler(async (req, res) => {
  const { photos } = req.body;

  if (!photos || !Array.isArray(photos) || photos.length === 0) {
    return ApiResponse.badRequest(res, 'Photos array is required');
  }

  const hotel = await hotelService.updateHotel(
    req.params.id,
    { $push: { photos: { $each: photos } } },
    req.user._id
  );

  ApiResponse.success(res, 'Photos added successfully', { hotel });
});

module.exports = {
  createHotel,
  updateHotel,
  deleteHotel,
  getHotel,
  searchHotels,
  getAllHotels,
  addPhotos,
};