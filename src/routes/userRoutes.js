const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require("../middleware/authMiddleware");

router.post('/register/send-otp', userController.sendOtpForRegistration);
router.post('/register/verify-otp', userController.verifyOtpAndRegister);
router.post('/login-send-otp', userController.sendOtpForLogin);
router.post('/login-verify-otp', userController.verifyOtpAndLogin);
router.get("/profile", authMiddleware, userController.getProfile);
router.put("/profile", authMiddleware, userController.updateProfile);
router.get('/all', userController.getAllUsers);
router.get('/:id', userController.getUserById);
router.put('/:id/status', userController.updateUserStatus);

module.exports = router;
