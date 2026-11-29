
const db = require("../config/db");
const crypto = require("crypto");


// Generate a unique order number
function generateOrderNumber() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");

  const random = crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase();

  return `SS-${date}-${random}`;
}


// Validate requested products and quantities
function validateItems(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    return "Please provide between 1 and 50 order items.";
  }

  const usedVariants = new Set();

  for (const item of items) {
    if (
      !item ||
      !Number.isSafeInteger(Number(item.variant_id)) ||
      Number(item.variant_id) < 1 ||
      !Number.isSafeInteger(Number(item.quantity)) ||
      Number(item.quantity) < 1 ||
      Number(item.quantity) > 9999
    ) {
      return "Each item must have a valid variant ID and positive quantity.";
    }

    const variantId = Number(item.variant_id);

    if (usedVariants.has(variantId)) {
      return "Duplicate variants are not allowed. Combine their quantities.";
    }

    usedVariants.add(variantId);
  }

  return null;
}


// Convert database prices into integer cents
function toCents(price) {
  return Math.round(Number(price) * 100);
}


// Format cents as a decimal amount
function toAmount(cents) {
  return (cents / 100).toFixed(2);
}


// Retrieve and lock selected variants
async function getOrderVariants(connection, items) {
  const ids = items.map((item) => Number(item.variant_id));

  const placeholders = ids.map(() => "?").join(",");

  const [variants] = await connection.execute(
    `SELECT
      v.id,
      v.product_id,
      v.variant_name,
      v.unit_label,
      v.retail_price,
      v.stock_quantity,
      v.is_active AS variant_active,
      p.product_name,
      p.is_active AS product_active
     FROM product_variants v
     INNER JOIN products p ON p.id = v.product_id
     WHERE v.id IN (${placeholders})
     ORDER BY v.id ASC
     FOR UPDATE`,
    ids
  );

  return variants;
}


// Prepare order items using current database prices
function prepareOrderItems(requestItems, variants) {
  const variantMap = new Map(
    variants.map((variant) => [Number(variant.id), variant])
  );

  const preparedItems = [];

  for (const requested of requestItems) {
    const variant = variantMap.get(Number(requested.variant_id));

    if (!variant) {
      throw new Error(`Variant ${requested.variant_id} was not found.`);
    }

    if (!variant.variant_active || !variant.product_active) {
      throw new Error(`${variant.product_name} is unavailable.`);
    }

    const quantity = Number(requested.quantity);
    const unitPriceCents = toCents(variant.retail_price);

    preparedItems.push({
      variant_id: Number(variant.id),
      product_name: variant.product_name,
      variant_name: variant.variant_name,
      unit_label: variant.unit_label,
      quantity,
      unit_price: toAmount(unitPriceCents),
      line_total: toAmount(unitPriceCents * quantity),
      stock_quantity: Number(variant.stock_quantity),
    });
  }

  return preparedItems;
}


// Check stock availability
function checkAvailableStock(items) {
  for (const item of items) {
    if (item.quantity > item.stock_quantity) {
      return `${item.product_name} (${item.variant_name}) has insufficient stock. Available: ${item.stock_quantity}.`;
    }
  }

  return null;
}


// Save order item snapshots
async function saveOrderItems(connection, orderId, items) {
  for (const item of items) {
    await connection.execute(
      `INSERT INTO order_items
        (
          order_id,
          variant_id,
          product_name,
          variant_name,
          unit_label,
          unit_price,
          quantity,
          line_total
        )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        item.variant_id,
        item.product_name,
        item.variant_name,
        item.unit_label,
        item.unit_price,
        item.quantity,
        item.line_total,
      ]
    );
  }
}


// Deduct stock and record inventory movements
async function deductOrderStock(
  connection,
  orderId,
  userId,
  items
) {
  for (const item of items) {
    const stockBefore = Number(item.stock_quantity);
    const stockAfter = stockBefore - item.quantity;

    await connection.execute(
      `UPDATE product_variants
       SET stock_quantity = ?
       WHERE id = ?`,
      [stockAfter, item.variant_id]
    );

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
       VALUES (?, ?, ?, 'SALE', ?, ?, ?, ?)`,
      [
        item.variant_id,
        orderId,
        userId,
        -item.quantity,
        stockBefore,
        stockAfter,
        "Automatic stock deduction from confirmed order.",
      ]
    );
  }
}


// Calculate subtotal using database prices
function calculateSubtotal(items) {
  return items.reduce(
    (total, item) =>
      total + toCents(item.unit_price) * item.quantity,
    0
  );
}


// POST: Create an online customer order
exports.createCustomerOrder = async (req, res) => {
  const body = req.body || {};

  const {
    items,
    customer_name,
    customer_phone,
    fulfillment_method,
    delivery_address,
    notes,
  } = body;

  // Validate order items
  const validationError = validateItems(items);

  if (validationError) {
    return res.status(400).json({
      message: validationError,
    });
  }

  // Validate customer information
  if (
    typeof customer_name !== "string" ||
    !customer_name.trim() ||
    customer_name.length > 120
  ) {
    return res.status(400).json({
      message: "A valid customer name is required.",
    });
  }

  if (
    typeof customer_phone !== "string" ||
    !customer_phone.trim() ||
    customer_phone.length > 20
  ) {
    return res.status(400).json({
      message: "A valid customer phone number is required.",
    });
  }

  // Validate fulfillment method
  const method = fulfillment_method || "PICKUP";

  if (!["PICKUP", "DELIVERY"].includes(method)) {
    return res.status(400).json({
      message: "Fulfillment method must be PICKUP or DELIVERY.",
    });
  }

  // Validate delivery address
  if (
    method === "DELIVERY" &&
    (typeof delivery_address !== "string" ||
      !delivery_address.trim())
  ) {
    return res.status(400).json({
      message: "Delivery address is required.",
    });
  }

  if (
    delivery_address !== undefined &&
    delivery_address !== null &&
    (typeof delivery_address !== "string" ||
      delivery_address.length > 1000)
  ) {
    return res.status(400).json({
      message: "Invalid delivery address.",
    });
  }

  // Validate notes
  if (
    notes !== undefined &&
    notes !== null &&
    (typeof notes !== "string" || notes.length > 1000)
  ) {
    return res.status(400).json({
      message: "Invalid order notes.",
    });
  }

  let connection;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();

    // Retrieve authenticated customer information
    const [users] = await connection.execute(
      `SELECT id, full_name, phone
       FROM users
       WHERE id = ?
         AND role = 'customer'
         AND is_active = TRUE`,
      [req.user.id]
    );

    if (users.length === 0) {
      await connection.rollback();

      return res.status(403).json({
        message: "A valid customer account is required.",
      });
    }

    const customer = users[0];

    // Retrieve current product information and prices
    const variants = await getOrderVariants(
      connection,
      items
    );

    const preparedItems = prepareOrderItems(
      items,
      variants
    );

    // Check available stock without deducting it
    const stockError = checkAvailableStock(preparedItems);

    if (stockError) {
      await connection.rollback();

      return res.status(409).json({
        message: stockError,
      });
    }

    // Calculate order amounts
    const subtotalCents = calculateSubtotal(preparedItems);

    // Delivery fee is currently free
    const deliveryFeeCents = 0;

    const totalCents = subtotalCents + deliveryFeeCents;

    const orderNumber = generateOrderNumber();

    // Create a PENDING online order
    const [orderResult] = await connection.execute(
      `INSERT INTO orders
        (
          order_number,
          order_type,
          customer_id,
          created_by_user_id,
          customer_name,
          customer_phone,
          fulfillment_method,
          delivery_address,
          order_status,
          payment_status,
          payment_method,
          paid_at,
          subtotal,
          delivery_fee,
          total_amount,
          notes,
          confirmed_at,
          completed_at
        )
       VALUES
        (
          ?,
          'ONLINE',
          ?,
          ?,
          ?,
          ?,
          ?,
          ?,
          'PENDING',
          'UNPAID',
          NULL,
          NULL,
          ?,
          ?,
          ?,
          ?,
          NULL,
          NULL
        )`,
      [
  orderNumber,
  customer.id,
  customer.id, // created_by_user_id
  customer_name.trim(),
  customer_phone.trim(),
  method,
  method === "DELIVERY"
    ? delivery_address.trim()
    : null,
  toAmount(subtotalCents),
  toAmount(deliveryFeeCents),
  toAmount(totalCents),
  notes?.trim() || null,
]
    );

    // Save the purchased product details
    await saveOrderItems(
      connection,
      orderResult.insertId,
      preparedItems
    );

    // Commit the order without deducting inventory
    await connection.commit();

    return res.status(201).json({
      message: "Customer order placed successfully.",
      order_id: orderResult.insertId,
      order_number: orderNumber,
      order_status: "PENDING",
      payment_status: "UNPAID",
      subtotal: toAmount(subtotalCents),
      delivery_fee: toAmount(deliveryFeeCents),
      total_amount: toAmount(totalCents),
      stock_deducted: false,
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Customer order error:", error);

    return res.status(500).json({
      message: "Failed to place customer order.",
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
};


// POST: Record a walk-in sale
exports.createWalkInSale = async (req, res) => {
  const body = req.body || {};

  const {
    items,
    customer_name,
    customer_phone,
    payment_method = "CASH",
    notes,
  } = body;

  const validationError = validateItems(items);

  if (validationError) {
    return res.status(400).json({
      message: validationError,
    });
  }

  if (!["CASH", "GCASH", "OTHER"].includes(payment_method)) {
    return res.status(400).json({
      message: "Invalid payment method.",
    });
  }

  if (
    customer_name !== undefined &&
    customer_name !== null &&
    (typeof customer_name !== "string" ||
      customer_name.length > 120)
  ) {
    return res.status(400).json({
      message: "Invalid customer name.",
    });
  }

  if (
    customer_phone !== undefined &&
    customer_phone !== null &&
    (typeof customer_phone !== "string" ||
      customer_phone.length > 20)
  ) {
    return res.status(400).json({
      message: "Invalid customer phone number.",
    });
  }

  if (
    notes !== undefined &&
    notes !== null &&
    (typeof notes !== "string" || notes.length > 1000)
  ) {
    return res.status(400).json({
      message: "Invalid sale notes.",
    });
  }

  let connection;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();

    // Lock and retrieve current product variants
    const variants = await getOrderVariants(
      connection,
      items
    );

    const preparedItems = prepareOrderItems(
      items,
      variants
    );

    // Confirm sufficient stock before recording the sale
    const stockError = checkAvailableStock(preparedItems);

    if (stockError) {
      await connection.rollback();

      return res.status(409).json({
        message: stockError,
      });
    }

    const subtotalCents = calculateSubtotal(preparedItems);
    const orderNumber = generateOrderNumber();

    // Walk-in sales are completed transactions
    const [orderResult] = await connection.execute(
      `INSERT INTO orders
        (
          order_number,
          order_type,
          customer_id,
          created_by_user_id,
          customer_name,
          customer_phone,
          fulfillment_method,
          delivery_address,
          order_status,
          payment_status,
          payment_method,
          paid_at,
          subtotal,
          delivery_fee,
          total_amount,
          notes,
          confirmed_at,
          completed_at
        )
       VALUES (?, 'WALK_IN', NULL, ?, ?, ?, 'COUNTER', NULL,
               'COMPLETED', 'PAID', ?, NOW(), ?, 0.00, ?, ?, NOW(), NOW())`,
      [
        orderNumber,
        req.user.id,
        customer_name?.trim() || "Walk-in Customer",
        customer_phone?.trim() || null,
        payment_method,
        toAmount(subtotalCents),
        toAmount(subtotalCents),
        notes?.trim() || null,
      ]
    );

    // Save purchased product details
    await saveOrderItems(
      connection,
      orderResult.insertId,
      preparedItems
    );

    // Deduct stock and record SALE movements
    await deductOrderStock(
      connection,
      orderResult.insertId,
      req.user.id,
      preparedItems
    );

    await connection.commit();

    res.status(201).json({
      message: "Walk-in sale recorded successfully.",
      order_id: orderResult.insertId,
      order_number: orderNumber,
      order_status: "COMPLETED",
      payment_status: "PAID",
      payment_method,
      total_amount: toAmount(subtotalCents),
      stock_deducted: true,
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Walk-in sale error:", error.message);

    res.status(500).json({
      message: "Failed to record walk-in sale.",
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
};


// PATCH: Confirm a pending online order
exports.confirmOrder = async (req, res) => {
  const { id } = req.params;

  if (!/^\d+$/.test(id) || Number(id) < 1) {
    return res.status(400).json({
      message: "Invalid order ID.",
    });
  }

  let connection;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();

    // Lock the order while confirming
    const [orders] = await connection.execute(
      `SELECT *
       FROM orders
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (orders.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Order not found.",
      });
    }

    const order = orders[0];

    if (
      order.order_type !== "ONLINE" ||
      order.order_status !== "PENDING"
    ) {
      await connection.rollback();

      return res.status(409).json({
        message: "Only pending online orders can be confirmed.",
      });
    }

    // Retrieve order items and lock their variants
    const [items] = await connection.execute(
      `SELECT
        oi.variant_id,
        oi.product_name,
        oi.variant_name,
        oi.quantity,
        v.stock_quantity,
        v.is_active AS variant_active,
        p.is_active AS product_active
       FROM order_items oi
       INNER JOIN product_variants v
         ON v.id = oi.variant_id
       INNER JOIN products p
         ON p.id = v.product_id
       WHERE oi.order_id = ?
       ORDER BY v.id ASC
       FOR UPDATE`,
      [id]
    );

    if (items.length === 0) {
      await connection.rollback();

      return res.status(409).json({
        message: "Order has no recorded items.",
      });
    }

    for (const item of items) {
      if (!item.variant_active || !item.product_active) {
        await connection.rollback();

        return res.status(409).json({
          message: `${item.product_name} (${item.variant_name}) is no longer available.`,
        });
      }

      const currentStock = Number(item.stock_quantity);
      const quantity = Number(item.quantity);

      if (currentStock < quantity) {
        await connection.rollback();

        return res.status(409).json({
          message: `Insufficient stock for ${item.product_name} (${item.variant_name}). Available: ${currentStock}. Required: ${quantity}.`,
        });
      }
    }

    // Deduct stock and record each movement
    for (const item of items) {
      const stockBefore = Number(item.stock_quantity);
      const quantity = Number(item.quantity);
      const stockAfter = stockBefore - quantity;

      await connection.execute(
        `UPDATE product_variants
         SET stock_quantity = ?
         WHERE id = ?`,
        [stockAfter, item.variant_id]
      );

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
         VALUES (?, ?, ?, 'SALE', ?, ?, ?, ?)`,
        [
          item.variant_id,
          id,
          req.user.id,
          -quantity,
          stockBefore,
          stockAfter,
          "Automatic stock deduction from confirmed online order.",
        ]
      );
    }

    // Mark the order as confirmed
    await connection.execute(
      `UPDATE orders
       SET order_status = 'CONFIRMED',
           confirmed_at = NOW()
       WHERE id = ?`,
      [id]
    );

    await connection.commit();

    res.json({
      message: "Order confirmed and inventory updated successfully.",
      order_id: Number(id),
      order_status: "CONFIRMED",
      stock_deducted: true,
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Confirm order error:", error.message);

    res.status(500).json({
      message: "Failed to confirm order.",
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
};



// GET: Customer's own order history
exports.getCustomerOrders = async (req, res) => {
  try {
    const [orders] = await db.execute(
      `SELECT
        o.id,
        o.order_number,
        o.order_type,
        o.fulfillment_method,
        o.order_status,
        o.payment_status,
        o.total_amount,
        o.created_at,
        (
          SELECT COUNT(*)
          FROM order_items oi
          WHERE oi.order_id = o.id
        ) AS total_items
       FROM orders o
       WHERE o.customer_id = ?
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    res.json(orders);

  } catch (error) {
    console.error("Customer order history error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve order history.",
    });
  }
};


// GET: Customer views one of their own orders
exports.getCustomerOrderDetails = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id) || Number(id) < 1) {
      return res.status(400).json({
        message: "Invalid order ID.",
      });
    }

    const [orders] = await db.execute(
      `SELECT *
       FROM orders
       WHERE id = ?
         AND customer_id = ?`,
      [id, req.user.id]
    );

    if (orders.length === 0) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    const [items] = await db.execute(
      `SELECT
        id,
        variant_id,
        product_name,
        variant_name,
        unit_label,
        unit_price,
        quantity,
        line_total
       FROM order_items
       WHERE order_id = ?`,
      [id]
    );

    res.json({
      order: orders[0],
      items,
    });

  } catch (error) {
    console.error("Customer order details error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve order details.",
    });
  }
};


// GET: Owner and staff retrieve all orders
exports.getAllOrders = async (req, res) => {
  try {
    const {
      order_status,
      order_type,
      search,
    } = req.query;

    let sql = `
      SELECT
        o.id,
        o.order_number,
        o.order_type,
        o.customer_name,
        o.customer_phone,
        o.fulfillment_method,
        o.order_status,
        o.payment_status,
        o.total_amount,
        o.created_at,
        (
          SELECT COUNT(*)
          FROM order_items oi
          WHERE oi.order_id = o.id
        ) AS total_items
      FROM orders o
      WHERE 1 = 1
    `;

    const params = [];

    if (order_status !== undefined) {
      const allowedStatuses = [
        "PENDING",
        "CONFIRMED",
        "PREPARING",
        "READY",
        "COMPLETED",
        "CANCELLED",
      ];

      if (!allowedStatuses.includes(order_status)) {
        return res.status(400).json({
          message: "Invalid order status filter.",
        });
      }

      sql += " AND o.order_status = ?";
      params.push(order_status);
    }

    if (order_type !== undefined) {
      if (!["ONLINE", "WALK_IN"].includes(order_type)) {
        return res.status(400).json({
          message: "Invalid order type filter.",
        });
      }

      sql += " AND o.order_type = ?";
      params.push(order_type);
    }

    if (search !== undefined) {
      if (typeof search !== "string") {
        return res.status(400).json({
          message: "Invalid search value.",
        });
      }

      if (search.trim()) {
        sql += `
          AND (
            o.order_number LIKE ?
            OR o.customer_name LIKE ?
            OR o.customer_phone LIKE ?
          )
        `;

        const searchValue = `%${search.trim()}%`;

        params.push(
          searchValue,
          searchValue,
          searchValue
        );
      }
    }

    sql += " ORDER BY o.created_at DESC, o.id DESC";

    const [orders] = await db.execute(sql, params);

    res.json(orders);

  } catch (error) {
    console.error("Get all orders error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve orders.",
    });
  }
};


// GET: Owner and staff view individual order details
exports.getOrderDetails = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id) || Number(id) < 1) {
      return res.status(400).json({
        message: "Invalid order ID.",
      });
    }

    const [orders] = await db.execute(
      `SELECT *
       FROM orders
       WHERE id = ?`,
      [id]
    );

    if (orders.length === 0) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    const [items] = await db.execute(
      `SELECT *
       FROM order_items
       WHERE order_id = ?`,
      [id]
    );

    res.json({
      order: orders[0],
      items,
    });

  } catch (error) {
    console.error("Order details error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve order details.",
    });
  }
};


// PATCH: Update order fulfillment status
exports.updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  const { order_status } = req.body || {};

  if (!/^\d+$/.test(id) || Number(id) < 1) {
    return res.status(400).json({
      message: "Invalid order ID.",
    });
  }

  const allowedStatuses = [
    "PREPARING",
    "READY",
    "COMPLETED",
    "CANCELLED",
  ];

  if (!allowedStatuses.includes(order_status)) {
    return res.status(400).json({
      message: "Invalid order status.",
    });
  }

  let connection;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();

    // Lock the order
    const [orders] = await connection.execute(
      `SELECT *
       FROM orders
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (orders.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Order not found.",
      });
    }

    const order = orders[0];

    // Define permitted status transitions
    const transitions = {
      CONFIRMED: ["PREPARING", "CANCELLED"],
      PREPARING: ["READY"],
      READY: ["COMPLETED"],
    };

    if (order_status === "CANCELLED") {
      if (!["PENDING", "CONFIRMED"].includes(order.order_status)) {
        await connection.rollback();

        return res.status(409).json({
          message: "This order can no longer be cancelled.",
        });
      }

      // Do not cancel paid orders without a processed refund
      if (order.payment_status !== "UNPAID") {
        await connection.rollback();

        return res.status(409).json({
          message: "Paid orders cannot be cancelled until the refund is handled.",
        });
      }

      // Restore stock only if it was previously deducted
      if (order.order_status === "CONFIRMED") {
        const [items] = await connection.execute(
          `SELECT
            oi.variant_id,
            oi.quantity,
            v.stock_quantity
           FROM order_items oi
           INNER JOIN product_variants v
             ON v.id = oi.variant_id
           WHERE oi.order_id = ?
           ORDER BY oi.variant_id ASC
           FOR UPDATE`,
          [id]
        );

        for (const item of items) {
          const stockBefore = Number(item.stock_quantity);
          const quantity = Number(item.quantity);
          const stockAfter = stockBefore + quantity;

          await connection.execute(
            `UPDATE product_variants
             SET stock_quantity = ?
             WHERE id = ?`,
            [stockAfter, item.variant_id]
          );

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
             VALUES (?, ?, ?, 'RETURN', ?, ?, ?, ?)`,
            [
              item.variant_id,
              id,
              req.user.id,
              quantity,
              stockBefore,
              stockAfter,
              "Stock returned after order cancellation.",
            ]
          );
        }
      }

    } else {
      const permitted = transitions[order.order_status] || [];

      if (!permitted.includes(order_status)) {
        await connection.rollback();

        return res.status(409).json({
          message: `Cannot change order from ${order.order_status} to ${order_status}.`,
        });
      }
    }

    await connection.execute(
      `UPDATE orders
       SET order_status = ?,
           completed_at = CASE
             WHEN ? = 'COMPLETED' THEN NOW()
             ELSE completed_at
           END
       WHERE id = ?`,
      [order_status, order_status, id]
    );

    await connection.commit();

    res.json({
      message: `Order status updated to ${order_status}.`,
      order_id: Number(id),
      previous_status: order.order_status,
      order_status,
      stock_restored:
        order_status === "CANCELLED" &&
        order.order_status === "CONFIRMED",
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Order status error:", error.message);

    res.status(500).json({
      message: "Failed to update order status.",
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
};


// PATCH: Record successful payment
exports.updatePaymentStatus = async (req, res) => {
  const { id } = req.params;
  const { payment_method } = req.body || {};

  if (!/^\d+$/.test(id) || Number(id) < 1) {
    return res.status(400).json({
      message: "Invalid order ID.",
    });
  }

  if (!["CASH", "GCASH", "OTHER"].includes(payment_method)) {
    return res.status(400).json({
      message: "Please provide a valid payment method.",
    });
  }

  try {
    // Perform the update only if the order is still unpaid
    const [result] = await db.execute(
      `UPDATE orders
       SET payment_status = 'PAID',
           payment_method = ?,
           paid_at = NOW()
       WHERE id = ?
         AND payment_status = 'UNPAID'
         AND order_status <> 'CANCELLED'`,
      [payment_method, id]
    );

    if (result.affectedRows === 0) {
      const [orders] = await db.execute(
        "SELECT id FROM orders WHERE id = ?",
        [id]
      );

      if (orders.length === 0) {
        return res.status(404).json({
          message: "Order not found.",
        });
      }

      return res.status(409).json({
        message: "This order cannot be marked as paid.",
      });
    }

    res.json({
      message: "Payment recorded successfully.",
      order_id: Number(id),
      payment_status: "PAID",
      payment_method,
    });

  } catch (error) {
    console.error("Payment status error:", error.message);

    res.status(500).json({
      message: "Failed to update payment status.",
    });
  }
};
