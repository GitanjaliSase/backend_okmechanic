// // routes/bookingRoutes.js (Only the COD route)
// const express = require('express');
// const router = express.Router();
// const bookingController = require('../controllers/bookingController');

// // Route to handle COD booking creation
// router.post('/create', bookingController.createCASHBooking);
// router.get('/search', bookingController.searchBookings); 
// router.get('/admin/all', bookingController.listAllBookings); 
// router.get('/all', bookingController.listAllBookings);
// router.get('/user/:userId', bookingController.listBookingsByUserId);
// router.get('/:bookingId', bookingController.getBookingDetailsById);
// router.patch('/:bookingId/status', bookingController.updateStatus); 
// router.put('/:bookingId/status', bookingController.updateStatus);

// module.exports = router;

const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');

// Create booking (supports both /create and /add)
router.post('/create', bookingController.createCASHBooking);
router.post('/add', bookingController.createCASHBooking);

// Get all bookings (supports both /admin/all and /all)
router.get('/admin/all', bookingController.listAllBookings);
router.get('/all', bookingController.listAllBookings);

// Search bookings
router.get('/search', bookingController.searchBookings); 

// Get bookings by user
router.get('/user/:userId', bookingController.listBookingsByUserId);

// Get bookings by store
router.get('/store/:storeId', bookingController.listBookingsByStoreId);

// Get booking by ID
router.get('/:bookingId', bookingController.getBookingDetailsById);

// Update booking status (supports both PATCH and PUT)
router.patch('/:bookingId/status', bookingController.updateStatus); 
router.put('/:bookingId/status', bookingController.updateStatus);

module.exports = router;
