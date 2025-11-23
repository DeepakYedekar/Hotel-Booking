require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Hotel = require('../models/Hotel');
const SpecialPrice = require('../models/SpecialPrice');

const sampleHotels = [
  {
    name: 'The Taj Mahal Palace',
    description: 'Iconic luxury hotel overlooking the Gateway of India',
    location: {
      type: 'Point',
      coordinates: [72.8347, 18.9220],
      address: 'Apollo Bandar, Colaba',
      city: 'Mumbai',
      country: 'India',
    },
    defaultPrice: 15000,
    currency: 'INR',
    amenities: ['WiFi', 'Pool', 'Spa', 'Restaurant', 'Gym', 'Bar'],
    rating: 4.8,
  },
  {
    name: 'Hotel Marine Plaza',
    description: 'Business hotel on Marine Drive with sea views',
    location: {
      type: 'Point',
      coordinates: [72.8258, 18.9432],
      address: '29 Marine Drive',
      city: 'Mumbai',
      country: 'India',
    },
    defaultPrice: 8000,
    currency: 'INR',
    amenities: ['WiFi', 'Restaurant', 'Gym', 'Business Center'],
    rating: 4.3,
  },
  {
    name: 'The Oberoi',
    description: 'Ultra-luxury hotel in Nariman Point',
    location: {
      type: 'Point',
      coordinates: [72.8245, 18.9256],
      address: 'Nariman Point',
      city: 'Mumbai',
      country: 'India',
    },
    defaultPrice: 20000,
    currency: 'INR',
    amenities: ['WiFi', 'Pool', 'Spa', 'Restaurant', 'Gym', 'Butler Service'],
    rating: 4.9,
  },
  {
    name: 'Trident Nariman Point',
    description: 'Premium business hotel with modern amenities',
    location: {
      type: 'Point',
      coordinates: [72.8213, 18.9271],
      address: 'Nariman Point',
      city: 'Mumbai',
      country: 'India',
    },
    defaultPrice: 12000,
    currency: 'INR',
    amenities: ['WiFi', 'Pool', 'Restaurant', 'Gym', 'Conference Rooms'],
    rating: 4.5,
  },
  {
    name: 'Budget Inn Express',
    description: 'Affordable accommodation near railway station',
    location: {
      type: 'Point',
      coordinates: [72.8363, 18.9398],
      address: 'Near CST Station',
      city: 'Mumbai',
      country: 'India',
    },
    defaultPrice: 2000,
    currency: 'INR',
    amenities: ['WiFi', 'AC'],
    rating: 3.5,
  },
];

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Hotel.deleteMany({});
    await SpecialPrice.deleteMany({});
    console.log('Cleared existing data');

    // Create admin user
    const admin = await User.create({
      email: 'admin@hotel.com',
      password: 'Admin@123',
      name: 'Admin',
      role: 'admin',
    });
    console.log('Admin user created:', admin.email);

    // Create sample hotels
    const hotels = await Hotel.create(
      sampleHotels.map((h) => ({ ...h, createdBy: admin._id }))
    );
    console.log(`Created ${hotels.length} hotels`);

    // Add special prices for first hotel (festival season)
    const festivalDates = [];
    const baseDate = new Date('2025-09-01');
    for (let i = 0; i < 10; i++) {
      const date = new Date(baseDate);
      date.setDate(date.getDate() + i);
      festivalDates.push({
        hotel: hotels[0]._id,
        date,
        price: hotels[0].defaultPrice * 1.5,
        reason: 'Festival Season',
        createdBy: admin._id,
      });
    }

    // Add New Year special prices
    const newYearDates = [];
    for (let i = 25; i <= 31; i++) {
      newYearDates.push({
        hotel: hotels[0]._id,
        date: new Date(`2025-12-${i}`),
        price: hotels[0].defaultPrice * 2,
        reason: 'New Year Week',
        createdBy: admin._id,
      });
    }

    await SpecialPrice.insertMany([...festivalDates, ...newYearDates]);
    console.log('Added special prices');

    console.log('\n--- Seed Complete ---');
    console.log('Admin credentials:');
    console.log('  Email: admin@hotel.com');
    console.log('  Password: Admin@123');

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedDB();