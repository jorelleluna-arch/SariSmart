
const db = require("../config/db");


// GET: Retrieve all products
exports.getProducts = async (req, res) => {
  try {
    const { category_id, search } = req.query;

    let sql = `
      SELECT
        p.id,
        p.category_id,
        c.category_name,
        p.product_name,
        p.description,
        p.image_url,
        p.is_active,
        p.created_at,
        p.updated_at
      FROM products p
      INNER JOIN categories c ON p.category_id = c.id
      WHERE 1 = 1
    `;

    const params = [];

    if (category_id !== undefined) {
      const categoryId = Number(category_id);

      if (!Number.isInteger(categoryId) || categoryId < 1) {
        return res.status(400).json({
          message: "Invalid category ID.",
        });
      }

      sql += " AND p.category_id = ?";
      params.push(categoryId);
    }

    if (search !== undefined) {
      if (typeof search !== "string") {
        return res.status(400).json({
          message: "Invalid search value.",
        });
      }

      if (search.trim()) {
        sql += " AND p.product_name LIKE ?";
        params.push(`%${search.trim()}%`);
      }
    }

    sql += " ORDER BY p.id DESC";

    const [products] = await db.execute(sql, params);

    res.json(products);

  } catch (error) {
    console.error("Get products error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve products.",
    });
  }
};


// GET: Retrieve one product
exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id) || Number(id) < 1) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    const [products] = await db.execute(
      `SELECT
        p.*,
        c.category_name
       FROM products p
       INNER JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [id]
    );

    if (products.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.json(products[0]);

  } catch (error) {
    console.error("Get product error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve product.",
    });
  }
};


// POST: Create a new product
exports.createProduct = async (req, res) => {
  try {
    const {
      category_id,
      product_name,
      description,
      image_url,
    } = req.body;

    const categoryId = Number(category_id);

    if (!Number.isInteger(categoryId) || categoryId < 1) {
      return res.status(400).json({
        message: "Please select a valid category.",
      });
    }

    if (
      typeof product_name !== "string" ||
      !product_name.trim() ||
      product_name.trim().length > 150
    ) {
      return res.status(400).json({
        message: "Please enter a valid product name (maximum 150 characters).",
      });
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid product description.",
      });
    }

    if (
      image_url !== undefined &&
      image_url !== null &&
      (typeof image_url !== "string" || image_url.length > 1000)
    ) {
      return res.status(400).json({
        message: "Invalid product image URL.",
      });
    }

    // Check if the category exists and is active
    const [categories] = await db.execute(
      `SELECT id FROM categories
       WHERE id = ? AND is_active = TRUE`,
      [categoryId]
    );

    if (categories.length === 0) {
      return res.status(400).json({
        message: "Category not found or inactive.",
      });
    }

    const [result] = await db.execute(
      `INSERT INTO products
        (category_id, product_name, description, image_url)
       VALUES (?, ?, ?, ?)`,
      [
        categoryId,
        product_name.trim(),
        description?.trim() || null,
        image_url?.trim() || null,
      ]
    );

    res.status(201).json({
      message: "Product created successfully.",
      product_id: result.insertId,
    });

  } catch (error) {
    console.error("Create product error:", error.message);

    res.status(500).json({
      message: "Failed to create product.",
    });
  }
};


// PUT: Update an existing product
exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      category_id,
      product_name,
      description,
      image_url,
    } = req.body;

    if (!/^\d+$/.test(id) || Number(id) < 1) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    const categoryId = Number(category_id);

    if (!Number.isInteger(categoryId) || categoryId < 1) {
      return res.status(400).json({
        message: "Please select a valid category.",
      });
    }

    if (
      typeof product_name !== "string" ||
      !product_name.trim() ||
      product_name.trim().length > 150
    ) {
      return res.status(400).json({
        message: "Please enter a valid product name.",
      });
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid product description.",
      });
    }

    if (
      image_url !== undefined &&
      image_url !== null &&
      (typeof image_url !== "string" || image_url.length > 1000)
    ) {
      return res.status(400).json({
        message: "Invalid product image URL.",
      });
    }

    // Check if the product exists
    const [existingProducts] = await db.execute(
      "SELECT id FROM products WHERE id = ?",
      [id]
    );

    if (existingProducts.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    // Check if the new category is active
    const [categories] = await db.execute(
      `SELECT id FROM categories
       WHERE id = ? AND is_active = TRUE`,
      [categoryId]
    );

    if (categories.length === 0) {
      return res.status(400).json({
        message: "Category not found or inactive.",
      });
    }

    await db.execute(
      `UPDATE products
       SET category_id = ?,
           product_name = ?,
           description = ?,
           image_url = ?
       WHERE id = ?`,
      [
        categoryId,
        product_name.trim(),
        description?.trim() || null,
        image_url?.trim() || null,
        id,
      ]
    );

    res.json({
      message: "Product updated successfully.",
    });

  } catch (error) {
    console.error("Update product error:", error.message);

    res.status(500).json({
      message: "Failed to update product.",
    });
  }
};


// PATCH: Activate or deactivate a product
exports.updateProductStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    if (!/^\d+$/.test(id) || Number(id) < 1) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    if (typeof is_active !== "boolean") {
      return res.status(400).json({
        message: "is_active must be true or false.",
      });
    }

    const [existing] = await db.execute(
      "SELECT id FROM products WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    await db.execute(
      "UPDATE products SET is_active = ? WHERE id = ?",
      [is_active, id]
    );

    res.json({
      message: `Product ${is_active ? "activated" : "deactivated"} successfully.`,
    });

  } catch (error) {
    console.error("Product status error:", error.message);

    res.status(500).json({
      message: "Failed to update product status.",
    });
  }
};


// DELETE: Delete a product without variants
exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id) || Number(id) < 1) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    const [existing] = await db.execute(
      "SELECT id FROM products WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    // Check whether the product already has variants
    const [variants] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM product_variants
       WHERE product_id = ?`,
      [id]
    );

    if (variants[0].total > 0) {
      return res.status(409).json({
        message: "Cannot delete a product that has variants. Deactivate it instead.",
      });
    }

    await db.execute(
      "DELETE FROM products WHERE id = ?",
      [id]
    );

    res.json({
      message: "Product deleted successfully.",
    });

  } catch (error) {
    console.error("Delete product error:", error.message);

    res.status(500).json({
      message: "Failed to delete product.",
    });
  }
};
