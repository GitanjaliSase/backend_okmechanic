const express = require("express");
const multer = require("multer");
const path = require("path");
const brandController = require("../controllers/brandController");

const router = express.Router();

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/brands_img");
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});
const upload = multer({ storage });

// Routes
router.get("/all", brandController.getAllBrands);
router.post("/add", upload.single("logo"), brandController.addBrand);
router.put("/update/:id", upload.single("logo"), brandController.updateBrand);
router.delete("/:id", brandController.deleteBrand);

module.exports = router;
