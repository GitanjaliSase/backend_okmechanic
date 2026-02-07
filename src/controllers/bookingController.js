// controllers/bookingController.js
const bookingModel = require("../models/bookingModel");

const isEmpty = (v) => v === undefined || v === null || String(v).trim() === "";

const VALID_BOOKING_STATUSES = [
  "Pending",
  "Accepted",
  "Assigned to Store",
  "Vehicle Pick",
  "Servicing in Process",
  "Servicing Done",
  "Vehicle Drop",
  "Complete",
  "Order Completed",
];

exports.createBookingCOD = async (req, res) => {
  try {
    const {
      user_id,
     created_by,
      payment_type,
      bike_brand,
      bike_model,
      fuel_type,
      service_type,
      issue_description,

      pickup_drop, // 0 center, 1 doorstep
      pincode,

      doorstep_flat_no,
      doorstep_area,
      doorstep_landmark,
      doorstep_city,
      doorstep_pincode,

      service_date,
      service_time_slot,

      vehicle_number,
      kilometer,
      engine_number,
      chassis_number,

      inspection_charge,
      total_amount,

      services, // ✅ array for multiple services
    } = req.body;

    // required fields
    if (isEmpty(user_id)) return res.status(400).json({ success: false, message: "user_id is required" });
    if (isEmpty(bike_brand)) return res.status(400).json({ success: false, message: "bike_brand is required" });
    if (isEmpty(bike_model)) return res.status(400).json({ success: false, message: "bike_model is required" });
    if (isEmpty(fuel_type)) return res.status(400).json({ success: false, message: "fuel_type is required" });
    if (isEmpty(service_type)) return res.status(400).json({ success: false, message: "service_type is required" });

    if (isEmpty(service_date)) return res.status(400).json({ success: false, message: "service_date is required" });
    if (isEmpty(service_time_slot)) return res.status(400).json({ success: false, message: "service_time_slot is required" });

    // ✅ multiple services validation
    if (!Array.isArray(services) || services.length === 0) {
      return res.status(400).json({ success: false, message: "services array is required" });
    }
    for (const s of services) {
      if (isEmpty(s.service_id)) {
        return res.status(400).json({ success: false, message: "Each service must have service_id" });
      }
    }

    const isDoorstep = Number(pickup_drop) === 1;
    const finalPincode = isDoorstep ? (doorstep_pincode || pincode) : (pincode || null);

    if (isDoorstep) {
      if (isEmpty(doorstep_flat_no)) return res.status(400).json({ success: false, message: "doorstep_flat_no is required" });
      if (isEmpty(doorstep_area)) return res.status(400).json({ success: false, message: "doorstep_area is required" });
      if (isEmpty(doorstep_city)) return res.status(400).json({ success: false, message: "doorstep_city is required" });
      if (isEmpty(finalPincode) || String(finalPincode).length !== 6) {
        return res.status(400).json({ success: false, message: "Valid pincode is required" });
      }
    }

    const bookingData = {
      user_id: Number(user_id),
      payment_type,
      bike_brand,
      bike_model,
      fuel_type,
      pincode: finalPincode,

      service_type,
      issue_description: issue_description || null,

      pickup_drop: isDoorstep ? 1 : 0,

      doorstep_flat_no: isDoorstep ? doorstep_flat_no : null,
      doorstep_area: isDoorstep ? doorstep_area : null,
      doorstep_landmark: isDoorstep ? doorstep_landmark : null,
      doorstep_city: isDoorstep ? doorstep_city : null,
      doorstep_pincode: isDoorstep ? (doorstep_pincode || pincode) : null,

      service_date,
      service_time_slot,

      vehicle_number: vehicle_number || null,
      kilometer: Number.isFinite(Number(kilometer)) ? Number(kilometer) : null,
      engine_number: engine_number || null,
      chassis_number: chassis_number || null,

      inspection_charge: Number(inspection_charge || 0),
      total_amount: Number(total_amount || 0),

      created_by: Number(user_id),
    };

    // Create booking + items
    const bookingId = await bookingModel.createBookingCashWithItems(bookingData, services);

    return res.status(201).json({
      success: true,
      booking_id: bookingId,
      message: "Booking created successfully",
    });
  } catch (err) {
    console.error("createBookingCOD error:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

exports.listAllBookings = async (req, res) => {
  try {
    const bookings = await bookingModel.getAllBookings();
    return res.status(200).json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    console.error("listAllBookings error:", error);
    return res.status(500).json({ success: false, message: "Failed to retrieve bookings" });
  }
};

exports.listBookingsByUserId = async (req, res) => {
  const userId = req.params.userId;
  if (!userId || isNaN(userId)) return res.status(400).json({ success: false, message: "Invalid User ID" });

  try {
    const bookings = await bookingModel.getBookingsByUserId(userId);
    return res.status(200).json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    console.error("listBookingsByUserId error:", error);
    return res.status(500).json({ success: false, message: "Failed to retrieve user bookings" });
  }
};

exports.getBookingDetailsById = async (req, res) => {
  const bookingId = req.params.bookingId;
  if (!bookingId || isNaN(bookingId)) return res.status(400).json({ success: false, message: "Invalid Booking ID" });

  try {
    const booking = await bookingModel.getBookingById(bookingId);
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found" });

    return res.status(200).json({ success: true, data: booking });
  } catch (error) {
    console.error("getBookingDetailsById error:", error);
    return res.status(500).json({ success: false, message: "Failed to retrieve booking details" });
  }
};

exports.searchBookings = async (req, res) => {
  try {
    const bookings = await bookingModel.searchBookings(req.query);
    return res.status(200).json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    console.error("searchBookings error:", error);
    return res.status(500).json({ success: false, message: "Failed to search bookings" });
  }
};

exports.updateStatus = async (req, res) => {
  const bookingId = req.params.bookingId;
  const { new_status, assigned_store_id } = req.body;

  if (!bookingId || isNaN(bookingId)) {
    return res.status(400).json({ success: false, message: "Invalid Booking ID" });
  }

  if (!new_status && assigned_store_id === undefined) {
    return res.status(400).json({
      success: false,
      message: "Must provide 'new_status' or 'assigned_store_id'",
    });
  }

  if (new_status && !VALID_BOOKING_STATUSES.includes(new_status)) {
    return res.status(400).json({ success: false, message: "Invalid booking status" });
  }

  let storeIdToUpdate = undefined;
  if (assigned_store_id !== undefined) {
    if (assigned_store_id === null || assigned_store_id === "") storeIdToUpdate = null;
    else if (!isNaN(assigned_store_id)) storeIdToUpdate = parseInt(assigned_store_id);
    else return res.status(400).json({ success: false, message: "Invalid assigned_store_id" });
  }

  try {
    const success = await bookingModel.updateBookingStatus(bookingId, new_status, storeIdToUpdate);
    if (!success) return res.status(404).json({ success: false, message: "Booking not found" });

    return res.status(200).json({
      success: true,
      message: `Booking updated successfully. Status: ${new_status || "unchanged"}. Store: ${
        storeIdToUpdate !== undefined ? storeIdToUpdate : "unchanged"
      }.`,
    });
  } catch (error) {
    console.error("updateStatus error:", error);
    return res.status(500).json({ success: false, message: "Failed to update booking" });
  }
};

exports.listBookingsByStoreId = async (req, res) => {
  const storeId = req.params.storeId;
  if (!storeId || isNaN(storeId)) return res.status(400).json({ success: false, message: "Invalid Store ID" });

  try {
    const bookings = await bookingModel.getBookingsByStoreId(storeId);
    return res.status(200).json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    console.error("listBookingsByStoreId error:", error);
    return res.status(500).json({ success: false, message: "Failed to retrieve store bookings" });
  }
};
