
const db = require("../config/db");


// Validate date format and actual calendar date
function isValidDate(value) {
  if (typeof value !== "string") {
    return false;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}


// GET: Daily sales summary

exports.getDailySales = async (req, res) => {
  try {
    const { date } = req.query;

    if (date !== undefined && !isValidDate(date)) {
      return res.status(400).json({
        message: "Please provide a valid date using YYYY-MM-DD.",
      });
    }

    const reportDate = date || null;

    // Orders created on the selected date
    const [orderStats] = await db.execute(
      `SELECT
        COALESCE(?, CURDATE()) AS report_date,
        COUNT(*) AS total_orders,

        COALESCE(SUM(
          CASE
            WHEN order_status = 'PENDING'
            THEN 1 ELSE 0
          END
        ), 0) AS pending_orders

       FROM orders
       WHERE DATE(created_at) = COALESCE(?, CURDATE())`,
      [reportDate, reportDate]
    );

    // Payments received on the selected date
    const [paidStats] = await db.execute(
      `SELECT
        COUNT(*) AS paid_orders,
        COALESCE(SUM(total_amount), 0) AS total_revenue

       FROM orders
       WHERE DATE(paid_at) = COALESCE(?, CURDATE())
         AND payment_status = 'PAID'
         AND order_status <> 'CANCELLED'`,
      [reportDate]
    );

    // Products sold in paid transactions on the selected date
    const [items] = await db.execute(
      `SELECT
        COALESCE(SUM(oi.quantity), 0) AS items_sold

       FROM order_items oi

       INNER JOIN orders o
         ON o.id = oi.order_id

       WHERE DATE(o.paid_at) = COALESCE(?, CURDATE())
         AND o.payment_status = 'PAID'
         AND o.order_status <> 'CANCELLED'`,
      [reportDate]
    );

    res.json({
      ...orderStats[0],
      ...paidStats[0],
      items_sold: items[0].items_sold,
    });

  } catch (error) {
    console.error("Daily sales error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve daily sales report.",
    });
  }
};


// GET: Top-selling products

exports.getTopSellingProducts = async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    if (
      (start_date === undefined) !==
      (end_date === undefined)
    ) {
      return res.status(400).json({
        message: "Please provide both start_date and end_date.",
      });
    }

    if (
      start_date !== undefined &&
      (!isValidDate(start_date) || !isValidDate(end_date))
    ) {
      return res.status(400).json({
        message: "Invalid date range. Use YYYY-MM-DD.",
      });
    }

    if (
      start_date !== undefined &&
      start_date > end_date
    ) {
      return res.status(400).json({
        message: "Start date cannot be later than end date.",
      });
    }

    const startDate = start_date || null;
    const endDate = end_date || null;

    const [products] = await db.execute(
      `SELECT
        oi.variant_id,
        oi.product_name,
        oi.variant_name,
        oi.unit_label,

        SUM(oi.quantity) AS quantity_sold,
        SUM(oi.line_total) AS total_revenue

       FROM order_items oi

       INNER JOIN orders o
         ON o.id = oi.order_id

       WHERE o.paid_at IS NOT NULL
         AND o.payment_status = 'PAID'
         AND o.order_status <> 'CANCELLED'
         AND DATE(o.paid_at)
             BETWEEN COALESCE(?, CURDATE())
             AND COALESCE(?, CURDATE())

       GROUP BY
         oi.variant_id,
         oi.product_name,
         oi.variant_name,
         oi.unit_label

       ORDER BY quantity_sold DESC,
                total_revenue DESC

       LIMIT 10`,
      [startDate, endDate]
    );

    res.json(products);

  } catch (error) {
    console.error("Top-selling report error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve top-selling products.",
    });
  }
};


// GET: Products that reached zero stock through sales
exports.getOutOfStockLogs = async (req, res) => {
  try {
    const { date } = req.query;

    if (date !== undefined && !isValidDate(date)) {
      return res.status(400).json({
        message: "Please provide a valid date using YYYY-MM-DD.",
      });
    }

    const reportDate = date || null;

    const [logs] = await db.execute(
      `SELECT
        m.id AS movement_id,
        p.product_name,
        v.variant_name,
        v.unit_label,
        m.stock_before,
        m.quantity_change,
        m.stock_after,
        m.created_at,
        o.order_number,
        u.full_name AS performed_by

       FROM inventory_movements m

       INNER JOIN product_variants v
         ON v.id = m.variant_id

       INNER JOIN products p
         ON p.id = v.product_id

       INNER JOIN users u
         ON u.id = m.performed_by_user_id

       LEFT JOIN orders o
         ON o.id = m.order_id

       WHERE m.movement_type = 'SALE'
         AND m.stock_after = 0
         AND DATE(m.created_at) = COALESCE(?, CURDATE())

       ORDER BY m.created_at DESC`,
      [reportDate]
    );

    res.json(logs);

  } catch (error) {
    console.error("Out-of-stock logs error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve out-of-stock logs.",
    });
  }
};
