const pool = require('../config/db');

async function findUserByPhone(phone) {
  const [rows] = await pool.query('SELECT * FROM Users WHERE phone = ?', [phone]);
  return rows[0];
}

async function createUser({ name, phone, email, address }) {
  const [result] = await pool.query(
    `INSERT INTO Users (name, phone, email, address) VALUES (?, ?, ?, ?)`,
    [name, phone, email, address]
  );
  return result.insertId;
}

module.exports = {
  findUserByPhone,
  createUser,
};
