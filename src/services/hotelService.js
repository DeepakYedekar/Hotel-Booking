const Hotel = require('../models/Hotel');
const SpecialPrice = require('../models/SpecialPrice');
const pricingService = require('./pricingService');
const { AppError } = require('../middleware/errorHandler');
const { formatDate } = require('../utils/dateUtils');

class HotelService {
  /**
   * Create a new hotel
   */
  async createHotel(data, userId) {
    const hotel = await Hotel.create({
      name: data.name,
      description: data.description,
      location: {
        type: 'Point',
        coordinates: [data.longitude, data.latitude],
        address: data.address,
        city: data.city,
        country: data.country,
      },
      photos: data.photos || [],
      defaultPrice: data.defaultPrice,
      currency: data.currency,
      amenities: data.amenities || [],
      createdBy: userId,
    });

    return hotel;
  }

  /**
   * Update hotel details
   */
  async updateHotel(hotelId, data, userId) {
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) {
      throw new AppError('Hotel not found', 404);
    }

    // Build update object
    const updates = {};
    const fields = [
      'name', 'description', 'photos', 'defaultPrice',
      'currency', 'amenities', 'isActive',
    ];

    fields.forEach((field) => {
      if (data[field] !== undefined) updates[field] = data[field];
    });

    // Handle location updates
    if (data.latitude !== undefined || data.longitude !== undefined) {
      updates.location = {
        ...hotel.location.toObject(),
        coordinates: [
          data.longitude ?? hotel.location.coordinates[0],
          data.latitude ?? hotel.location.coordinates[1],
        ],
      };
    }

    if (data.address) updates['location.address'] = data.address;
    if (data.city) updates['location.city'] = data.city;
    if (data.country) updates['location.country'] = data.country;

    const updated = await Hotel.findByIdAndUpdate(
      hotelId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return updated;
  }

  /**
   * Search hotels by location with pricing
   */
  async searchHotels(params) {
    const {
      latitude, longitude, startDate, endDate,
      maxDistance, page, limit, sortBy, sortOrder,
    } = params;

    // Build aggregation pipeline for geospatial search
    const pipeline = [
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [longitude, latitude] },
          distanceField: 'distance',
          maxDistance: maxDistance,
          spherical: true,
          query: { isActive: true },
        },
      },
      {
        $project: {
          name: 1,
          description: 1,
          location: 1,
          photos: 1,
          defaultPrice: 1,
          currency: 1,
          amenities: 1,
          rating: 1,
          totalReviews: 1,
          distance: { $round: ['$distance', 0] },
        },
      },
    ];

    // Get total count
    const countPipeline = [...pipeline, { $count: 'total' }];
    const countResult = await Hotel.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;

    // Add sorting and pagination
    const sortField = sortBy === 'price' ? 'defaultPrice' : sortBy === 'rating' ? 'rating' : 'distance';
    const sortDir = sortOrder === 'desc' ? -1 : 1;

    pipeline.push(
      { $sort: { [sortField]: sortDir } },
      { $skip: (page - 1) * limit },
      { $limit: limit }
    );

    const hotels = await Hotel.aggregate(pipeline);

    // Calculate prices for each hotel
    const hotelsWithPricing = await Promise.all(
      hotels.map(async (hotel) => {
        const pricing = await pricingService.calculateTotalPrice(
          hotel._id,
          startDate,
          endDate
        );

        return {
          ...hotel,
          pricing: {
            totalPrice: pricing.totalPrice,
            nights: pricing.nights,
            averagePerNight: Math.round(pricing.totalPrice / pricing.nights),
            priceBreakdown: pricing.priceBreakdown,
          },
          distanceKm: (hotel.distance / 1000).toFixed(2),
        };
      })
    );

    // Re-sort by total price if requested
    if (sortBy === 'price') {
      hotelsWithPricing.sort((a, b) => {
        const diff = a.pricing.totalPrice - b.pricing.totalPrice;
        return sortOrder === 'desc' ? -diff : diff;
      });
    }

    return { hotels: hotelsWithPricing, total, page, limit };
  }

  /**
   * Get hotel by ID with optional date pricing
   */
  async getHotelById(hotelId, startDate, endDate) {
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) {
      throw new AppError('Hotel not found', 404);
    }

    const result = hotel.toObject();

    if (startDate && endDate) {
      result.pricing = await pricingService.calculateTotalPrice(
        hotelId,
        startDate,
        endDate
      );
    }

    return result;
  }

  /**
   * Delete hotel and associated pricing data
   */
  async deleteHotel(hotelId) {
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) {
      throw new AppError('Hotel not found', 404);
    }

    // Delete associated special prices
    await SpecialPrice.deleteMany({ hotel: hotelId });
    await Hotel.findByIdAndDelete(hotelId);

    return { message: 'Hotel deleted successfully' };
  }

  /**
   * Get all hotels (admin)
   */
  async getAllHotels(page = 1, limit = 20, filters = {}) {
    const query = {};
    if (filters.isActive !== undefined) query.isActive = filters.isActive;
    if (filters.city) query['location.city'] = new RegExp(filters.city, 'i');

    const total = await Hotel.countDocuments(query);
    const hotels = await Hotel.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return { hotels, total, page, limit };
  }
}

module.exports = new HotelService();