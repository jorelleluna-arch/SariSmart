
const express = require("express");
const router = express.Router();

const {
  getVariantsByProduct,
  getVariantById,
  createVariant,
  updateVariant,
  updateVariantStatus,
  deleteVariant,
} = require("../controllers/variantController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// GET all variants belonging to a product
router.get("/product/:productId", getVariantsByProduct);

// GET one variant
router.get("/:id", getVariantById);

router.post(
  "/product/:productId",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  createVariant
);

router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  updateVariant
);

router.patch(
  "/:id/status",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  updateVariantStatus
);

router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  deleteVariant
);

module.exports = router;
