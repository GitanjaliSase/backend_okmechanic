const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const uploadServiceImage = require('../middleware/serviceUpload');

// Service Routes
router.post('/add', uploadServiceImage.single('image'), serviceController.addNewService);
router.put('/update/:id', uploadServiceImage.single('image'),serviceController.editService);
router.get('/active', serviceController.getActiveServices);
router.get('/all', serviceController.getAllServices);
router.get('/search', serviceController.getServicesByModelAndBrand); 
router.get('/:id', serviceController.getServiceById);
router.put('/:id/status',serviceController.updateServiceStatus);
router.get('/filter', serviceController.getServicesByModelAndBrand);

module.exports = router;