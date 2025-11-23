const express = require('express');
const router = express.Router();
const pricingController = require('../controllers/pricingConroller');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { setPriceSchema, setPriceRangeSchema } = require('../utils/validators');

// Public routes
router.get('/special/:hotelId', pricingController.getSpecialPrices);
router.get('/calculate/:hotelId', pricingController.calculatePrice);

// Admin routes
router.use(protect, authorize('admin'));

router.post('/special', validate(setPriceSchema), pricingController.setSpecialPrices);
router.post('/special/range', validate(setPriceRangeSchema), pricingController.setSpecialPriceRange);
router.delete('/special', pricingController.deleteSpecialPrices);
router.put('/default/:hotelId', pricingController.updateDefaultPrice);

module.exports = router;