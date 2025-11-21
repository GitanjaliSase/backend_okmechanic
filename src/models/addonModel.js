// models/addonModel.js
// 🚨 NOTE: Assuming '../config/db' exports the raw pool object.
const pool = require('../config/db'); 

// --- LOOKUP Operation ---

/**
 * Retrieves name and price from the 'services' table by service_id.
 */
async function getServiceDetailsById(serviceId) {
    const sql = 'SELECT name, price FROM services WHERE service_id = ?';
    try {
        const [rows] = await pool.query(sql, [serviceId]);
        if (rows.length === 0) {
            throw new Error('Predefined service not found.');
        }
        return rows[0];
    } catch (sqlError) {
        console.error(`[Model:AddOn] SQL Error fetching service details: ${sqlError.message}`);
        throw sqlError;
    }
}

// --- CRUD Operations ---

/**
 * Adds a new add-on service for a booking.
 */
async function createAddOnService(data) {
    const sql = `
        INSERT INTO booking_add_ons (
            booking_id, service_id, service_name, service_description,
            unit_price, quantity, service_images, is_completed
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    // 🚨 Image Change 1: Convert array to JSON string for storage
    const imagesJson = data.service_images ? JSON.stringify(data.service_images) : null; 

    const values = [
        data.booking_id, data.service_id || null, data.service_name, 
        data.service_description, data.unit_price, data.quantity, 
        imagesJson, data.is_completed || 0
    ];

    try {
        const [result] = await pool.query(sql, values);
        return result.insertId;
    } catch (sqlError) {
        console.error(`[Model:AddOn] SQL Error creating service: ${sqlError.message}`);
        throw sqlError;
    }
}

/**
 * Updates an existing add-on service.
 */
async function updateAddOnService(addonId, data) {
    const fields = [];
    const values = [];

    if (data.service_name) { fields.push('service_name = ?'); values.push(data.service_name); }
    if (data.service_description !== undefined) { fields.push('service_description = ?'); values.push(data.service_description); }
    if (data.unit_price) { fields.push('unit_price = ?'); values.push(data.unit_price); }
    if (data.quantity) { fields.push('quantity = ?'); values.push(data.quantity); }
    
    if (data.service_images !== undefined) { 
        fields.push('service_images = ?'); 
        // 🚨 Image Change 2: Convert array to JSON string for storage
        values.push(JSON.stringify(data.service_images)); 
    }
    
    if (data.is_completed !== undefined) { fields.push('is_completed = ?'); values.push(data.is_completed); }

    if (fields.length === 0) { return false; }

    const sql = `UPDATE booking_add_ons SET ${fields.join(', ')} WHERE addon_id = ?`;
    values.push(addonId);

    try {
        const [result] = await pool.query(sql, values);
        return result.affectedRows > 0;
    } catch (sqlError) {
        console.error(`[Model:AddOn] SQL Error updating service: ${sqlError.message}`);
        throw sqlError;
    }
}

/**
 * Deletes an add-on service by ID.
 */
async function deleteAddOnService(addonId) {
    const sql = 'DELETE FROM booking_add_ons WHERE addon_id = ?';
    try {
        const [result] = await pool.query(sql, [addonId]);
        return result.affectedRows > 0;
    } catch (sqlError) {
        console.error(`[Model:AddOn] SQL Error deleting service: ${sqlError.message}`);
        throw sqlError;
    }
}

/**
 * Retrieves all add-on services for a specific booking ID.
 */
async function getAddOnsByBookingId(bookingId) {
    const sql = 'SELECT * FROM booking_add_ons WHERE booking_id = ? ORDER BY addon_id ASC';
    try {
        const [rows] = await pool.query(sql, [bookingId]);
        // Returns rows with service_images as a JSON string
        return rows;
    } catch (sqlError) {
        console.error(`[Model:AddOn] SQL Error retrieving services: ${sqlError.message}`);
        throw sqlError;
    }
}

module.exports = {
    createAddOnService,
    updateAddOnService,
    deleteAddOnService,
    getAddOnsByBookingId,
    getServiceDetailsById
};