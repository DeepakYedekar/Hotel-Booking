const mongoose = require('mongoose');

const hotelSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Hotel name is required'],
      trim: true,
      maxlength: [200, 'Hotel name cannot exceed 200 characters'],
      index: 'text',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Coordinates are required'],
        validate: {
          validator: function (v) {
            return (
              v.length === 2 &&
              v[0] >= -180 && v[0] <= 180 && // longitude
              v[1] >= -90 && v[1] <= 90      // latitude
            );
          },
          message: 'Invalid coordinates. Format: [longitude, latitude]',
        },
      },
      address: {
        type: String,
        trim: true,
        maxlength: [500, 'Address cannot exceed 500 characters'],
      },
      city: { type: String, trim: true },
      country: { type: String, trim: true },
    },
    photos: {
      type: [String],
      validate: {
        validator: function (v) {
          return v.length <= 20;
        },
        message: 'Cannot have more than 20 photos',
      },
    },
    defaultPrice: {
      type: Number,
      required: [true, 'Default price is required'],
      min: [0, 'Price cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
      enum: ['INR', 'USD', 'EUR', 'GBP'],
    },
    amenities: {
      type: [String],
      default: [],
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Create 2dsphere index for geospatial queries
hotelSchema.index({ 'location.coordinates': '2dsphere' });
hotelSchema.index({ name: 1 });
hotelSchema.index({ isActive: 1 });
hotelSchema.index({ defaultPrice: 1 });

// Virtual for latitude and longitude getters
hotelSchema.virtual('latitude').get(function () {
  return this.location?.coordinates?.[1];
});

hotelSchema.virtual('longitude').get(function () {
  return this.location?.coordinates?.[0];
});

// Static method to find hotels near a location
hotelSchema.statics.findNearby = function (lng, lat, maxDistance = 50000) {
  return this.find({
    isActive: true,
    'location.coordinates': {
      $near: {
        $geometry: { type: 'Point', coordinates: [lng, lat] },
        $maxDistance: maxDistance, // meters
      },
    },
  });
};

module.exports = mongoose.model('Hotel', hotelSchema);