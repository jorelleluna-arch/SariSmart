
const express = require("express");
const router = express.Router();

const {
  getCategories,
  createCategory,
  updateCategory,
  updateCategoryStatus,
  deleteCategory,
} = require("../controllers/categoryController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// GET all categories
router.get("/", getCategories);

router.post(
  "/",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  createCategory
);

router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  updateCategory
);

router.patch(
  "/:id/status",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  updateCategoryStatus
);

router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  deleteCategory
);

module.exports = router;
