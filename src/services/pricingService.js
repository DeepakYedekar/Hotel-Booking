const SpecialPrice = require('../models/SpecialPrice');
const Hotel = require('../models/Hotel');
const { getDateRange, formatDate, parseDate } = require('../utils/dateUtils');
const { AppError } = require('../middleware/errorHandler');

class PricingService {
  /**
   * Calculate total price for a hotel stay
   * @param {string} hotelId - Hotel ID
   * @param {Date} startDate - Check-in date
   * @param {Date} endDate - Check-out date
   * @returns {Object} Price breakdown
   */
  async calculateTotalPrice(hotelId, startDate, endDate) {
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) {
      throw new AppError('Hotel not found', 404);
    }

    const dates = getDateRange(startDate, endDate);
    const specialPrices = await SpecialPrice.getPricesForDateRange(
      hotelId,
      parseDate(startDate),
      parseDate(endDate)
    );

    const priceBreakdown = [];
    let totalPrice = 0;

    for (const date of dates) {
      const dateKey = formatDate(date);
      const specialPrice = specialPrices.get(dateKey);
      const price = specialPrice !== undefined ? specialPrice : hotel.defaultPrice;

      priceBreakdown.push({
        date: dateKey,
        price,
        isSpecialPrice: specialPrice !== undefined,
      });

      totalPrice += price;
    }

    return {
      hotelId,
      startDate: formatDate(startDate),
      endDate: formatDate(endDate),
      nights: dates.length,
      defaultPrice: hotel.defaultPrice,
      currency: hotel.currency,
      totalPrice,
      priceBreakdown,
    };
  }

  /**
   * Set special prices for specific dates
   */
  async setSpecialPrices(hotelId, prices, userId) {
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) {
      throw new AppError('Hotel not found', 404);
    }

    const result = await SpecialPrice.bulkUpsertPrices(hotelId, prices, userId);

    return {
      hotelId,
      modified: result.modifiedCount,
      upserted: result.upsertedCount,
      message: 'Special prices updated successfully',
    };
  }

  /**
   * Set special price for a date range
   */
  async setSpecialPriceRange(hotelId, startDate, endDate, price, reason, userId) {
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) {
      throw new AppError('Hotel not found', 404);
    }

    const dates = getDateRange(startDate, endDate);
    const priceData = dates.map((date) => ({
      date: formatDate(date),
      price,
      reason,
    }));

    const result = await SpecialPrice.bulkUpsertPrices(hotelId, priceData, userId);

    return {
      hotelId,
      startDate: formatDate(startDate),
      endDate: formatDate(endDate),
      datesUpdated: dates.length,
      price,
      reason,
      message: 'Special prices set for date range',
    };
  }

  /**
   * Get special prices for a hotel
   */
  async getSpecialPrices(hotelId, startDate, endDate) {
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) {
      throw new AppError('Hotel not found', 404);
    }

    const query = { hotel: hotelId };
    if (startDate && endDate) {
      query.date = {
        $gte: parseDate(startDate),
        $lte: parseDate(endDate),
      };
    }

    const prices = await SpecialPrice.find(query).sort({ date: 1 }).lean();

    return {
      hotelId,
      hotelName: hotel.name,
      defaultPrice: hotel.defaultPrice,
      currency: hotel.currency,
      specialPrices: prices.map((p) => ({
        date: formatDate(p.date),
        price: p.price,
        reason: p.reason,
      })),
    };
  }

  /**
   * Delete special prices for specific dates
   */
  async deleteSpecialPrices(hotelId, dates) {
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) {
      throw new AppError('Hotel not found', 404);
    }

    const parsedDates = dates.map((d) => parseDate(d));
    const result = await SpecialPrice.deleteMany({
      hotel: hotelId,
      date: { $in: parsedDates },
    });

    return {
      hotelId,
      deletedCount: result.deletedCount,
      message: 'Special prices deleted successfully',
    };
  }
}

module.exports = new PricingService();