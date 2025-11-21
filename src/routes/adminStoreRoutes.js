const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminStoreController');
const uploadStoreImage = require('../middleware/uploadMiddleware');

router.post('/add', uploadStoreImage.single('image'), adminController.addNewStore);
router.get('/all', adminController.getAllStores);
router.get('/active', adminController.getActiveStores);
router.put('/:id/status', adminController.updateStoreStatus);
router.put('/edit/:id', uploadStoreImage.single('image'), adminController.editStore);
router.get('/count', adminController.getStoreCount);
router.get('/:id', adminController.getStoreById); 

module.exports = router;