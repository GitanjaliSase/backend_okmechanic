// src/routes/bookingRoutes.js
const express = require("express");
const router = express.Router();
const bookingController = require("../controllers/bookingController");

// Create booking (COD/Cash)
router.post("/create", bookingController.createBookingCOD);
router.post("/add", bookingController.createBookingCOD);

// Get all bookings
router.get("/admin/all", bookingController.listAllBookings);
router.get("/all", bookingController.listAllBookings);

// Search bookings
router.get("/search", bookingController.searchBookings);

// Get bookings by user
router.get("/user/:userId", bookingController.listBookingsByUserId);

// Get bookings by store
router.get("/store/:storeId", bookingController.listBookingsByStoreId);

// Get booking by ID
router.get("/:bookingId", bookingController.getBookingDetailsById);

// Update booking status (PATCH/PUT)
router.patch("/:bookingId/status", bookingController.updateStatus);
router.put("/:bookingId/status", bookingController.updateStatus);

module.exports = router;
