// models/bookingModel.js
const pool = require("../config/db");

const BOOKING_SELECT_FIELDS = `
  b.*,
  u.name AS user_name,
  u.phone AS user_phone,
  u.email AS user_email,
  u.alt_phone,
  u.address,
  s.store_id AS store_id,
  s.name AS store_name,
  s.contact AS store_contact,
  s.address AS store_address
`;

const BOOKING_JOIN_CLAUSE = `
  FROM bookings b
  JOIN users u ON b.user_id = u.user_id LEFT JOIN stores s ON b.assigned_store_id = s.store_id
`;

async function fetchUserDetails(userId) {
  const [rows] = await pool.query(
    "SELECT name, email, phone FROM users WHERE user_id = ?",
    [userId]
  );

  if (!rows.length) throw new Error("User not found");

  return {
    name: rows[0].name,
    email: rows[0].email,
    phone: rows[0].phone,
  };
}

/**
 * Create booking (header) + booking_items (multiple services) in a transaction.
 * payment_type='Cash', payment_status='Pending', booking_status='Pending'
 */
async function createBookingCashWithItems(bookingData, services) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1) Insert booking header
    const headerSql = `
      INSERT INTO bookings (
        user_id, bike_brand, bike_model, fuel_type, pincode,
        service_type, issue_description, pickup_drop,
        doorstep_flat_no, doorstep_area, doorstep_landmark, doorstep_city, doorstep_pincode,
        inspection_charge, payment_type, payu_txnid, payment_status, booking_status, assigned_store_id,
        service_date, service_time_slot,
        vehicle_number, kilometer, engine_number, chassis_number,
        total_amount, created_by
      ) VALUES (
        ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?,
        ?, ?, ?, ?,
        ?, ?
      )
    `;

    const headerValues = [
      bookingData.user_id,
      bookingData.bike_brand,
      bookingData.bike_model,
      bookingData.fuel_type,
      bookingData.pincode || null,

      bookingData.service_type,
      bookingData.issue_description || null,
      bookingData.pickup_drop,

      bookingData.doorstep_flat_no || null,
      bookingData.doorstep_area || null,
      bookingData.doorstep_landmark || null,
      bookingData.doorstep_city || null,
      bookingData.doorstep_pincode || null,

      bookingData.inspection_charge || 0.0,
      "Cash",
      null,
      "Pending",
      "Pending",
      null, // assigned_store_id (admin assigns later)

      bookingData.service_date,
      bookingData.service_time_slot,

      bookingData.vehicle_number || null,
      bookingData.kilometer ?? null,
      bookingData.engine_number || null,
      bookingData.chassis_number || null,

      bookingData.total_amount || 0.0,
      bookingData.created_by || bookingData.user_id,
    ];

    const [result] = await conn.query(headerSql, headerValues);
    const bookingId = result.insertId;

    // 2) Insert booking items (multiple services)
    const itemsSql = `
      INSERT INTO booking_items (booking_id, service_id, service_name, quantity, price)
      VALUES ?
    `;

    const itemsValues = services.map((s) => [
      bookingId,
      Number(s.service_id),
      s.service_name || null,
      Number(s.quantity || 1),
      Number(s.price || 0),
    ]);

    await conn.query(itemsSql, [itemsValues]);

    await conn.commit();
    return bookingId;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function getBookingItems(bookingId) {
  const [rows] = await pool.query(
    `SELECT booking_item_id, booking_id, service_id, service_name, quantity, price, created_at
     FROM booking_items
     WHERE booking_id = ?
     ORDER BY booking_item_id ASC`,
    [bookingId]
  );
  return rows;
}

async function getAllBookings() {
  const sql = `SELECT ${BOOKING_SELECT_FIELDS} ${BOOKING_JOIN_CLAUSE} ORDER BY b.created_at DESC`;
  const [rows] = await pool.query(sql);

  // attach items
  for (const b of rows) {
    b.items = await getBookingItems(b.booking_id);
  }
  return rows;
}

async function getBookingById(bookingId) {
  const sql = `SELECT ${BOOKING_SELECT_FIELDS} ${BOOKING_JOIN_CLAUSE} WHERE b.booking_id = ?`;
  const [rows] = await pool.query(sql, [bookingId]);
  if (!rows.length) return null;

  const booking = rows[0];
  booking.items = await getBookingItems(bookingId);
  return booking;
}

async function getBookingsByUserId(userId) {
  const sql = `SELECT ${BOOKING_SELECT_FIELDS} ${BOOKING_JOIN_CLAUSE} WHERE b.user_id = ? ORDER BY b.created_at DESC`;
  const [rows] = await pool.query(sql, [userId]);

  for (const b of rows) {
    b.items = await getBookingItems(b.booking_id);
  }
  return rows;
}

async function getBookingsByStoreId(storeId) {
  const sql = `SELECT ${BOOKING_SELECT_FIELDS} ${BOOKING_JOIN_CLAUSE} WHERE b.assigned_store_id = ? ORDER BY b.created_at DESC`;
  const [rows] = await pool.query(sql, [storeId]);

  for (const b of rows) {
    b.items = await getBookingItems(b.booking_id);
  }
  return rows;
}

async function searchBookings(criteria) {
  let whereClauses = [];
  let queryValues = [];
  let sql = `SELECT ${BOOKING_SELECT_FIELDS} ${BOOKING_JOIN_CLAUSE}`;

  if (criteria.booking_status) {
    whereClauses.push("b.booking_status = ?");
    queryValues.push(criteria.booking_status);
  }

  if (criteria.payment_status) {
    whereClauses.push("b.payment_status = ?");
    queryValues.push(criteria.payment_status);
  }

  if (criteria.from_date) {
    whereClauses.push("DATE(b.created_at) >= ?");
    queryValues.push(criteria.from_date);
  }

  if (criteria.to_date) {
    whereClauses.push("DATE(b.created_at) <= ?");
    queryValues.push(criteria.to_date);
  }

  if (criteria.user_id) {
    whereClauses.push("b.user_id = ?");
    queryValues.push(criteria.user_id);
  }

  if (criteria.store_id) {
    whereClauses.push("b.assigned_store_id = ?");
    queryValues.push(criteria.store_id);
  }

  if (criteria.q) {
    const keyword = `%${criteria.q}%`;
    whereClauses.push(`
      (b.bike_brand LIKE ? OR
       b.bike_model LIKE ? OR
       b.service_type LIKE ? OR
       b.issue_description LIKE ? OR
       u.name LIKE ?)
    `);
    queryValues.push(keyword, keyword, keyword, keyword, keyword);
  }

  if (whereClauses.length > 0) {
    sql += " WHERE " + whereClauses.join(" AND ");
  }

  sql += " ORDER BY b.created_at DESC";

  const [rows] = await pool.query(sql, queryValues);

  for (const b of rows) {
    b.items = await getBookingItems(b.booking_id);
  }
  return rows;
}

/**
 * Update booking status and/or assigned_store_id
 */
async function updateBookingStatus(bookingId, newStatus, assignedStoreId) {
  let setClauses = [];
  let queryValues = [];

  if (newStatus !== undefined) {
    setClauses.push("booking_status = ?");
    queryValues.push(newStatus);
  }

  if (assignedStoreId !== undefined) {
    setClauses.push("assigned_store_id = ?");
    queryValues.push(assignedStoreId);
  }

  if (setClauses.length === 0) return true;

  const sql = `UPDATE bookings SET ${setClauses.join(", ")} WHERE booking_id = ?`;
  queryValues.push(bookingId);

  const [result] = await pool.query(sql, queryValues);
  return result.affectedRows > 0;
}

module.exports = {
  fetchUserDetails,
  createBookingCashWithItems,
  getAllBookings,
  getBookingById,
  getBookingsByUserId,
  getBookingsByStoreId,
  searchBookings,
  updateBookingStatus,
  getBookingItems,
};
