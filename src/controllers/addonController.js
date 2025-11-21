// controllers/addonController.js

const addonModel = require('../models/addonModel');
const { cleanupFiles } = require('../middleware/upload'); // 🚨 Import cleanup utility
const fs = require('fs'); // Node.js File System module

const validateImagePaths = (images) => {
    if (!Array.isArray(images)) return false;
    for (const path of images) {
        if (typeof path !== 'string' || !path.startsWith('uploads/services/')) {
            return false;
        }
    }
    return true;
};

// Helper to parse image JSON from DB results (for retrieval)
// controller helper
const formatAddOnResult = (service) => {
    try {
        // This still correctly parses the JSON string stored in the TEXT column
        service.service_images = service.service_images ? JSON.parse(service.service_images) : [];
    } catch (e) {
        service.service_images = []; 
    }
    return service;
};
/**
 * POST /api/addons/
 * Handles file upload, price fetching, and record creation.
 */
exports.addService = async (req, res) => {
    // Text fields are in req.body; files are in req.files (handled by Multer middleware)
    let data = req.body;
    let uploadedFiles = req.files; 
    
    // 1. Process Uploaded Files and Generate Paths
    const imagePaths = [];
    if (uploadedFiles && uploadedFiles.length > 0) {
        for (const file of uploadedFiles) {
            // Construct the path exactly as required for validation and database
            imagePaths.push(`uploads/services/${file.filename}`);
        }
    }
    // Set the service_images array for the model
    data.service_images = imagePaths; 

    // 2. Basic Validation
    if (!data.booking_id || !data.quantity || isNaN(data.booking_id) || isNaN(data.quantity)) {
        cleanupFiles(uploadedFiles); // Clean up files on immediate validation error
        return res.status(400).json({ success: false, message: "Missing mandatory fields: booking_id, quantity." });
    }
    
    // 3. Determine Service Type and Price Source
    if (data.service_id) {
        // SCENARIO 1: PREDEFINED SERVICE (Fetch Name and Price from services table)
        if (isNaN(data.service_id)) {
            cleanupFiles(uploadedFiles);
            return res.status(400).json({ success: false, message: "service_id must be a number." });
        }
        
        try {
            const serviceDetails = await addonModel.getServiceDetailsById(data.service_id);
            // Overwrite user-supplied name/price with database values
            data.service_name = serviceDetails.name;
            data.unit_price = serviceDetails.price; 
        } catch (error) {
            cleanupFiles(uploadedFiles); // Clean up if price fetch fails
            return res.status(404).json({ success: false, message: `Predefined service ID ${data.service_id} not found.` });
        }
    } else {
        // SCENARIO 2: CUSTOM SERVICE
        if (!data.service_name || !data.unit_price || isNaN(data.unit_price)) {
             cleanupFiles(uploadedFiles);
             return res.status(400).json({ success: false, message: "For custom services, service_name and a numeric unit_price are required." });
        }
        data.service_id = null;
    }

    // 4. Image Path Validation (Final check on the generated/supplied array)
    if (data.service_images && !validateImagePaths(data.service_images)) {
        cleanupFiles(uploadedFiles); // Clean up if generated paths are somehow invalid
        return res.status(400).json({ success: false, message: "Invalid 'service_images' path format detected." });
    }

    try {
        const addonId = await addonModel.createAddOnService(data);
        return res.status(201).json({ 
            success: true, 
            message: "Add-On service successfully created and images saved.", 
            addon_id: addonId,
            service_name: data.service_name
        });
    } catch (error) {
        // 🚨 CRITICAL: Clean up saved files if DB insert fails
        cleanupFiles(uploadedFiles);
        console.error(`[Controller:AddOn] DB Error: ${error.message}`);
        return res.status(500).json({ success: false, message: "Failed to create add-on service due to database error." });
    }
};

/**
 * PATCH /api/addons/:addonId
 * Updates an existing service, potentially adding new images.
 */
exports.updateService = async (req, res) => {
    const addonId = req.params.addonId;
    const data = req.body;
    let uploadedFiles = req.files; 
    
    // 1. Process new uploaded files and generate paths
    const newImagePaths = [];
    if (uploadedFiles && uploadedFiles.length > 0) {
        for (const file of uploadedFiles) {
            newImagePaths.push(`uploads/services/${file.filename}`);
        }
    }
    
    // 2. Logic to handle existing vs. new images
    if (newImagePaths.length > 0) {
        // If the client sent an existing list of paths (in data.service_images as a string)
        // AND new files, we typically merge the lists.
        try {
             // NOTE: req.body fields (like service_images) may be strings if form-data is used
             let existingImages = JSON.parse(data.service_images || '[]'); 
             data.service_images = [...existingImages, ...newImagePaths];
        } catch (e) {
            // Handle case where client sent invalid JSON for existing images
            data.service_images = newImagePaths;
        }
    } else if (data.service_images && typeof data.service_images === 'string') {
         // If no new files but client sent paths as string, ensure it's parsed for the model
         data.service_images = JSON.parse(data.service_images);
    }
    
    // 3. Validation
    if (!addonId || isNaN(addonId)) { return res.status(400).json({ success: false, message: "Invalid Add-On ID." }); }
    if (Object.keys(data).length === 0) { return res.status(400).json({ success: false, message: "No data provided for update." }); }
    
    // Validate final image array structure and paths
    if (data.service_images !== undefined && !validateImagePaths(data.service_images)) {
        cleanupFiles(uploadedFiles);
        return res.status(400).json({ success: false, message: "Invalid 'service_images' format or paths." });
    }

    try {
        const updated = await addonModel.updateAddOnService(addonId, data);
        if (updated) {
            // Success: No cleanup needed
            return res.status(200).json({ success: true, message: `Add-On ${addonId} updated successfully.` });
        } else {
            cleanupFiles(uploadedFiles); // Cleanup if update fails (e.g., addonId not found)
            return res.status(404).json({ success: false, message: `Add-On ${addonId} not found or no changes made.` });
        }
    } catch (error) {
        cleanupFiles(uploadedFiles); // Clean up on DB error
        return res.status(500).json({ success: false, message: "Failed to update add-on service." });
    }
};

/**
 * DELETE /api/addons/:addonId
 * Deletes a service and its associated images (requires separate model/file deletion logic).
 */
exports.deleteService = async (req, res) => {
    const addonId = req.params.addonId;
    if (!addonId || isNaN(addonId)) { return res.status(400).json({ success: false, message: "Invalid Add-On ID." }); }

    try {
        // NOTE: A robust delete would first retrieve the record to get image paths, 
        // then delete the files (fs.unlinkSync), and then delete the DB record.
        const deleted = await addonModel.deleteAddOnService(addonId); 
        
        if (deleted) {
            return res.status(200).json({ success: true, message: `Add-On ${addonId} deleted successfully.` });
        } else {
            return res.status(404).json({ success: false, message: `Add-On ${addonId} not found.` });
        }
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to delete add-on service." });
    }
};

/**
 * GET /api/addons/booking/:bookingId
 */
exports.getServicesByBookingId = async (req, res) => {
    const bookingId = req.params.bookingId;
    if (!bookingId || isNaN(bookingId)) { return res.status(400).json({ success: false, message: "Invalid Booking ID." }); }

    try {
        const services = await addonModel.getAddOnsByBookingId(bookingId);
        
        // Convert the stored JSON string back to an array for client use
        const formattedServices = services.map(formatAddOnResult); 
        
        return res.status(200).json({
            success: true,
            count: formattedServices.length,
            data: formattedServices
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve add-on services." });
    }
};