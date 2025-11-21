const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    // Check in the Admins table
    const sqlAdminQuery = 'SELECT id, email, password FROM Admins WHERE email = ?';
    const [adminUser] = await db.execute(sqlAdminQuery, [email]);

    if (adminUser.length > 0) {
      if (password !== adminUser[0].password) {
        return res.status(401).json({ message: 'Invalid credentials.' });
      }
      const token = jwt.sign(
        { id: adminUser[0].id, type: 'admin' },
        process.env.JWT_SECRET || 'your_secret_key',
        { expiresIn: '6h' }
      );
      return res.status(200).json({
        message: 'Login successful.',
        token: token,
        user_type: 'admin'
      });
    }

    // If not found in Admins, check the StoreManagers table
    const sqlStoreManagerQuery = 'SELECT manager_id, store_id, email, password, status FROM StoreManagers WHERE email = ?';
    const [storeManager] = await db.execute(sqlStoreManagerQuery, [email]);

    if (storeManager.length > 0) {
      const isMatch = await bcrypt.compare(password, storeManager[0].password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid credentials.' });
      }
      if (storeManager[0].status !== 'Active') {
        return res.status(403).json({ message: 'Your account is inactive. Please contact the administrator.' });
      }

      const token = jwt.sign(
        { id: storeManager[0].manager_id, type: 'store_manager', store_id: storeManager[0].store_id },
        process.env.JWT_SECRET || 'your_secret_key',
        { expiresIn: '6h' }
      );
      return res.status(200).json({
        message: 'Login successful.',
        token: token,
        user_type: 'store_manager',
        store_id: storeManager[0].store_id
      });
    }

    // If no user is found in either table
    return res.status(404).json({ message: 'Invalid credentials.' });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error.', error: error.message });
  }
};