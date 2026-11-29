
const db = require("../config/db");

// Check for a valid positive ID
function isValidId(value) {
  return /^\d+$/.test(String(value)) && Number(value) > 0;
}


// Shared function for recording stock changes
async function changeStock(req, res, movementType) {
  const body = req.body || {};

const {
  variant_id,
  notes,
} = body;

const performed_by_user_id = req.user.id;

  if (!isValidId(variant_id)) {
    return res.status(400).json({
      message: "Invalid variant ID.",
    });
  }

  if (
    notes !== undefined &&
    notes !== null &&
    (typeof notes !== "string" || notes.length > 1000)
  ) {
    return res.status(400).json({
      message: "Invalid inventory notes.",
    });
  }

  let connection;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();

    // Verify that the user is an active owner or staff member
    const [users] = await connection.execute(
      `SELECT id
       FROM users
       WHERE id = ?
         AND role IN ('owner', 'staff')
         AND is_active = TRUE`,
      [performed_by_user_id]
    );

    if (users.length === 0) {
      await connection.rollback();

      return res.status(403).json({
        message: "Only an active owner or staff member can manage inventory.",
      });
    }

    // Lock the variant row while processing its stock
    const [variants] = await connection.execute(
      `SELECT
        v.id,
        v.stock_quantity,
        v.is_active AS variant_active,
        p.is_active AS product_active
       FROM product_variants v
       INNER JOIN products p ON p.id = v.product_id
       WHERE v.id = ?
       FOR UPDATE`,
      [variant_id]
    );

    if (variants.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Product variant not found.",
      });
    }

    const variant = variants[0];

    if (!variant.variant_active || !variant.product_active) {
      await connection.rollback();

      return res.status(400).json({
        message: "Cannot update stock of an inactive product or variant.",
      });
    }

    const stockBefore = Number(variant.stock_quantity);

    let quantityChange;

    if (movementType === "RESTOCK") {
      const quantity = Number(body.quantity);

      if (!Number.isSafeInteger(quantity) || quantity <= 0) {
        await connection.rollback();

        return res.status(400).json({
          message: "Restock quantity must be a positive whole number.",
        });
      }

      quantityChange = quantity;

    } else {
      const newStock = Number(body.new_stock_quantity);

      if (!Number.isSafeInteger(newStock) || newStock < 0) {
        await connection.rollback();

        return res.status(400).json({
          message: "New stock quantity must be a non-negative whole number.",
        });
      }

      quantityChange = newStock - stockBefore;

      if (quantityChange === 0) {
        await connection.rollback();

        return res.status(400).json({
          message: "The new quantity is the same as the current stock.",
        });
      }
    }

    const stockAfter = stockBefore + quantityChange;

    if (!Number.isSafeInteger(stockAfter)) {
      await connection.rollback();

      return res.status(400).json({
        message: "Stock quantity exceeds the allowed limit.",
      });
    }

    // Save the new stock quantity
    await connection.execute(
      `UPDATE product_variants
       SET stock_quantity = ?
       WHERE id = ?`,
      [stockAfter, variant_id]
    );

    // Record the stock movement
    await connection.execute(
      `INSERT INTO inventory_movements
        (
          variant_id,
          order_id,
          performed_by_user_id,
          movement_type,
          quantity_change,
          stock_before,
          stock_after,
          notes
        )
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?)`,
      [
        variant_id,
        performed_by_user_id,
        movementType,
        quantityChange,
        stockBefore,
        stockAfter,
        notes?.trim() || null,
      ]
    );

    await connection.commit();

    res.json({
      message: "Inventory updated successfully.",
      movement_type: movementType,
      variant_id: Number(variant_id),
      stock_before: stockBefore,
      quantity_change: quantityChange,
      stock_after: stockAfter,
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Inventory update error:", error.message);

    res.status(500).json({
      message: "Failed to update inventory.",
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
}


// POST: Restock a product variant
exports.restockVariant = async (req, res) => {
  return changeStock(req, res, "RESTOCK");
};


// POST: Adjust the current stock quantity
exports.adjustStock = async (req, res) => {
  return changeStock(req, res, "ADJUSTMENT");
};


// GET: Inventory summary
exports.getInventorySummary = async (req, res) => {
  try {
    const [summary] = await db.execute(
      `SELECT
        COUNT(*) AS total_variants,

        COALESCE(SUM(
          CASE WHEN v.stock_quantity = 0
          THEN 1 ELSE 0 END
        ), 0) AS out_of_stock,

        COALESCE(SUM(
          CASE WHEN v.stock_quantity > 0
            AND v.stock_quantity <= v.low_stock_threshold
          THEN 1 ELSE 0 END
        ), 0) AS low_stock,

        COALESCE(SUM(
          CASE WHEN v.stock_quantity > v.low_stock_threshold
          THEN 1 ELSE 0 END
        ), 0) AS in_stock

       FROM product_variants v
       INNER JOIN products p ON p.id = v.product_id
       WHERE v.is_active = TRUE
         AND p.is_active = TRUE`
    );

    res.json(summary[0]);

  } catch (error) {
    console.error("Inventory summary error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve inventory summary.",
    });
  }
};


// GET: Retrieve low-stock variants
exports.getLowStockVariants = async (req, res) => {
  try {
    const [variants] = await db.execute(
      `SELECT
        v.id AS variant_id,
        p.product_name,
        v.variant_name,
        v.unit_label,
        v.stock_quantity,
        v.low_stock_threshold

       FROM product_variants v
       INNER JOIN products p ON p.id = v.product_id

       WHERE v.is_active = TRUE
         AND p.is_active = TRUE
         AND v.stock_quantity > 0
         AND v.stock_quantity <= v.low_stock_threshold

       ORDER BY v.stock_quantity ASC`
    );

    res.json(variants);

  } catch (error) {
    console.error("Low-stock error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve low-stock products.",
    });
  }
};


// GET: Retrieve out-of-stock variants
exports.getOutOfStockVariants = async (req, res) => {
  try {
    const [variants] = await db.execute(
      `SELECT
        v.id AS variant_id,
        p.product_name,
        v.variant_name,
        v.unit_label,
        v.stock_quantity,
        v.low_stock_threshold

       FROM product_variants v
       INNER JOIN products p ON p.id = v.product_id

       WHERE v.is_active = TRUE
         AND p.is_active = TRUE
         AND v.stock_quantity = 0

       ORDER BY p.product_name ASC`
    );

    res.json(variants);

  } catch (error) {
    console.error("Out-of-stock error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve out-of-stock products.",
    });
  }
};


// GET: Retrieve inventory movement history
exports.getVariantMovements = async (req, res) => {
  try {
    const { variantId } = req.params;

    if (!isValidId(variantId)) {
      return res.status(400).json({
        message: "Invalid variant ID.",
      });
    }

    const [variants] = await db.execute(
      "SELECT id FROM product_variants WHERE id = ?",
      [variantId]
    );

    if (variants.length === 0) {
      return res.status(404).json({
        message: "Product variant not found.",
      });
    }

    const [movements] = await db.execute(
      `SELECT
        m.id,
        m.movement_type,
        m.quantity_change,
        m.stock_before,
        m.stock_after,
        m.notes,
        m.created_at,
        u.full_name AS performed_by,
        o.order_number

       FROM inventory_movements m

       INNER JOIN users u
         ON u.id = m.performed_by_user_id

       LEFT JOIN orders o
         ON o.id = m.order_id

       WHERE m.variant_id = ?

       ORDER BY m.created_at DESC, m.id DESC`,
      [variantId]
    );

    res.json(movements);

  } catch (error) {
    console.error("Movement history error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve inventory history.",
    });
  }
};
