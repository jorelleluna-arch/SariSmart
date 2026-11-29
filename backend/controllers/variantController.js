
const db = require("../config/db");

// Check whether an ID is a valid positive integer
function isValidId(id) {
  return /^\d+$/.test(String(id)) && Number(id) > 0;
}


// Validate retail price
function isValidPrice(price) {
  return (
    price !== undefined &&
    price !== null &&
    price !== "" &&
    Number.isFinite(Number(price)) &&
    Number(price) >= 0 &&
    Number(price) <= 99999999.99 &&
    /^\d+(\.\d{1,2})?$/.test(String(price))
  );
}


// GET: Retrieve all variants of a product
exports.getVariantsByProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!isValidId(productId)) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    // Check if the product exists
    const [products] = await db.execute(
      "SELECT id FROM products WHERE id = ?",
      [productId]
    );

    if (products.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    const [variants] = await db.execute(
      `SELECT
        v.*,
        p.product_name,
        CASE
          WHEN v.stock_quantity = 0 THEN 'OUT_OF_STOCK'
          WHEN v.stock_quantity <= v.low_stock_threshold THEN 'LOW_STOCK'
          ELSE 'IN_STOCK'
        END AS stock_status
       FROM product_variants v
       INNER JOIN products p ON v.product_id = p.id
       WHERE v.product_id = ?
       ORDER BY v.id DESC`,
      [productId]
    );

    res.json(variants);

  } catch (error) {
    console.error("Get variants error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve product variants.",
    });
  }
};


// GET: Retrieve one variant
exports.getVariantById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Invalid variant ID.",
      });
    }

    const [variants] = await db.execute(
      `SELECT
        v.*,
        p.product_name,
        CASE
          WHEN v.stock_quantity = 0 THEN 'OUT_OF_STOCK'
          WHEN v.stock_quantity <= v.low_stock_threshold THEN 'LOW_STOCK'
          ELSE 'IN_STOCK'
        END AS stock_status
       FROM product_variants v
       INNER JOIN products p ON v.product_id = p.id
       WHERE v.id = ?`,
      [id]
    );

    if (variants.length === 0) {
      return res.status(404).json({
        message: "Product variant not found.",
      });
    }

    res.json(variants[0]);

  } catch (error) {
    console.error("Get variant error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve variant.",
    });
  }
};


// POST: Create a new product variant
exports.createVariant = async (req, res) => {
  try {
    const { productId } = req.params;

    const {
      variant_name,
      sku,
      unit_label,
      retail_price,
      low_stock_threshold,
    } = req.body;

    if (!isValidId(productId)) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    if (
      typeof variant_name !== "string" ||
      !variant_name.trim() ||
      variant_name.trim().length > 100
    ) {
      return res.status(400).json({
        message: "Please enter a valid variant name.",
      });
    }

    if (
      !isValidPrice(retail_price)
    ) {
      return res.status(400).json({
        message: "Please enter a valid retail price.",
      });
    }

    if (
      unit_label !== undefined &&
      (typeof unit_label !== "string" ||
        !unit_label.trim() ||
        unit_label.trim().length > 30)
    ) {
      return res.status(400).json({
        message: "Please enter a valid unit label.",
      });
    }

    if (
      sku !== undefined &&
      sku !== null &&
      (typeof sku !== "string" || sku.trim().length > 50)
    ) {
      return res.status(400).json({
        message: "Invalid SKU. Maximum length is 50 characters.",
      });
    }

    const threshold = low_stock_threshold === undefined
      ? 5
      : Number(low_stock_threshold);

    if (!Number.isInteger(threshold) || threshold < 0) {
      return res.status(400).json({
        message: "Low-stock threshold must be a non-negative whole number.",
      });
    }

    // Stock must be managed through the inventory API
    if (req.body.stock_quantity !== undefined) {
      return res.status(400).json({
        message: "Please use the inventory API to change stock quantities.",
      });
    }

    // Check whether the product exists and is active
    const [products] = await db.execute(
      `SELECT id FROM products
       WHERE id = ? AND is_active = TRUE`,
      [productId]
    );

    if (products.length === 0) {
      return res.status(404).json({
        message: "Product not found or inactive.",
      });
    }

    const [result] = await db.execute(
      `INSERT INTO product_variants
        (
          product_id,
          variant_name,
          sku,
          unit_label,
          retail_price,
          low_stock_threshold
        )
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        productId,
        variant_name.trim(),
        sku?.trim() || null,
        unit_label?.trim() || "piece",
        Number(retail_price),
        threshold,
      ]
    );

    res.status(201).json({
      message: "Product variant created successfully.",
      variant_id: result.insertId,
      stock_quantity: 0,
    });

  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This variant name or SKU already exists.",
      });
    }

    console.error("Create variant error:", error.message);

    res.status(500).json({
      message: "Failed to create product variant.",
    });
  }
};


// PUT: Update an existing variant
exports.updateVariant = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      variant_name,
      sku,
      unit_label,
      retail_price,
      low_stock_threshold,
    } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Invalid variant ID.",
      });
    }

    if (
      typeof variant_name !== "string" ||
      !variant_name.trim() ||
      variant_name.trim().length > 100
    ) {
      return res.status(400).json({
        message: "Please enter a valid variant name.",
      });
    }

    if (!isValidPrice(retail_price)) {
      return res.status(400).json({
        message: "Please enter a valid retail price.",
      });
    }

    if (
      unit_label !== undefined &&
      (typeof unit_label !== "string" ||
        !unit_label.trim() ||
        unit_label.trim().length > 30)
    ) {
      return res.status(400).json({
        message: "Invalid unit label.",
      });
    }

    if (
      sku !== undefined &&
      sku !== null &&
      (typeof sku !== "string" || sku.trim().length > 50)
    ) {
      return res.status(400).json({
        message: "Invalid SKU.",
      });
    }

    const threshold = low_stock_threshold === undefined
      ? 5
      : Number(low_stock_threshold);

    if (!Number.isInteger(threshold) || threshold < 0) {
      return res.status(400).json({
        message: "Low-stock threshold must be a non-negative whole number.",
      });
    }

    if (req.body.stock_quantity !== undefined) {
      return res.status(400).json({
        message: "Please use the inventory API to change stock quantities.",
      });
    }

    const [existing] = await db.execute(
      "SELECT id FROM product_variants WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        message: "Product variant not found.",
      });
    }

    await db.execute(
      `UPDATE product_variants
       SET variant_name = ?,
           sku = ?,
           unit_label = ?,
           retail_price = ?,
           low_stock_threshold = ?
       WHERE id = ?`,
      [
        variant_name.trim(),
        sku?.trim() || null,
        unit_label?.trim() || "piece",
        Number(retail_price),
        threshold,
        id,
      ]
    );

    res.json({
      message: "Product variant updated successfully.",
    });

  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This variant name or SKU already exists.",
      });
    }

    console.error("Update variant error:", error.message);

    res.status(500).json({
      message: "Failed to update product variant.",
    });
  }
};


// PATCH: Activate or deactivate a variant
exports.updateVariantStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Invalid variant ID.",
      });
    }

    if (typeof is_active !== "boolean") {
      return res.status(400).json({
        message: "is_active must be true or false.",
      });
    }

    const [existing] = await db.execute(
      "SELECT id FROM product_variants WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        message: "Product variant not found.",
      });
    }

    await db.execute(
      "UPDATE product_variants SET is_active = ? WHERE id = ?",
      [is_active, id]
    );

    res.json({
      message: `Variant ${is_active ? "activated" : "deactivated"} successfully.`,
    });

  } catch (error) {
    console.error("Variant status error:", error.message);

    res.status(500).json({
      message: "Failed to update variant status.",
    });
  }
};


// DELETE: Delete an unused variant
exports.deleteVariant = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Invalid variant ID.",
      });
    }

    const [variants] = await db.execute(
      `SELECT
        v.id,
        v.stock_quantity,
        (SELECT COUNT(*) FROM cart_items
          WHERE variant_id = v.id) AS cart_count,
        (SELECT COUNT(*) FROM order_items
          WHERE variant_id = v.id) AS order_count,
        (SELECT COUNT(*) FROM inventory_movements
          WHERE variant_id = v.id) AS movement_count
       FROM product_variants v
       WHERE v.id = ?`,
      [id]
    );

    if (variants.length === 0) {
      return res.status(404).json({
        message: "Product variant not found.",
      });
    }

    const variant = variants[0];

    if (
      variant.stock_quantity > 0 ||
      variant.cart_count > 0 ||
      variant.order_count > 0 ||
      variant.movement_count > 0
    ) {
      return res.status(409).json({
        message: "Cannot delete a variant with stock or transaction history. Deactivate it instead.",
      });
    }

    await db.execute(
      "DELETE FROM product_variants WHERE id = ?",
      [id]
    );

    res.json({
      message: "Product variant deleted successfully.",
    });

  } catch (error) {
    console.error("Delete variant error:", error.message);

    res.status(500).json({
      message: "Failed to delete product variant.",
    });
  }
};
