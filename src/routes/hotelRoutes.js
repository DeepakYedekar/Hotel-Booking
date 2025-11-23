const express = require('express');
const router = express.Router();
const hotelController = require('../controllers/hotelController');
const { protect, authorize } = require('../middleware/auth');
const { validate, validateQuery } = require('../middleware/validate');
const {
  createHotelSchema,
  updateHotelSchema,
  searchHotelsSchema,
} = require('../utils/validators');

// Public routes
router.get('/search', validateQuery(searchHotelsSchema), hotelController.searchHotels);
router.get('/:id', hotelController.getHotel);

// Admin routes
router.use(protect, authorize('admin'));

router.post('/', validate(createHotelSchema), hotelController.createHotel);
router.get('/', hotelController.getAllHotels);
router.put('/:id', validate(updateHotelSchema), hotelController.updateHotel);
router.delete('/:id', hotelController.deleteHotel);
router.post('/:id/photos', hotelController.addPhotos);

module.exports = router;