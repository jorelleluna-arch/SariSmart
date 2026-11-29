const db = require("../config/db");

// Find the customer's cart, or create one if it does not exist.
async function getOrCreateCart(connection, customerId) {
  let [rows] = await connection.query(
    "SELECT id FROM carts WHERE customer_id = ? LIMIT 1",
    [customerId]
  );

  if (rows.length === 0) {
    await connection.query(
      "INSERT INTO carts (customer_id) VALUES (?)",
      [customerId]
    );

    [rows] = await connection.query(
      "SELECT id FROM carts WHERE customer_id = ? LIMIT 1",
      [customerId]
    );
  }

  return rows[0].id;
}

// GET /api/cart
exports.getCart = async (req, res) => {
  let connection;

  try {
    connection = await db.getConnection();

    const cartId = await getOrCreateCart(connection, req.user.id);

    const [items] = await connection.query(
      `SELECT
        ci.id AS cart_item_id,
        ci.variant_id,
        ci.quantity,
        pv.product_id,
        p.product_name,
        p.description,
        p.image_url,
        c.category_name,
        pv.variant_name,
        pv.sku,
        pv.unit_label,
        pv.retail_price,
        pv.stock_quantity,
        (ci.quantity * pv.retail_price) AS line_total,
        CASE
          WHEN pv.stock_quantity = 0 THEN 'OUT_OF_STOCK'
          WHEN pv.stock_quantity <= pv.low_stock_threshold THEN 'LOW_STOCK'
          ELSE 'IN_STOCK'
        END AS stock_status
      FROM cart_items ci
      INNER JOIN product_variants pv ON ci.variant_id = pv.id
      INNER JOIN products p ON pv.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE ci.cart_id = ?
      ORDER BY p.product_name ASC, pv.variant_name ASC`,
      [cartId]
    );

    return res.status(200).json({
      message: "Cart retrieved successfully.",
      cart_id: cartId,
      items,
    });
  } catch (error) {
    console.error("Get cart error:", error);

    return res.status(500).json({
      message: "Unable to retrieve cart.",
    });
  } finally {
    if (connection) connection.release();
  }
};

// POST /api/cart/items
exports.addCartItem = async (req, res) => {
  let connection;

  try {
    const variantId = Number(req.body.variant_id);
    const quantity = Number(req.body.quantity);

    if (
      !Number.isInteger(variantId) ||
      variantId <= 0 ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({
        message: "A valid variant and quantity are required.",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const cartId = await getOrCreateCart(connection, req.user.id);

    const [variants] = await connection.query(
      `SELECT
        pv.id,
        pv.stock_quantity,
        pv.is_active AS variant_active,
        p.is_active AS product_active
      FROM product_variants pv
      INNER JOIN products p ON pv.product_id = p.id
      WHERE pv.id = ?
      FOR UPDATE`,
      [variantId]
    );

    if (variants.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Product variant not found.",
      });
    }

    const variant = variants[0];

    if (
      Number(variant.variant_active) !== 1 ||
      Number(variant.product_active) !== 1
    ) {
      await connection.rollback();

      return res.status(400).json({
        message: "This product is currently unavailable.",
      });
    }

    const [existingItems] = await connection.query(
      `SELECT id, quantity
       FROM cart_items
       WHERE cart_id = ? AND variant_id = ?
       LIMIT 1
       FOR UPDATE`,
      [cartId, variantId]
    );

    const existingQuantity =
      existingItems.length > 0
        ? Number(existingItems[0].quantity)
        : 0;

    const newQuantity = existingQuantity + quantity;

    if (newQuantity > Number(variant.stock_quantity)) {
      await connection.rollback();

      return res.status(400).json({
        message: `Only ${variant.stock_quantity} item(s) are currently available.`,
      });
    }

    if (existingItems.length > 0) {
      await connection.query(
        `UPDATE cart_items
         SET quantity = ?
         WHERE id = ?`,
        [newQuantity, existingItems[0].id]
      );
    } else {
      await connection.query(
        `INSERT INTO cart_items (cart_id, variant_id, quantity)
         VALUES (?, ?, ?)`,
        [cartId, variantId, quantity]
      );
    }

    await connection.commit();

    return res.status(200).json({
      message: "Item added to cart successfully.",
    });
  } catch (error) {
    if (connection) await connection.rollback();

    console.error("Add cart item error:", error);

    return res.status(500).json({
      message: "Unable to add item to cart.",
    });
  } finally {
    if (connection) connection.release();
  }
};

// PATCH /api/cart/items/:variantId
exports.updateCartItem = async (req, res) => {
  let connection;

  try {
    const variantId = Number(req.params.variantId);
    const quantity = Number(req.body.quantity);

    if (
      !Number.isInteger(variantId) ||
      variantId <= 0 ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({
        message: "A valid variant and quantity are required.",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const cartId = await getOrCreateCart(connection, req.user.id);

    const [items] = await connection.query(
      `SELECT
        ci.id,
        pv.stock_quantity,
        pv.is_active AS variant_active,
        p.is_active AS product_active
      FROM cart_items ci
      INNER JOIN product_variants pv ON ci.variant_id = pv.id
      INNER JOIN products p ON pv.product_id = p.id
      WHERE ci.cart_id = ? AND ci.variant_id = ?
      FOR UPDATE`,
      [cartId, variantId]
    );

    if (items.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Cart item not found.",
      });
    }

    const item = items[0];

    if (
      Number(item.variant_active) !== 1 ||
      Number(item.product_active) !== 1
    ) {
      await connection.rollback();

      return res.status(400).json({
        message: "This product is currently unavailable.",
      });
    }

    if (quantity > Number(item.stock_quantity)) {
      await connection.rollback();

      return res.status(400).json({
        message: `Only ${item.stock_quantity} item(s) are currently available.`,
      });
    }

    await connection.query(
      "UPDATE cart_items SET quantity = ? WHERE id = ?",
      [quantity, item.id]
    );

    await connection.commit();

    return res.status(200).json({
      message: "Cart quantity updated successfully.",
    });
  } catch (error) {
    if (connection) await connection.rollback();

    console.error("Update cart item error:", error);

    return res.status(500).json({
      message: "Unable to update cart item.",
    });
  } finally {
    if (connection) connection.release();
  }
};

// DELETE /api/cart/items/:variantId
exports.removeCartItem = async (req, res) => {
  let connection;

  try {
    const variantId = Number(req.params.variantId);

    if (!Number.isInteger(variantId) || variantId <= 0) {
      return res.status(400).json({
        message: "A valid product variant is required.",
      });
    }

    connection = await db.getConnection();

    const cartId = await getOrCreateCart(connection, req.user.id);

    const [result] = await connection.query(
      `DELETE FROM cart_items
       WHERE cart_id = ? AND variant_id = ?`,
      [cartId, variantId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Cart item not found.",
      });
    }

    return res.status(200).json({
      message: "Item removed from cart.",
    });
  } catch (error) {
    console.error("Remove cart item error:", error);

    return res.status(500).json({
      message: "Unable to remove cart item.",
    });
  } finally {
    if (connection) connection.release();
  }
};

// DELETE /api/cart
exports.clearCart = async (req, res) => {
  let connection;

  try {
    connection = await db.getConnection();

    const cartId = await getOrCreateCart(connection, req.user.id);

    await connection.query(
      "DELETE FROM cart_items WHERE cart_id = ?",
      [cartId]
    );

    return res.status(200).json({
      message: "Cart cleared successfully.",
    });
  } catch (error) {
    console.error("Clear cart error:", error);

    return res.status(500).json({
      message: "Unable to clear cart.",
    });
  } finally {
    if (connection) connection.release();
  }
};