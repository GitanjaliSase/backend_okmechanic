const db = require('../config/db');

// Add New Store
const fs = require('fs'); // Import the file system module for deleting files

// Add New Store
exports.addNewStore = async (req, res) => {
  const { name, contact, address } = req.body;
  const image = req.file ? req.file.path : null;

  // Check if required fields are provided
  if (!name || !contact || !address) {
    // If a file was uploaded but a required field is missing, delete the file
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    return res.status(400).json({ message: 'Store name, contact, and address are required.' });
  }

  const sqlQuery = 'INSERT INTO Stores (name, contact, address, image) VALUES (?, ?, ?, ?)';
  try {
    const [result] = await db.execute(sqlQuery, [name, contact, address, image]);
    res.status(201).json({
      message: 'Store added successfully.',
      storeId: result.insertId,
      imagePath: image
    });
  } catch (error) {
    console.error('Error adding new store:', error);
    // If a database error occurs after the file has been uploaded, delete the file
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Error adding new store.', error: error.message });
  }
};

// Get All Stores
exports.getAllStores = async (req, res) => {
  try {
    const sqlQuery = 'SELECT * FROM Stores';
    const [stores] = await db.execute(sqlQuery);
    res.status(200).json(stores);
  } catch (error) {
    console.error('Error fetching all stores:', error);
    res.status(500).json({ message: 'Error fetching stores.', error: error.message });
  }
};

// Get Active Stores
exports.getActiveStores = async (req, res) => {
  try {
    const sqlQuery = 'SELECT * FROM Stores WHERE store_status = "active"';
    const [activeStores] = await db.execute(sqlQuery);
    res.status(200).json(activeStores);
  } catch (error) {
    console.error('Error fetching active stores:', error);
    res.status(500).json({ message: 'Error fetching active stores.', error: error.message });
  }
};

// Update Store Status
exports.updateStoreStatus = async (req, res) => {
  const { id } = req.params;
  const { store_status } = req.body;

  if (!store_status || (store_status !== 'active' && store_status !== 'inactive')) {
    return res.status(400).json({ message: 'Invalid status provided. Status must be "active" or "inactive".' });
  }

  try {
    const sqlQuery = 'UPDATE Stores SET store_status = ? WHERE store_id = ?';
    const [result] = await db.execute(sqlQuery, [store_status, id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Store not found.' });
    }

    res.status(200).json({ message: 'Store status updated successfully.' });
  } catch (error) {
    console.error('Error updating store status:', error);
    res.status(500).json({ message: 'Error updating store status.', error: error.message });
  }
};


exports.editStore = async (req, res) => {
  const { id } = req.params;
  const { name, contact, address } = req.body;
  if (!name || !contact || !address) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(400).json({ message: 'Store name, contact, and address are required.' });
  }
   const [currentStore] = await db.execute('SELECT image FROM Stores WHERE store_id = ?', [id]);
   
   const image = req.file ? req.file.path : currentStore[0].image;
  const sqlQuery = 'UPDATE Stores SET name = ?, contact = ?, address = ?, image = ? WHERE store_id = ?';
  try {
    const [result] = await db.execute(sqlQuery, [name, contact, address, image, id]);
    if (result.affectedRows === 0) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ message: 'Store not found.' });
    }
    res.status(200).json({ message: 'Store updated successfully.', imagePath: image });
  } catch (error) {
    console.error('Error editing store:', error);
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: 'Error editing store.', error: error.message });
  }
};


exports.getStoreCount = async (req, res) => {
  const sqlQuery = 'SELECT COUNT(*) AS total_stores FROM Stores';
  try {
    const [result] = await db.execute(sqlQuery);
    res.status(200).json({ total_stores: result[0].total_stores });
  } catch (error) {
    console.error('Error fetching store count:', error);
    res.status(500).json({ message: 'Error fetching store count.', error: error.message });
  }
};



exports.getStoreById = async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ message: 'Store ID is required.' });
  }

  const sqlQuery = 'SELECT * FROM Stores WHERE store_id = ?';
  try {
    const [store] = await db.execute(sqlQuery, [id]);

    if (store.length === 0) {
      return res.status(404).json({ message: 'Store not found.' });
    }

    res.status(200).json(store[0]);
  } catch (error) {
    console.error('Error fetching store by ID:', error);
    res.status(500).json({ message: 'Error fetching store.', error: error.message });
  }
};