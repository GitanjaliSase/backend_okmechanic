const db = require('../config/db');
const bcrypt = require('bcryptjs');


// Add New Store Manager
exports.addNewStoreManager = async (req, res) => {
  const { store_id, name, email, password, status, contact } = req.body;

  if (!store_id || !name || !email || !password || !contact) {
    return res.status(400).json({ message: 'Store ID, name, email, password, and contact are required.' });
  }

  const sqlCheckExistingManager = 'SELECT status FROM StoreManagers WHERE store_id = ?';
  const sqlCheckAdmin = 'SELECT email FROM Admins WHERE email = ?'; 
  const sqlCheckManagerEmail = 'SELECT email FROM StoreManagers WHERE email = ?';
  const sqlCheckManagerContact = 'SELECT contact FROM StoreManagers WHERE contact = ?';
  const sqlInsertManager = 'INSERT INTO StoreManagers (store_id, name, email, password, status, contact) VALUES (?, ?, ?, ?, ?, ?)';

  try {
    // 1. Check if the store already has an active manager
    const [existingManager] = await db.execute(sqlCheckExistingManager, [store_id]);
    if (existingManager.length > 0 && existingManager[0].status === 'Active') {
      return res.status(409).json({ message: 'This store already has an active manager assigned.' });
    }

    // 2. Check if the email and password match an existing admin
    const [adminUser] = await db.execute(sqlCheckAdmin, [email]);
    if (adminUser.length > 0) {
      return res.status(409).json({ message: 'This email is already registered as an Admin.' });
    }
    // 3. Check for unique email in StoreManagers table
    const [emailExists] = await db.execute(sqlCheckManagerEmail, [email]);
    if (emailExists.length > 0) {
      return res.status(409).json({ message: 'A store manager with this email already exists.' });
    }

    // 4. Check for unique contact in StoreManagers table
    const [contactExists] = await db.execute(sqlCheckManagerContact, [contact]);
    if (contactExists.length > 0) {
      return res.status(409).json({ message: 'A store manager with this contact number already exists.' });
    }

    // 5. If all checks pass, proceed with insertion
    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await db.execute(sqlInsertManager, [store_id, name, email, hashedPassword, status, contact]);


    res.status(201).json({
      message: 'Store manager added successfully.',
      managerId: result.insertId
    });
  } catch (error) {
    console.error('Error adding new store manager:', error);
    res.status(500).json({ message: 'Error adding new store manager.', error: error.message });
  }
};
// Edit Store Manager Details
exports.editStoreManager = async (req, res) => {
  const { id } = req.params;
  const { name, email, password, store_id, contact } = req.body;

  if (!name || !email || !password || !store_id || !contact) {
    return res.status(400).json({ message: 'All fields are required.' });
  }

  const sqlCheckEmail = 'SELECT email FROM StoreManagers WHERE email = ? AND manager_id != ?';
  const sqlCheckContact = 'SELECT contact FROM StoreManagers WHERE contact = ? AND manager_id != ?';
  const sqlUpdateManager = 'UPDATE StoreManagers SET name = ?, email = ?, password = ?, store_id = ?, contact = ? WHERE manager_id = ?';
  
  try {
    const [emailExists] = await db.execute(sqlCheckEmail, [email, id]);
    if (emailExists.length > 0) {
      return res.status(409).json({ message: 'This email is already in use by another store manager.' });
    }

    const [contactExists] = await db.execute(sqlCheckContact, [contact, id]);
    if (contactExists.length > 0) {
      return res.status(409).json({ message: 'This contact number is already in use by another store manager.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await db.execute(sqlUpdateManager, [name, email, hashedPassword, store_id, contact, id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Store manager not found.' });
    }
    res.status(200).json({ message: 'Store manager updated successfully.' });
  } catch (error) {
    console.error('Error editing store manager:', error);
    res.status(500).json({ message: 'Error editing store manager.', error: error.message });
  }
};
// Update Store Manager Status
exports.updateStoreManagerStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status || (status !== 'Active' && status !== 'Inactive')) {
    return res.status(400).json({ message: 'Invalid status provided. Status must be "Active" or "Inactive".' });
  }

  const sqlQuery = 'UPDATE StoreManagers SET status = ? WHERE manager_id = ?';
  try {
    const [result] = await db.execute(sqlQuery, [status, id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Store manager not found.' });
    }
    res.status(200).json({ message: 'Store manager status updated successfully.' });
  } catch (error) {
    console.error('Error updating store manager status:', error);
    res.status(500).json({ message: 'Error updating store manager status.', error: error.message });
  }
};


// Get All Store Managers
exports.getAllStoreManagers = async (req, res) => {
  const sqlQuery = 'SELECT sm.*, s.name AS store_name FROM StoreManagers sm JOIN Stores s ON sm.store_id = s.store_id';
  try {
    const [managers] = await db.execute(sqlQuery);
    res.status(200).json(managers);
  } catch (error) {
    console.error('Error fetching all store managers:', error);
    res.status(500).json({ message: 'Error fetching store managers.', error: error.message });
  }
};

// Get Active Store Managers
exports.getActiveStoreManagers = async (req, res) => {
  const sqlQuery = 'SELECT sm.manager_id, sm.name, sm.email, sm.store_id, sm.contact, s.name AS store_name FROM StoreManagers sm JOIN Stores s ON sm.store_id = s.store_id WHERE sm.status = "Active"'; // Add contact to select statement
  try {
    const [managers] = await db.execute(sqlQuery);
    res.status(200).json(managers);
  } catch (error) {
    console.error('Error fetching active store managers:', error);
    res.status(500).json({ message: 'Error fetching active store managers.', error: error.message });
  }
};

// Get Store Manager by ID
exports.getStoreManagerById = async (req, res) => {
  const { id } = req.params;

  const sqlQuery = 'SELECT sm.*, s.name AS store_name FROM StoreManagers sm JOIN Stores s ON sm.store_id = s.store_id WHERE sm.manager_id = ?';
  try {
    const [manager] = await db.execute(sqlQuery, [id]);
    if (manager.length === 0) {
      return res.status(404).json({ message: 'Store manager not found.' });
    }
    res.status(200).json(manager[0]);
  } catch (error) {
    console.error('Error fetching store manager by ID:', error);
    res.status(500).json({ message: 'Error fetching store manager.', error: error.message });
  }
};