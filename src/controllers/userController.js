const db = require('../config/db');
const jwt = require('jsonwebtoken');

// Endpoint 1: POST /api/user/send-otp
exports.sendOtpForRegistration = async (req, res) => {
  const { phone } = req.body;

  if (!phone) {
    return res.status(400).json({ message: 'Phone number is required.' });
  }

  try {
    // Check if the phone number is already registered
    const sqlCheckUser = 'SELECT phone FROM Users WHERE phone = ?';
    const [existingUsers] = await db.execute(sqlCheckUser, [phone]);

    if (existingUsers.length > 0) {
      return res.status(409).json({ message: 'This phone number is already registered.' });
    }

    // Generate and store OTP (defaulting to 1234 as per your request)
    const otp = '1234';
    const sqlInsertOtp = 'INSERT INTO otps (phone, otp) VALUES (?, ?) ON DUPLICATE KEY UPDATE otp = ?';
    await db.execute(sqlInsertOtp, [phone, otp, otp]);

    res.status(200).json({
      message: 'OTP sent successfully. Please proceed to verification.'
      // Note: In a production environment, you would not send the OTP in the response.
    });

  } catch (error) {
    console.error('Error in sendOtpForRegistration:', error);
    res.status(500).json({ message: 'Error sending OTP.', error: error.message });
  }
};

// Endpoint 2: POST /api/user/verify-otp
exports.verifyOtpAndRegister = async (req, res) => {
  const { name, phone, otp, alt_phone, email, address} = req.body;

  if (!name || !phone || !otp) {
    return res.status(400).json({ message: 'Name, phone, and OTP are required.' });
  }

  try {
    // Verify the OTP
    const sqlCheckOtp = 'SELECT otp FROM otps WHERE phone = ?';
    const [otpRecords] = await db.execute(sqlCheckOtp, [phone]);

    if (otpRecords.length === 0 || otpRecords[0].otp !== otp) {
      return res.status(401).json({ message: 'Invalid or expired OTP.' });
    }

    // Register the user
    const sqlInsertUser = 'INSERT INTO Users (name, phone, alt_phone, email, address) VALUES (?, ?, ?, ?, ?)';
    const [result] = await db.execute(sqlInsertUser, [name, phone, alt_phone, email, address]);

    // Clean up the temporary OTP record
    const sqlDeleteOtp = 'DELETE FROM otps WHERE phone = ?';
    await db.execute(sqlDeleteOtp, [phone]);
const [rows] = await db.execute(
      "SELECT user_id, name, phone, alt_phone, email, address FROM Users WHERE user_id = ?",
      [result.insertId]
    );
     const user = rows[0];
      const token = jwt.sign(
      { userId: user.user_id, phone: user.phone },
      process.env.JWT_SECRET || "your_secret_key",
      { expiresIn: "5h" }
    );

    res.status(201).json({
      message: 'Customer registered successfully.',
      token,
      user,
        });

  } catch (error) {
    console.error('Error in verifyOtpAndRegister:', error);
    // Handle specific MySQL errors like duplicate email or phone number
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'A user with this phone or email already exists.' });
    }
    res.status(500).json({ message: 'Error verifying OTP or registering user.', error: error.message });
  }
};



// src/controllers/user.controller.js
// ... (add this code to the existing file)


exports.verifyOtpAndLogin = async (req, res) => {
  const { phone, otp } = req.body;

  if (!phone || !otp) {
    return res.status(400).json({ message: 'Phone number and OTP are required.' });
  }

  try {
    // 1. Verify the OTP
    const sqlCheckOtp = 'SELECT otp FROM otps WHERE phone = ?';
    const [otpRecords] = await db.execute(sqlCheckOtp, [phone]);

    if (otpRecords.length === 0 || otpRecords[0].otp !== otp) {
      return res.status(401).json({ message: 'Invalid or expired OTP.' });
    }

    // 2. Get the user's data from the Users table
    const sqlGetUser = 'SELECT user_id, name, phone FROM Users WHERE phone = ?';
    const [user] = await db.execute(sqlGetUser, [phone]);


      const [users] = await db.execute(
      "SELECT user_id, name, phone, alt_phone, email, address FROM Users WHERE phone = ?",
      [phone]
    );
    if (users.length === 0) return res.status(404).json({ message: "User not found. Please register first." });

    const userData = users[0];
    // 3. Clean up the temporary OTP record
    const sqlDeleteOtp = 'DELETE FROM otps WHERE phone = ?';
    await db.execute(sqlDeleteOtp, [phone]);

    // 4. Generate a JWT token for the session
    const token = jwt.sign(
      { userId: user[0].user_id, phone: user[0].phone },
      process.env.JWT_SECRET || 'your_secret_key',
      { expiresIn: '5h' }
    );

    res.status(200).json({
      message: 'Login successful.',
      token: token,
      user:userData,
    });

  } catch (error) {
    console.error('Error in verifyOtpAndLogin:', error);
    res.status(500).json({ message: 'Error verifying OTP or logging in.', error: error.message });
  }
};




exports.sendOtpForLogin = async (req, res) => {
  const { phone } = req.body;

  if (!phone) {
    return res.status(400).json({ message: 'Phone number is required.' });
  }

  try {
    // 1. Check if the user exists in the Users table
    const sqlCheckUser = 'SELECT phone FROM Users WHERE phone = ?';
    const [existingUsers] = await db.execute(sqlCheckUser, [phone]);

    if (existingUsers.length === 0) {
      return res.status(404).json({ message: 'User not found. Please register first.' });
    }

    // 2. If the user exists, generate and store OTP (default to 1234)
    const otp = '1234'; 
    const sqlInsertOtp = 'INSERT INTO otps (phone, otp) VALUES (?, ?) ON DUPLICATE KEY UPDATE otp = ?';
    await db.execute(sqlInsertOtp, [phone, otp, otp]);

    res.status(200).json({
      message: 'OTP sent successfully. Please proceed to verify.'
    });

  } catch (error) {
    console.error('Error in sendOtpForLogin:', error);
    res.status(500).json({ message: 'Error sending OTP.', error: error.message });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const sqlQuery = 'SELECT user_id, name, phone, email, address FROM Users';
    const [users] = await db.execute(sqlQuery);
    res.status(200).json(users);
  } catch (error) {
    console.error('Error fetching all users:', error);
    res.status(500).json({ message: 'Error fetching users.', error: error.message });
  }
};

exports.getUserById = async (req, res) => {
  const { id } = req.params;

  try {
    const sqlQuery = 'SELECT user_id, name, phone, email, address FROM Users WHERE user_id = ?';
    const [user] = await db.execute(sqlQuery, [id]);

    if (user.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.status(200).json(user[0]);
  } catch (error) {
    console.error('Error fetching user by ID:', error);
    res.status(500).json({ message: 'Error fetching user.', error: error.message });
  }
};


// src/controllers/user.controller.js
// ... (add this code to the existing file)

exports.updateUserStatus = async (req, res) => {
  const { id } = req.params;
  const { user_status } = req.body;

  if (!user_status || (user_status !== 'active' && user_status !== 'inactive')) {
    return res.status(400).json({ message: 'Invalid status provided. Status must be "active" or "inactive".' });
  }

  try {
    const sqlQuery = 'UPDATE Users SET user_status = ? WHERE user_id = ?';
    const [result] = await db.execute(sqlQuery, [user_status, id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.status(200).json({ message: 'User status updated successfully.' });
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({ message: 'Error updating user status.', error: error.message });
  }
};





// GET /api/auth/profile
exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [rows] = await db.execute(
      "SELECT user_id, name, phone, alt_phone AS alternateNumber, email, address FROM Users WHERE user_id = ?",
      [userId]
    );

    if (!rows.length) return res.status(404).json({ message: "User not found" });

    return res.status(200).json({ success: true, data: rows[0] });
  } catch (err) {
    return res.status(500).json({ message: "Failed to load profile", error: err.message });
  }
};

// PUT /api/auth/profile
exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { name, address, alternateNumber} = req.body;

    await db.execute(
      "UPDATE Users SET name=?, address=?, alt_phone=? WHERE user_id=?",
      [
        name ?? null,
        address ?? null,
        alternateNumber ?? null,
        userId,
      ]
    );

    const [rows] = await db.execute(
      "SELECT user_id, name, phone, alt_phone AS alternateNumber, email, address FROM Users WHERE user_id = ?",
      [userId]
    );

    return res.status(200).json({ success: true, data: rows[0] });
  } catch (err) {
    return res.status(500).json({ message: "Failed to update profile", error: err.message });
  }
};
