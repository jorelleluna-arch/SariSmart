
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const db = require("./config/db");

// Import routes
const variantRoutes = require("./routes/variantRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const authRoutes = require("./routes/authRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");
const reportRoutes = require("./routes/reportRoutes");
const cartRoutes = require("./routes/cartRoutes");

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
}));

app.use(express.json());

// Health check
app.get("/api/health", async (req, res) => {
  try {
    await db.execute("SELECT 1");

    res.json({
      message: "SariSmart API is running!",
      database: "Connected successfully",
    });

  } catch (error) {
    console.error("Database connection error:", error.message);

    res.status(500).json({
      message: "API is running, but database connection failed.",
    });
  }
});

// API routes
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/variants", variantRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/cart", cartRoutes);

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(
    `SariSmart server running at http://localhost:${PORT}`
  );
});
