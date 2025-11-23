const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;
let app;
let adminToken;
let testHotelId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongoServer.getUri();
  process.env.JWT_SECRET = 'test-secret';
  process.env.JWT_EXPIRES_IN = '1d';

  app = require('../src/app');

  // Create admin user
  const User = require('../src/models/User');
  const admin = await User.create({
    email: 'admin@test.com',
    password: 'password123',
    name: 'Test Admin',
    role: 'admin',
  });

  const { generateToken } = require('../src/middleware/auth');
  adminToken = generateToken(admin._id);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Hotel API', () => {
  describe('POST /api/hotels', () => {
    it('should create a new hotel', async () => {
      const res = await request(app)
        .post('/api/hotels')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Hotel',
          description: 'A test hotel',
          latitude: 19.076,
          longitude: 72.8777,
          address: '123 Test Street',
          city: 'Mumbai',
          country: 'India',
          defaultPrice: 100,
          currency: 'INR',
          amenities: ['WiFi', 'Pool'],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.hotel.name).toBe('Test Hotel');
      testHotelId = res.body.data.hotel._id;
    });

    it('should reject without auth', async () => {
      const res = await request(app)
        .post('/api/hotels')
        .send({ name: 'Test' });

      expect(res.status).toBe(401);
    });

    it('should validate required fields', async () => {
      const res = await request(app)
        .post('/api/hotels')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Test' });

      expect(res.status).toBe(400);
      expect(res.body.errors).toBeDefined();
    });
  });

  describe('GET /api/hotels/search', () => {
    it('should search hotels by location', async () => {
      const res = await request(app)
        .get('/api/hotels/search')
        .query({
          latitude: 19.076,
          longitude: 72.8777,
          startDate: '2025-09-07',
          endDate: '2025-09-09',
          maxDistance: 50000,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should include pricing in search results', async () => {
      const res = await request(app)
        .get('/api/hotels/search')
        .query({
          latitude: 19.076,
          longitude: 72.8777,
          startDate: '2025-09-07',
          endDate: '2025-09-09',
        });

      expect(res.status).toBe(200);
      if (res.body.data.length > 0) {
        expect(res.body.data[0].pricing).toBeDefined();
        expect(res.body.data[0].pricing.totalPrice).toBeDefined();
      }
    });
  });

  describe('GET /api/hotels/:id', () => {
    it('should get hotel by ID', async () => {
      const res = await request(app).get(`/api/hotels/${testHotelId}`);

      expect(res.status).toBe(200);
      expect(res.body.data.hotel._id).toBe(testHotelId);
    });

    it('should return 404 for non-existent hotel', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app).get(`/api/hotels/${fakeId}`);

      expect(res.status).toBe(404);
    });
  });
});

describe('Pricing API', () => {
  describe('POST /api/pricing/special', () => {
    it('should set special prices', async () => {
      const res = await request(app)
        .post('/api/pricing/special')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          hotelId: testHotelId,
          prices: [
            { date: '2025-09-08', price: 200, reason: 'Festival' },
            { date: '2025-09-09', price: 150, reason: 'Weekend' },
          ],
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('GET /api/pricing/calculate/:hotelId', () => {
    it('should calculate total price with special prices', async () => {
      const res = await request(app)
        .get(`/api/pricing/calculate/${testHotelId}`)
        .query({
          startDate: '2025-09-07',
          endDate: '2025-09-09',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.totalPrice).toBe(300); // 100 + 200
      expect(res.body.data.nights).toBe(2);
    });

    it('should show price breakdown', async () => {
      const res = await request(app)
        .get(`/api/pricing/calculate/${testHotelId}`)
        .query({
          startDate: '2025-09-07',
          endDate: '2025-09-09',
        });

      expect(res.body.data.priceBreakdown).toBeDefined();
      expect(res.body.data.priceBreakdown.length).toBe(2);
      expect(res.body.data.priceBreakdown[0].isSpecialPrice).toBe(false);
      expect(res.body.data.priceBreakdown[1].isSpecialPrice).toBe(true);
    });
  });
});