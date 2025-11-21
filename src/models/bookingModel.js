// models/bookingModel.js
// 🚨 FIX: Import the pool directly (not a destructured { query })
const pool = require('../config/db'); 


async function fetchUserDetails(userId) {
    console.log(`[Model:User] Executing fetchUserDetails for user_id: ${userId}`);
    try {
        // Use pool.query() directly
        const [rows] = await pool.query('SELECT name, email, phone FROM users WHERE user_id = ?', [userId]);

        if (rows.length === 0) {
            console.error('[Model:User] SQL result: No rows found.');
            throw new Error('User not found'); 
        }

        console.log(`[Model:User] SQL success. Found user: ${rows[0].name}`);
        return {
            firstname: rows[0].name,
            email: rows[0].email,
            phone: rows[0].phone
        };
    } catch (sqlError) {
        console.error(`[Model:User] SQL EXECUTION ERROR: ${sqlError.message}`);
        // Re-throw the error as a generic database access error
        throw new Error('Database access error during user lookup.');
    }
}

/**
 * Creates a booking record for COD (Cash) payment.
 * Statuses: payment_type='Cash', payment_status='Pending'.
 */
async function createBookingCash(bookingData) {
    console.log('[Model:Booking] Executing createBookingCash (INSERT SQL).');
    const sql = `
        INSERT INTO bookings (
            user_id, bike_brand, bike_model, service_type, service_id, issue_description,
            pickup_drop, inspection_charge, payment_type, payu_txnid,
            payment_status, booking_status, assigned_store_id, service_date,
            service_time_slot, vehicle_number, kilometer, engine_number,
            chassis_number, total_amount, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    const values = [
        bookingData.user_id, bookingData.bike_brand, bookingData.bike_model, 
        bookingData.service_type, bookingData.service_id, bookingData.issue_description,
        bookingData.pickup_drop, bookingData.inspection_charge, 
        'Cash', null, 'Pending', 'Pending', 
        null, bookingData.service_date, bookingData.service_time_slot, 
        bookingData.vehicle_number, bookingData.kilometer, bookingData.engine_number, 
        bookingData.chassis_number, bookingData.total_amount, bookingData.user_id
    ];

    try {
        // Use pool.query() directly
        const [result] = await pool.query(sql, values); 
        console.log(`[Model:Booking] SQL success. Inserted ID: ${result.insertId}`);
        return result.insertId;
    } catch (sqlError) {
        console.error(`[Model:Booking] SQL EXECUTION ERROR: ${sqlError.message}`);
        throw sqlError; 
    }
}




const BOOKING_SELECT_FIELDS = `
    b.*, 
    u.name AS user_name, 
    u.phone AS user_phone, 
    u.email AS user_email, 
    u.alt_phone, 
    u.address
`;
const BOOKING_JOIN_CLAUSE = `
    FROM bookings b 
    JOIN users u ON b.user_id = u.user_id
`;

async function getAllBookings() {
    console.log('[Model:Booking] Executing SQL to fetch all bookings with user details.');
    try {
        const sql = `SELECT ${BOOKING_SELECT_FIELDS} ${BOOKING_JOIN_CLAUSE} ORDER BY b.created_at DESC`;
        const [rows] = await pool.query(sql);
        return rows;
    } catch (sqlError) {
        console.error(`[Model:Booking] SQL ERROR (All with User): ${sqlError.message}`);
        throw new Error('Database error retrieving all bookings.');
    }
}


async function getBookingById(bookingId) {
    console.log(`[Model:Booking] Executing SQL to fetch booking_id: ${bookingId} with user details.`);
    try {
        const sql = `SELECT ${BOOKING_SELECT_FIELDS} ${BOOKING_JOIN_CLAUSE} WHERE b.booking_id = ?`;
        const [rows] = await pool.query(sql, [bookingId]);
        return rows[0]; // Return the single matching row
    } catch (sqlError) {
        console.error(`[Model:Booking] SQL ERROR (ByID with User): ${sqlError.message}`);
        throw new Error('Database error retrieving booking by ID.');
    }
}


async function getBookingsByUserId(userId) {
    console.log(`[Model:Booking] Executing SQL to fetch bookings for user_id: ${userId} with user details.`);
    try {
        const sql = `SELECT ${BOOKING_SELECT_FIELDS} ${BOOKING_JOIN_CLAUSE} WHERE b.user_id = ? ORDER BY b.created_at DESC`;
        const [rows] = await pool.query(sql, [userId]);
        return rows;
    } catch (sqlError) {
        console.error(`[Model:Booking] SQL ERROR (ByUserID with User): ${sqlError.message}`);
        throw new Error('Database error retrieving bookings by User ID.');
    }
}



async function searchBookings(criteria) {
    console.log('[Model:Booking] Executing dynamic booking search.');
    
    let whereClauses = [];
    let queryValues = [];

    // Base query structure
    let sql = `SELECT ${BOOKING_SELECT_FIELDS} ${BOOKING_JOIN_CLAUSE}`;

    // --- Dynamic Filtering ---

    if (criteria.booking_status) {
        whereClauses.push("b.booking_status = ?");
        queryValues.push(criteria.booking_status);
    }

    if (criteria.payment_status) {
        whereClauses.push("b.payment_status = ?");
        queryValues.push(criteria.payment_status);
    }
    
    if (criteria.from_date) {
        // Search bookings created ON or AFTER this date
        whereClauses.push("DATE(b.created_at) >= ?");
        queryValues.push(criteria.from_date);
    }

    if (criteria.to_date) {
        // Search bookings created ON or BEFORE this date
        whereClauses.push("DATE(b.created_at) <= ?");
        queryValues.push(criteria.to_date);
    }
    
    if (criteria.user_id) {
        whereClauses.push("b.user_id = ?");
        queryValues.push(criteria.user_id);
    }

    if (criteria.q) { // General keyword search
        // Search across bike brand, service type, and issue description, or user info
        const keyword = `%${criteria.q}%`;
        whereClauses.push(`
            (b.bike_brand LIKE ? OR 
             b.service_type LIKE ? OR 
             b.issue_description LIKE ? OR
             u.name LIKE ?)
        `);
        queryValues.push(keyword, keyword, keyword, keyword);
    }

    // --- Construct Final Query ---
    if (whereClauses.length > 0) {
        sql += " WHERE " + whereClauses.join(" AND ");
    }

    sql += " ORDER BY b.created_at DESC";
    
    console.log(`[Model:Booking] Final Search Query: ${sql}`);
    console.log(`[Model:Booking] Query Values: ${queryValues}`);

    try {
        const [rows] = await pool.query(sql, queryValues);
        return rows;
    } catch (sqlError) {
        console.error(`[Model:Booking] SQL EXECUTION ERROR (Search): ${sqlError.message}`);
        throw new Error('Database error during search operation.');
    }
}


/**
 * Updates the booking status and optionally the assigned store for a given booking ID.
 * @param {number} bookingId - The ID of the booking to update.
 * @param {string} newStatus - The new booking_status value.
 * @param {number | null} assignedStoreId - Optional new assigned_store_id.
 */
// models/bookingModel.js (Updated updateBookingStatus)

async function updateBookingStatus(bookingId, newStatus, assignedStoreId) {
    let setClauses = [];
    let queryValues = [];
    
    // Check and add newStatus if provided
    if (newStatus !== undefined) {
        setClauses.push("booking_status = ?");
        queryValues.push(newStatus);
    }

    // Check and add assignedStoreId if provided
    if (assignedStoreId !== undefined) {
        setClauses.push("assigned_store_id = ?");
        queryValues.push(assignedStoreId);
    }
    
    // CRITICAL: Ensure we have fields to update
    if (setClauses.length === 0) {
        return true; // Return true if nothing to update, or throw an error based on preference
    }

    let sql = `UPDATE bookings SET ${setClauses.join(', ')} WHERE booking_id = ?`;
    queryValues.push(bookingId);

    try {
        const [result] = await pool.query(sql, queryValues);
        return result.affectedRows > 0;
    } catch (sqlError) {
        console.error(`[Model:Booking] SQL EXECUTION ERROR (Update Status): ${sqlError.message}`);
        throw new Error('Database error during status update.');
    }
}



module.exports = { 
    createBookingCash, 
    fetchUserDetails,
    getAllBookings,
    getBookingById,
    getBookingsByUserId,
    searchBookings,
    updateBookingStatus
};
