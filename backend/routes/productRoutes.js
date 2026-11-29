
const express = require("express");
const router = express.Router();

const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  updateProductStatus,
  deleteProduct,
} = require("../controllers/productController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// GET all products
router.get("/", getProducts);

// GET one product
router.get("/:id", getProductById);

router.post(
  "/",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  createProduct
);

router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  updateProduct
);

router.patch(
  "/:id/status",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  updateProductStatus
);

router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  deleteProduct
);

module.exports = router;
