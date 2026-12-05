const express = require('express');
const router = express.Router();

const bookingController = require('../controllers/bookingController');

// Check controller functions
console.log('createBooking:', typeof bookingController.createBooking);
console.log('getUserBookings:', typeof bookingController.getUserBookings);
console.log('getBookingById:', typeof bookingController.getBookingById);
console.log('cancelBooking:', typeof bookingController.cancelBooking);

// 1. Create Booking
router.post('/bookings', bookingController.createBooking);

// 2. Get Specific Booking Details
// Keep this before /bookings/:userId so "details" isn't treated as a user ID.
router.get('/bookings/details/:id', bookingController.getBookingById);

// Backward-compatible singular URL
router.get('/booking/details/:id', bookingController.getBookingById);

// 3. Get User Booking History
router.get('/bookings/:userId', bookingController.getUserBookings);

// 4. Cancel Booking
router.patch('/bookings/:id/cancel', bookingController.cancelBooking);

module.exports = router;