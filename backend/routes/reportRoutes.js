
const express = require("express");
const router = express.Router();

const {
  getDailySales,
  getTopSellingProducts,
  getOutOfStockLogs,
} = require("../controllers/reportController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// All reports are restricted to owner and staff
router.use(
  authenticateToken,
  authorizeRoles("owner", "staff")
);

// DAILY SALES SUMMARY
router.get("/daily-sales", getDailySales);

// TOP-SELLING PRODUCTS
router.get("/top-selling", getTopSellingProducts);

// OUT-OF-STOCK LOGS
router.get("/out-of-stock-logs", getOutOfStockLogs);

module.exports = router;
