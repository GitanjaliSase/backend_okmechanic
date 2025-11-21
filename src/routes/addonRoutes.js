// routes/addonRoutes.js

const express = require('express');
const router = express.Router();
const addonController = require('../controllers/addonController');
const { upload } = require('../middleware/upload'); 

router.post('/', upload.array('service_files', 5), addonController.addService); 
router.patch('/:addonId', upload.array('service_files', 5), addonController.updateService);
router.delete('/:addonId', addonController.deleteService);
router.get('/booking/:bookingId', addonController.getServicesByBookingId);

module.exports = router;