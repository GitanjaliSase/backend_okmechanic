// middleware/upload.js

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Define the absolute path for uploads
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'services');

// Ensure the upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// 1. Configure Disk Storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
        // Create a unique filename based on addon/booking, timestamp, and extension
        const ext = path.extname(file.originalname);
        // Note: req.body is generally available here after Multer starts processing
        const baseName = req.body.booking_id || 'addon'; 
        const uniqueName = `${baseName}-${Date.now()}-${Math.round(Math.random() * 1E9)}${ext}`;
        cb(null, uniqueName);
    }
});

// 2. Export the Multer instance configured to handle array of files
const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 } // Optional: Limit file size to 5MB
});

// 3. Helper to clean up files upon database failure (used in the controller)
const cleanupFiles = (files) => {
    if (files) {
        files.forEach(file => {
            try {
                fs.unlinkSync(file.path);
            } catch (err) {
                console.error(`Could not delete file: ${file.path}`, err);
            }
        });
    }
};

module.exports = {
    upload,
    cleanupFiles,
};