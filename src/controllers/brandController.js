// const db = require("../config/db"); // This is a promise pool
// const path = require("path");
// const fs = require("fs").promises; // Use promise-based fs

// exports.getAllBrands = async (req, res) => {
//   const page = parseInt(req.query.page) || 0;
//   const size = parseInt(req.query.size) || 10;
//   const offset = page * size;

//   try {
//     const [countResult] = await db.query("SELECT COUNT(*) AS total FROM brands");
//     const total = countResult[0].total;

//     const [rows] = await db.query(
//       "SELECT * FROM brands ORDER BY brand_id DESC LIMIT ?, ?",
//       [offset, size]
//     );

//     res.json({
//       content: rows.map(r => ({
//         id: r.brand_id,
//         name: r.brand_name,
//         logo: r.logo,
//         category_id: r.category_id, 
//       })),
//       totalElements: total,
//       totalPages: Math.ceil(total / size),
//       number: page,
//     });
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// };


// exports.addBrand = async (req, res) => {
//     const { brandName } = req.body; 
//     let logoPath = "";
    
//     console.log("Body:", req.body);
//     console.log("File:", req.file);
    
//     if (req.file) {
//         logoPath = `/uploads/brands_img/${req.file.filename}`;
//     }

//     try {
//         const [result] = await db.query(
//             "INSERT INTO brands (brand_name, logo) VALUES (?, ?)",
//             [brandName, logoPath] // category_id parameter removed
//         );

//         res.status(201).json({
//             id: result.insertId,
//             name: brandName,
//             logo: logoPath,
//         });
//     } catch (err) {
//         console.error("Error adding brand:", err);
//         res.status(500).json({ error: err.message });
//     }
// };

// exports.updateBrand = async (req, res) => {
//     const id = req.params.id;
//     const { brandName } = req.body; 

//     try {
//         if (req.file) {
//             const logoPath = `/uploads/brands_img/${req.file.filename}`;
//             await db.query(
//                 "UPDATE brands SET brand_name = ?, logo = ? WHERE brand_id = ?",
//                 [brandName, logoPath, id] // category_id parameter removed
//             );
//             res.json({ id, name: brandName, logo: logoPath });
//         } else {
//             await db.query(
//                 "UPDATE brands SET brand_name = ? WHERE brand_id = ?",
//                 [brandName, id] // category_id parameter removed
//             );
//             res.json({ id, name: brandName });
//         }
//     } catch (err) {
//         res.status(500).json({ error: err.message });
//     }
// };

// exports.deleteBrand = async (req, res) => {
//   const id = req.params.id;

//   try {
//     const [rows] = await db.query("SELECT logo FROM brands WHERE brand_id = ?", [id]);

//     if (rows.length && rows[0].logo) {
//       const logoFile = path.join(__dirname, "..", rows[0].logo);
//       try {
//         await fs.unlink(logoFile);
//       } catch (err) {
//         console.warn("Image delete failed:", err.message);
//       }
//     }

//     await db.query("DELETE FROM brands WHERE brand_id = ?", [id]);
//     res.sendStatus(204);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// };

const db = require("../config/db");
const path = require("path");
const fs = require("fs").promises;

// Get ALL brands without pagination
exports.getAllBrands = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT brand_id, brand_name, logo FROM brands ORDER BY brand_id DESC"
    );

    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.addBrand = async (req, res) => {
  const { brandName } = req.body;
  let logoPath = "";

  console.log("Body:", req.body);
  console.log("File:", req.file);

  if (req.file) {
    logoPath = `/uploads/brands_img/${req.file.filename}`;
  }

  try {
    const [result] = await db.query(
      "INSERT INTO brands (brand_name, logo) VALUES (?, ?)",
      [brandName, logoPath]
    );

    res.status(201).json({
      brand_id: result.insertId,
      brand_name: brandName,
      logo: logoPath,
    });
  } catch (err) {
    console.error("Error adding brand:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.updateBrand = async (req, res) => {
  const id = req.params.id;
  const { brandName } = req.body;

  try {
    if (req.file) {
      const logoPath = `/uploads/brands_img/${req.file.filename}`;
      await db.query(
        "UPDATE brands SET brand_name = ?, logo = ? WHERE brand_id = ?",
        [brandName, logoPath, id]
      );
      res.json({ brand_id: id, brand_name: brandName, logo: logoPath });
    } else {
      await db.query(
        "UPDATE brands SET brand_name = ? WHERE brand_id = ?",
        [brandName, id]
      );
      res.json({ brand_id: id, brand_name: brandName });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteBrand = async (req, res) => {
  const id = req.params.id;

  try {
    const [rows] = await db.query("SELECT logo FROM brands WHERE brand_id = ?", [id]);

    if (rows.length && rows[0].logo) {
      const logoFile = path.join(__dirname, "..", rows[0].logo);
      try {
        await fs.unlink(logoFile);
      } catch (err) {
        console.warn("Image delete failed:", err.message);
      }
    }

    await db.query("DELETE FROM brands WHERE brand_id = ?", [id]);
    res.sendStatus(204);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


