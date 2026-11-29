
const express = require("express");
const router = express.Router();

const {
  createCustomerOrder,
  createWalkInSale,
  confirmOrder,
  getCustomerOrders,
  getCustomerOrderDetails,
  getAllOrders,
  getOrderDetails,
  updateOrderStatus,
  updatePaymentStatus,
} = require("../controllers/orderController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");


// CUSTOMER: Place an online order
router.post(
  "/",
  authenticateToken,
  authorizeRoles("customer"),
  createCustomerOrder
);

// OWNER / STAFF: Record a walk-in sale
router.post(
  "/walk-in",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  createWalkInSale
);

// CUSTOMER: View their own order history
router.get(
  "/my-orders",
  authenticateToken,
  authorizeRoles("customer"),
  getCustomerOrders
);

// CUSTOMER: View details of their own order
router.get(
  "/my-orders/:id",
  authenticateToken,
  authorizeRoles("customer"),
  getCustomerOrderDetails
);

// OWNER / STAFF: View all orders
router.get(
  "/",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  getAllOrders
);

// OWNER / STAFF: View an individual order
router.get(
  "/:id",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  getOrderDetails
);

// OWNER / STAFF: Confirm an online order and deduct stock
router.patch(
  "/:id/confirm",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  confirmOrder
);

// OWNER / STAFF: Update fulfillment status
router.patch(
  "/:id/status",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  updateOrderStatus
);

// OWNER / STAFF: Record a successful payment
router.patch(
  "/:id/payment",
  authenticateToken,
  authorizeRoles("owner", "staff"),
  updatePaymentStatus
);

module.exports = router;
