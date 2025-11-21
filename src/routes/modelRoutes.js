const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/modelController");

router.get("/all", ctrl.getAllModels);
router.get("/brand/:brandId", ctrl.getModelsByBrand);
router.post("/add", ctrl.addModel);
router.put("/:id", ctrl.updateModel);
router.delete("/:id", ctrl.deleteModel);

module.exports = router;
