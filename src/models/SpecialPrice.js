const mongoose = require('mongoose');

const specialPriceSchema = new mongoose.Schema(
  {
    hotel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hotel',
      required: [true, 'Hotel reference is required'],
      index: true,
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    price: {
      type: Number,
      required: [true, 'Special price is required'],
      min: [0, 'Price cannot be negative'],
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [200, 'Reason cannot exceed 200 characters'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient lookups
specialPriceSchema.index({ hotel: 1, date: 1 }, { unique: true });
specialPriceSchema.index({ date: 1 });

// Static method to get prices for date range
specialPriceSchema.statics.getPricesForDateRange = async function (
  hotelId,
  startDate,
  endDate
) {
  const prices = await this.find({
    hotel: hotelId,
    date: { $gte: startDate, $lt: endDate },
  }).lean();

  // Convert to map for O(1) lookup
  const priceMap = new Map();
  prices.forEach((p) => {
    const dateKey = p.date.toISOString().split('T')[0];
    priceMap.set(dateKey, p.price);
  });

  return priceMap;
};

// Static method to bulk upsert prices
specialPriceSchema.statics.bulkUpsertPrices = async function (
  hotelId,
  priceData,
  userId
) {
  const operations = priceData.map(({ date, price, reason }) => ({
    updateOne: {
      filter: { hotel: hotelId, date: new Date(date) },
      update: {
        $set: {
          price,
          reason: reason || null,
          createdBy: userId,
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      upsert: true,
    },
  }));

  return this.bulkWrite(operations);
};

module.exports = mongoose.model('SpecialPrice', specialPriceSchema);