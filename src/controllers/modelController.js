const db = require("../config/db");

const safeParseInt = (value) => {
  const num = parseInt(value, 10);
  return isNaN(num) ? null : num;
};

exports.getAllModels = async (req, res) => {
    try {
        const page = safeParseInt(req.query.page) || 0;
        const size = safeParseInt(req.query.size) || 10;
        const offset = page * size;
        const sortBy = req.query.sortBy || "model_id";
        const sortDir = req.query.sortDirection === "ASC" ? "ASC" : "DESC";

        const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM models`);
        
        // Removed category_id and JOIN to categories table (c)
        const [rows] = await db.query(
            `SELECT m.model_id as id,
                    m.model_name,
                    m.brand_id,
                    b.brand_name
            FROM models m
            JOIN brands b ON m.brand_id = b.brand_id
            ORDER BY ${sortBy} ${sortDir}
            LIMIT ? OFFSET ?`,
            [size, offset]
        );

        res.json({
            content: rows,
            totalElements: total,
            totalPages: Math.ceil(total / size),
            number: page,
        });
    } catch (err) {
        console.error('Error fetching all models:', err);
        res.status(500).json({ error: err.message });
    }
};


exports.addModel = async (req, res) => {
    try {
        const { brand_id, model_name } = req.body;
        // category_id removed from destructuring
        
        // Input validation (category_id removed)
        if (!brand_id || !model_name) {
            return res.status(400).json({
                message: "Brand ID and Model Name are required."
            });
        }

        const trimmedModelName = model_name.trim();
        
        if (!trimmedModelName) {
            return res.status(400).json({
                message: "Model name cannot be empty."
            });
        }

        // Check for existing model (category_id removed from WHERE clause)
        const [existing] = await db.query(
            `SELECT * FROM models 
             WHERE brand_id = ? AND LOWER(TRIM(model_name)) = LOWER(?) 
             LIMIT 1`,
            [brand_id, trimmedModelName]
        );

        if (existing.length > 0) {
            // Error message updated
            return res.status(409).json({
                message: `Model "${trimmedModelName}" already exists under this brand.`,
            });
        }

        // Insert new model (category_id removed from INSERT)
        const [result] = await db.query(
            `INSERT INTO models (brand_id, model_name)
             VALUES (?, ?)`,
            [brand_id, trimmedModelName]
        );

        // Return consistent data types (category_id removed)
        res.status(201).json({
            id: result.insertId,
            model_id: result.insertId,
            brand_id: safeParseInt(brand_id),
            model_name: trimmedModelName,
        });

    } catch (err) {
        console.error('Error adding model:', err);
        
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: "This model already exists under the selected brand."
            });
        }
        
        res.status(500).json({ 
            message: "Internal server error",
            error: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
};

exports.updateModel = async (req, res) => {
    try {
        const id = req.params.id;
        const { brand_id, model_name } = req.body;
        
        if (!brand_id || !model_name) {
            return res.status(400).json({
                message: "Brand ID and Model Name are required."
            });
        }

        const trimmedModelName = model_name.trim();
        
        if (!trimmedModelName) {
            return res.status(400).json({
                message: "Model name cannot be empty."
            });
        }

        const [existing] = await db.query(
            `SELECT * FROM models 
             WHERE brand_id = ? AND LOWER(TRIM(model_name)) = LOWER(?) 
             AND model_id != ? 
             LIMIT 1`,
            [brand_id, trimmedModelName, id]
        );

        if (existing.length > 0) {
            // Error message updated
            return res.status(409).json({
                message: `Model "${trimmedModelName}" already exists under this brand.`,
            });
        }
        
        const [result] = await db.query(
            `UPDATE models
             SET brand_id=?, model_name=?
             WHERE model_id=?`,
            [brand_id, trimmedModelName, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Model not found."
            });
        }

        // Return updated model data (category_id removed)
        res.json({ 
            id: safeParseInt(id),
            model_id: safeParseInt(id),
            brand_id: safeParseInt(brand_id), 
            model_name: trimmedModelName 
        });

    } catch (err) {
        console.error('Error updating model:', err);
        
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: "This model already exists under the selected brand."
            });
        }
        
        res.status(500).json({ 
            message: "Internal server error",
            error: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
};

exports.deleteModel = async (req, res) => {
    try {
        const id = req.params.id;
        const [result] = await db.query(`DELETE FROM models WHERE model_id=?`, [id]);
        
        if (result.affectedRows === 0) {
             return res.status(404).json({ message: "Model not found." });
        }
        res.sendStatus(204);
    } catch (err) {
        console.error('Error deleting model:', err);
        res.status(500).json({ error: err.message });
    }
};


exports.getModelsByBrand = async (req, res) => {
    const brandId = safeParseInt(req.params.brandId);

    if (!brandId) return res.status(400).json({ message: "Brand ID required" });

    try {
        const [models] = await db.query(
            "SELECT model_id, model_name FROM models WHERE brand_id = ?",
            [brandId]
        );
        res.json(models);
    } catch (err) {
        console.error("Error fetching models by brand:", err);
        res.status(500).json({ message: "Server error" });
    }
};