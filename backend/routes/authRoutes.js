const express = require("express");
const router = express.Router();

const {
  registerCustomer,
  loginUser,
  getCurrentUser,
  createStaff,
  getStaff,
  updateStaffStatus,
} = require("../controllers/authController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// PUBLIC: Customer registration
router.post("/register", registerCustomer);

// PUBLIC: Login for all account types
router.post("/login", loginUser);

// PROTECTED: Get current account
router.get("/me", authenticateToken, getCurrentUser);

// OWNER ONLY: Create a staff account
router.post(
  "/staff",
  authenticateToken,
  authorizeRoles("owner"),
  createStaff
);

// OWNER ONLY: Retrieve all staff accounts
router.get(
  "/staff",
  authenticateToken,
  authorizeRoles("owner"),
  getStaff
);

// OWNER ONLY: Activate or deactivate a staff account
router.patch(
  "/staff/:id/status",
  authenticateToken,
  authorizeRoles("owner"),
  updateStaffStatus
);

module.exports = router;