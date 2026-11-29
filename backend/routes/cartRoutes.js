const express = require("express");
const router = express.Router();

const {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart,
} = require("../controllers/cartController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// All cart functions are for authenticated customers.
router.use(authenticateToken, authorizeRoles("customer"));

router.get("/", getCart);
router.post("/items", addCartItem);
router.patch("/items/:variantId", updateCartItem);
router.delete("/items/:variantId", removeCartItem);
router.delete("/", clearCart);

module.exports = router;