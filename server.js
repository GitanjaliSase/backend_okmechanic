
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

const userRoutes = require('./src/routes/userRoutes');
const adminStoreRoutes=require('./src/routes/adminStoreRoutes');
const adminStoreManagerRoutes=require("./src/routes/storeManagerRoutes");
const authRoutes = require('./src/routes/authRoutes'); 
const adminserviceRoutes=require('./src/routes/servicesRoutes');
const brandRoutes = require("./src/routes/brandRoutes");
const modelRoutes = require("./src/routes/modelRoutes");
const bookingRoutes=require("./src/routes/bookingRoutes");
const addonRoutes=require("./src/routes/addonRoutes");
dotenv.config();

const app = express();
const PORT = process.env.PORT;

// ===== CORS FIX (ADD THESE 3 LINES) =====
const allowedOrigins = ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:5174', 'http://127.0.0.1:5173', 'http://127.0.0.1:3000'];
app.use(cors({ origin: allowedOrigins, credentials: true }));
// app.options('*', cors());

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use(express.json());
app.use('/api/user', userRoutes);
app.use('/api/admin/store',adminStoreRoutes);
app.use('/api/admin/store-manager',adminStoreManagerRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin/service',adminserviceRoutes);
app.use("/api/brand", brandRoutes);
app.use("/api/model", modelRoutes);
app.use('/api/booking', bookingRoutes); 
app.use('/api/addons', addonRoutes); 
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});