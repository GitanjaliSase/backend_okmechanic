const express = require('express');
const router = express.Router();
const adminController = require('../controllers/storeManagerController');

router.post('/add', adminController.addNewStoreManager);
router.put('/:id/status', adminController.updateStoreManagerStatus);
router.put('/edit/:id', adminController.editStoreManager);
router.get('/all', adminController.getAllStoreManagers);
router.get('/active', adminController.getActiveStoreManagers);
router.get('/:id', adminController.getStoreManagerById);

module.exports = router;
