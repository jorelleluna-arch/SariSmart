
const express = require("express");
const router = express.Router();

const {
  restockVariant,
  adjustStock,
  getInventorySummary,
  getLowStockVariants,
  getOutOfStockVariants,
  getVariantMovements,
} = require("../controllers/inventoryController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(
  authenticateToken,
  authorizeRoles("owner", "staff")
);

// INVENTORY SUMMARY
router.get("/summary", getInventorySummary);

// LOW-STOCK PRODUCTS
router.get("/low-stock", getLowStockVariants);

// OUT-OF-STOCK PRODUCTS
router.get("/out-of-stock", getOutOfStockVariants);

// VARIANT MOVEMENT HISTORY
router.get("/variant/:variantId/movements", getVariantMovements);

// RESTOCK
router.post("/restock", restockVariant);

// STOCK ADJUSTMENT
router.post("/adjust", adjustStock);

module.exports = router;
