const db = require('../config/db');
const fs = require('fs'); 

// 1. Add New Service
exports.addNewService = async (req, res) => {
  const { type, name, price, brand_id, model_id } = req.body;
  const image = req.file ? req.file.path : null;

  if (!type || !name || !price || !brand_id || !model_id) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(400).json({ message: 'All required fields must be provided.' });
  }

  const sqlCheckDuplicate = `
    SELECT service_id FROM Services 
    WHERE type = ? AND name = ? AND brand_i+d = ? AND model_id = ?
  `;
  try {
    const [duplicateEntry] = await db.execute(sqlCheckDuplicate, [type, name, brand_id, model_id]);
    
    if (duplicateEntry.length > 0) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(409).json({ message: 'A service with this name already exists for the selected type, brand, and model combination.' });
    }

    const sqlQuery = 'INSERT INTO Services (type, name, price, service_image, brand_id, model_id) VALUES (?, ?, ?, ?, ?, ?)';
    const [result] = await db.execute(sqlQuery, [type, name, price, image, brand_id, model_id]);
    
    res.status(201).json({ 
      message: 'Service added successfully.', 
      serviceId: result.insertId, 
      imagePath: image 
    });
  } catch (error) {
    console.error('Error adding new service:', error);
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: 'Error adding new service.', error: error.message });
  }
};

// 2. Edit Service
exports.editService = async (req, res) => {
  const { id } = req.params;
  const { type, name, price,  brand_id, model_id } = req.body;
  const image = req.file ? req.file.path : null;

  if (!type || !name || !price || !brand_id || !model_id) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(400).json({ message: 'All required fields must be provided for update.' });
  }

  // VALIDATION: Check for duplicate service entry (excluding current service ID)
  const sqlCheckDuplicate = `
    SELECT service_id FROM Services 
    WHERE type = ? AND name = ?  AND brand_id = ? AND model_id = ? AND service_id != ?
  `;
  try {
    const [duplicateEntry] = await db.execute(sqlCheckDuplicate, [type, name, brand_id, model_id, id]);
    
    if (duplicateEntry.length > 0) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(409).json({ message: 'This service combination already exists for another service.' });
    }

    // const sqlQuery = 'UPDATE Services SET type = ?, name = ?, price = ?, service_image = ?, brand_id = ?, model_id = ? WHERE service_id = ?';
    // const [result] = await db.execute(sqlQuery, [type, name, price, image, brand_id, model_id, id]);
    
      let sqlQuery, params;
    if (image) {
      // Update with new image
      sqlQuery = 'UPDATE Services SET type = ?, name = ?, price = ?, service_image = ?, brand_id = ?, model_id = ? WHERE service_id = ?';
      params = [type, name, price, image, brand_id, model_id, id];
    } else {
      // Do not touch service_image field
      sqlQuery = 'UPDATE Services SET type = ?, name = ?, price = ?, brand_id = ?, model_id = ? WHERE service_id = ?';
      params = [type, name, price, brand_id, model_id, id];
    }

    const [result] = await db.execute(sqlQuery, params);

    if (result.affectedRows === 0) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ message: 'Service not found.' });
    }
    res.status(200).json({ message: 'Service updated successfully.', imagePath: image });
  } catch (error) {
    console.error('Error editing service:', error);
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: 'Error editing service.', error: error.message });
  }
};

// 3. Get All Services
exports.getAllServices = async (req, res) => {
  const sqlQuery = `
    SELECT 
      s.*, 
      b.brand_name, 
      m.model_name
    FROM Services s
    LEFT JOIN brands b ON s.brand_id = b.brand_id
    LEFT JOIN models m ON s.model_id = m.model_id
    ORDER BY s.created_at DESC
  `;
  try {
    const [services] = await db.execute(sqlQuery);
    res.status(200).json(services);
  } catch (error) {
    console.error('Error fetching all services:', error);
    res.status(500).json({ message: 'Error fetching all services.', error: error.message });
  }
};

// 4. Get Active Services (Used by Customer App)
exports.getActiveServices = async (req, res) => {
  const sqlQuery = `
    SELECT 
      s.*, 
      b.brand_name, 
      m.model_name
    FROM Services s
    LEFT JOIN brands b ON s.brand_id = b.brand_id
    LEFT JOIN models m ON s.model_id = m.model_id
    WHERE s.service_status = "active"
  `;
  try {
    const [activeServices] = await db.execute(sqlQuery);
    res.status(200).json(activeServices);
  } catch (error) {
    console.error('Error fetching active services:', error);
    res.status(500).json({ message: 'Error fetching active services.', error: error.message });
  }
};

// 5. Get Service by ID
exports.getServiceById = async (req, res) => {
  const { id } = req.params;
  const sqlQuery = `
    SELECT 
      s.*, 
      b.brand_name, 
      m.model_name
    FROM Services s
    LEFT JOIN brands b ON s.brand_id = b.brand_id
    LEFT JOIN models m ON s.model_id = m.model_id
    WHERE s.service_id = ?
  `;
  try {
    const [service] = await db.execute(sqlQuery, [id]);
    if (service.length === 0) {
      return res.status(404).json({ message: 'Service not found.' });
    }
    res.status(200).json(service[0]);
  } catch (error) {
    console.error('Error fetching service by ID:', error);
    res.status(500).json({ message: 'Error fetching service.', error: error.message });
  }
};

// 6. Update Service Status
exports.updateServiceStatus = async (req, res) => {
  const { id } = req.params;
  const { service_status } = req.body;
  if (!service_status || (service_status !== 'active' && service_status !== 'inactive')) {
    return res.status(400).json({ message: 'Invalid status provided. Status must be "active" or "inactive".' });
  }
  const sqlQuery = 'UPDATE Services SET service_status = ? WHERE service_id = ?';
  try {
    const [result] = await db.execute(sqlQuery, [service_status, id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Service not found.' });
    }
    res.status(200).json({ message: 'Service status updated successfully.' });
  } catch (error) {
    console.error('Error updating service status:', error);
    res.status(500).json({ message: 'Error updating service status.', error: error.message });
  }
};

// src/controllers/admin.controller.js

// exports.getServicesByModelAndBrand = async (req, res) => {
//   const { brand_id, model_id } = req.query;

//   if (!brand_id || !model_id) {
//     return res.status(400).json({ message: 'Both brand_id and model_id are required for this search.' });
//   }

//   const sqlQuery = `
//     SELECT 
//       s.service_id, 
//       s.type, 
//       s.name, 
//       s.price, 
//       s.service_image, 
//       s.service_status,
//       s.brand_id, 
//       s.model_id,
//       b.brand_name, 
//       m.model_name
//     FROM Services s
//     LEFT JOIN brands b ON s.brand_id = b.brand_id
//     LEFT JOIN models m ON s.model_id = m.model_id
//     WHERE s.brand_id = ? AND s.model_id = ? AND s.service_status = 'active'
//     ORDER BY s.service_id DESC
//   `;
  
//   try {
//     // This line uses the promise-based syntax (async/await)
//     // There is no callback function here.
//     const [services] = await db.execute(sqlQuery, [brand_id, model_id]);

//     if (services.length === 0) {
//       return res.status(200).json({ message: 'No active services found for the selected bike model.', services: [] });
//     }

//     res.status(200).json(services);
//   } catch (error) {
//     console.error('Error fetching services by brand/model:', error);
//     res.status(500).json({ message: 'Error retrieving services.', error: error.message });
//   }
// };

// exports.getServicesByModelAndBrand = async (req, res) => {
//   const { brand_id, model_id, type } = req.query; // ✅ Added type parameter

//   if (!brand_id || !model_id) {
//     return res.status(400).json({ message: 'Both brand_id and model_id are required for this search.' });
//   }

//   let sqlQuery = `
//     SELECT 
//       s.service_id, 
//       s.type, 
//       s.name, 
//       s.price, 
//       s.service_image, 
//       s.service_status,
//       s.brand_id, 
//       s.model_id,
//       b.brand_name, 
//       m.model_name
//     FROM Services s
//     LEFT JOIN brands b ON s.brand_id = b.brand_id
//     LEFT JOIN models m ON s.model_id = m.model_id
//     WHERE s.brand_id = ? AND s.model_id = ? AND s.service_status = 'active'
//   `;

//   const params = [brand_id, model_id];

//   // ✅ Add type filter if provided
//   if (type) {
//     sqlQuery += ` AND s.type = ?`;
//     params.push(type);
//   }

//   sqlQuery += ` ORDER BY s.service_id DESC`;
  
//   try {
//     const [services] = await db.execute(sqlQuery, params);

//     if (services.length === 0) {
//       return res.status(200).json({ message: 'No active services found for the selected bike model.', services: [] });
//     }

//     res.status(200).json(services);
//   } catch (error) {
//     console.error('Error fetching services by brand/model:', error);
//     res.status(500).json({ message: 'Error retrieving services.', error: error.message });
//   }
// };

exports.getServicesByModelAndBrand = async (req, res) => {
  const { brand_id, model_id, type } = req.query;

  console.log('🔍 ============ SERVICE SEARCH ============');
  console.log('📊 Search Params:', { brand_id, model_id, type });

  if (!brand_id || !model_id) {
    return res.status(400).json({ message: 'Both brand_id and model_id are required.' });
  }

  // ✅ FIXED: Use table aliases to avoid ambiguity
  let sqlQuery = `
    SELECT 
      s.service_id, 
      s.type, 
      s.name, 
      s.price, 
      s.service_image, 
      s.service_status,
      s.brand_id AS service_brand_id,
      s.model_id AS service_model_id,
      b.brand_id AS brand_id,
      b.brand_name, 
      m.model_id AS model_id,
      m.model_name
    FROM Services s
    LEFT JOIN brands b ON s.brand_id = b.brand_id
    LEFT JOIN models m ON s.model_id = m.model_id
    WHERE s.brand_id = ? AND s.model_id = ? AND s.service_status = 'active'
  `;

  const params = [brand_id, model_id];

  if (type) {
    sqlQuery += ` AND s.type = ?`;
    params.push(type);
  }

  sqlQuery += ` ORDER BY s.service_id DESC`;

  console.log('📝 Executing SQL with params:', params);
  
  try {
    const [services] = await db.execute(sqlQuery, params);
    
    console.log(`✅ Found ${services.length} services`);
    
    if (services.length > 0) {
      console.log('📊 Services:');
      services.forEach((s, i) => {
        console.log(`  ${i+1}. ${s.name} - ${s.brand_name} ${s.model_name} (${s.type}) - ₹${s.price}`);
      });
    } else {
      console.log('❌ No services found for Brand ID:', brand_id, 'Model ID:', model_id, 'Type:', type);
      
      // Debug: Show what brand/model combinations DO have services
      const [available] = await db.execute(`
        SELECT s.brand_id, b.brand_name, s.model_id, m.model_name, s.type, COUNT(*) as count 
        FROM services s 
        LEFT JOIN brands b ON s.brand_id = b.brand_id 
        LEFT JOIN models m ON s.model_id = m.model_id 
        WHERE s.service_status = 'active'
        GROUP BY s.brand_id, s.model_id, s.type
      `);
      
      console.log('📊 Available combinations:');
      available.forEach(a => {
        console.log(`  - Brand: ${a.brand_name} (${a.brand_id}), Model: ${a.model_name} (${a.model_id}), Type: ${a.type}, Count: ${a.count}`);
      });
    }

    if (services.length === 0) {
      return res.status(200).json({ 
        message: 'No active services found for the selected bike model.',
        services: [],
        searchedFor: { brand_id, model_id, type }
      });
    }

    res.status(200).json(services);
  } catch (error) {
    console.error('❌ Database Error:', error);
    res.status(500).json({ message: 'Error retrieving services.', error: error.message });
  }
};
