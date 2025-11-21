// controllers/bookingController.js
const bookingModel = require('../models/bookingModel');

// Helper to structure and sanitize booking data
const structureBookingDetails = (reqBody, userDetails) => {
    console.log('[Controller] 3. Starting structureBookingDetails');
    const inspectionAmount = parseFloat(reqBody.inspection_charge || reqBody.amount || '0.00').toFixed(2);
    const totalAmount = parseFloat(reqBody.total_amount || '0.00').toFixed(2);

    const details = {
        // User Data
        user_id: parseInt(reqBody.user_id),
        firstname: userDetails.name,
        email: userDetails.email,
        phone: userDetails.phone,

        // Booking Data
        service_id: parseInt(reqBody.service_id),
        bike_brand: reqBody.bike_brand,
        bike_model: reqBody.bike_model,
        service_type: reqBody.service_type,
        issue_description: reqBody.issue_description || '',
        pickup_drop: parseInt(reqBody.pickup_drop) || 0,
        inspection_charge: inspectionAmount,
        total_amount: totalAmount, 
        service_date: reqBody.service_date,
        service_time_slot: reqBody.service_time_slot,
        vehicle_number: reqBody.vehicle_number || null,
        kilometer: parseInt(reqBody.kilometer) || null,
        engine_number: reqBody.engine_number || null,
        chassis_number: reqBody.chassis_number || null,
    };
    console.log('[Controller] 3. Completed structureBookingDetails');
    return details;
};

/**
 * Handles the COD booking request, creates booking, and returns JSON response.
 */
exports.createCASHBooking = async (req, res) => {
    console.log('--- [Controller] 1. START createCASHBooking ---');
    const { user_id } = req.body;

    // 1. Validation
    if (!user_id || !req.body.service_id || !req.body.bike_brand) {
        console.error('[Controller] 1a. ERROR: Missing mandatory fields.');
        return res.status(400).json({ 
            success: false, 
            message: "Book not successfully created. Missing mandatory fields." 
        });
    }
    console.log(`[Controller] 1b. Validation Passed for user_id: ${user_id}`);
    
    // 2. Fetch required user details
    let userDetails;
    try {
        console.log('[Controller] 2. Attempting to fetch user details.');
        userDetails = await bookingModel.fetchUserDetails(user_id);
        console.log(`[Controller] 2a. User details retrieved for ${userDetails.firstname}.`);
    } catch (e) {
        console.error(`[Controller] 2b. ERROR: Failed to fetch user details. Error: ${e.message}`);
        // Returns the 'User not found' error message
        return res.status(404).json({ 
            success: false, 
            message: "Book not successfully created. User not found." 
        });
    }

    // 3. Structure the final data payload
    const bookingDetails = structureBookingDetails(req.body, userDetails);
    
    // 4. Create Booking in DB
    try {
        console.log('[Controller] 4. Attempting to create COD booking in DB.');
        const bookingId = await bookingModel.createBookingCash(bookingDetails);
        console.log(`[Controller] 4a. Booking successfully created with ID: ${bookingId}`);
        
        // 5. Return success message only
        return res.status(201).json({ 
            success: true, 
            message: "Booking created successfully. Payment due in cash.",
            booking_id: bookingId,
            payment_type: "Cash"
        });
    } catch (error) {
        console.error(`[Controller] 4b. ERROR: Database Error during booking creation. Error: ${error.message}`);
        return res.status(500).json({ 
            success: false, 
            message: "Book not successfully created. Database error." 
        });
    }
};




exports.listAllBookings = async (req, res) => {
    console.log('--- [Controller] START listAllBookings ---');
    try {
        const bookings = await bookingModel.getAllBookings();
        return res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings
        });
    } catch (error) {
        console.error(`[Controller] Error listing all bookings: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve all bookings due to a server error."
        });
    }
};


exports.listBookingsByUserId = async (req, res) => {
    const userId = req.params.userId;
    console.log(`--- [Controller] START listBookingsByUserId for ID: ${userId} ---`);
    if (!userId || isNaN(userId)) {
        return res.status(400).json({ success: false, message: "Invalid User ID provided." });
    }

    try {
        const bookings = await bookingModel.getBookingsByUserId(userId);
        
        if (bookings.length === 0) {
            return res.status(404).json({ success: true, message: "No bookings found for this user.", data: [] });
        }

        return res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings
        });
    } catch (error) {
        console.error(`[Controller] Error listing bookings by user ID: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve user bookings due to a server error."
        });
    }
};


exports.getBookingDetailsById = async (req, res) => {
    const bookingId = req.params.bookingId;
    console.log(`--- [Controller] START getBookingDetailsById for ID: ${bookingId} ---`);
    if (!bookingId || isNaN(bookingId)) {
        return res.status(400).json({ success: false, message: "Invalid Booking ID provided." });
    }

    try {
        const booking = await bookingModel.getBookingById(bookingId);

        if (!booking) {
            return res.status(404).json({ success: false, message: "Booking not found." });
        }

        return res.status(200).json({
            success: true,
            data: booking
        });
    } catch (error) {
        console.error(`[Controller] Error getting booking by ID: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve booking details due to a server error."
        });
    }
};



exports.searchBookings = async (req, res) => {
    // req.query contains all URL parameters: ?status=...&q=...
    const criteria = req.query; 
    
    console.log(`--- [Controller] START searchBookings with criteria:`, criteria);

    // Optional: Basic input sanitization (ensuring dates/IDs are valid)
    if (criteria.user_id && isNaN(criteria.user_id)) {
        return res.status(400).json({ success: false, message: "Invalid User ID filter." });
    }
    
    // You could validate dates here using a date library if necessary

    try {
        const bookings = await bookingModel.searchBookings(criteria);
        
        if (bookings.length === 0) {
            return res.status(200).json({ success: true, message: "No bookings matched the search criteria.", data: [] });
        }

        return res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings
        });
    } catch (error) {
        console.error(`[Controller] Error executing search: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: `Failed to execute search: ${error.message}`
        });
    }
};


const VALID_BOOKING_STATUSES = [
    'Pending', 'Assigned to Store', 'Vehicle Pick', 
    'Servicing in Process', 'Servicing Done', 'Vehicle Drop', 
    'Order Completed', 'Accepted','Complete' 

];



exports.updateStatus = async (req, res) => {
    const bookingId = req.params.bookingId;
    const { new_status, assigned_store_id } = req.body;
    
    console.log(`--- [Controller] START updateStatus for ID: ${bookingId} ---`);

    // 1. Initial Validation: Ensure at least one field is provided
    if (!new_status && assigned_store_id === undefined) {
        return res.status(400).json({ 
            success: false, 
            message: "Missing update fields. Must provide 'new_status' or 'assigned_store_id'." 
        });
    }

    // 2. Validate bookingId
    if (!bookingId || isNaN(bookingId)) {
        return res.status(400).json({ success: false, message: "Invalid Booking ID provided in URL." });
    }

    // 3. Validate new_status IF provided
    if (new_status && !VALID_BOOKING_STATUSES.includes(new_status)) {
        return res.status(400).json({ success: false, message: "Invalid value provided for 'new_status'." });
    }

    // 4. Validate and Sanitize assigned_store_id IF provided
    let storeIdToUpdate = undefined; // Use 'undefined' as the flag for no update
    if (assigned_store_id !== undefined) {
        if (assigned_store_id === null || assigned_store_id === "") {
            storeIdToUpdate = null; // Allow setting to NULL (unassigning)
        } else if (!isNaN(assigned_store_id)) {
            storeIdToUpdate = parseInt(assigned_store_id); // Valid integer ID
        } else {
             return res.status(400).json({ success: false, message: "Invalid value provided for 'assigned_store_id'." });
        }
    }

    try {
        // 5. Call Model to update. Pass the new status or the current status if only the store ID is updated.
        // We call the model with whatever fields are present.
        const success = await bookingModel.updateBookingStatus(
            bookingId, 
            new_status,       // Can be a string status OR undefined
            storeIdToUpdate   // Can be an integer ID OR null OR undefined
        );

        if (success) {
            return res.status(200).json({
                success: true,
                message: `Booking ${bookingId} updated successfully. Status: ${new_status || 'unchanged'}. Store: ${storeIdToUpdate !== undefined ? storeIdToUpdate : 'unchanged'}.`
            });
        } else {
            return res.status(404).json({
                success: false,
                message: `Booking ${bookingId} not found or no changes were made.`
            });
        }
    } catch (error) {
        console.error(`[Controller] Error updating status: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: "Failed to update booking due to a server error."
        });
    }
};

exports.listBookingsByStoreId = async (req, res) => {
    const storeId = req.params.storeId;
    console.log(`--- [Controller] START listBookingsByStoreId for Store ID: ${storeId} ---`);
    
    if (!storeId || isNaN(storeId)) {
        return res.status(400).json({ success: false, message: "Invalid Store ID provided." });
    }

    try {
        const bookings = await bookingModel.getBookingsByStoreId(storeId);
        
        return res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings
        });
    } catch (error) {
        console.error(`[Controller] Error listing bookings by store ID: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve store bookings due to a server error."
        });
    }
};
