
const db = require("../config/db");

// GET: Retrieve all categories
exports.getCategories = async (req, res) => {
  try {
    const [categories] = await db.execute(
      "SELECT * FROM categories ORDER BY category_name ASC"
    );

    res.json(categories);
  } catch (error) {
    console.error("Get categories error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve categories.",
    });
  }
};


// POST: Create a new category
exports.createCategory = async (req, res) => {
  try {
    const { category_name, description } = req.body;

    if (
      typeof category_name !== "string" ||
      !category_name.trim() ||
      category_name.trim().length > 100
    ) {
      return res.status(400).json({
        message: "Please enter a valid category name (maximum 100 characters).",
      });
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid category description.",
      });
    }

    const [result] = await db.execute(
      `INSERT INTO categories (category_name, description)
       VALUES (?, ?)`,
      [
        category_name.trim(),
        description?.trim() || null,
      ]
    );

    res.status(201).json({
      message: "Category created successfully.",
      category_id: result.insertId,
    });

  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This category already exists.",
      });
    }

    console.error("Create category error:", error.message);

    res.status(500).json({
      message: "Failed to create category.",
    });
  }
};


// PUT: Update an existing category
exports.updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { category_name, description } = req.body;

    if (!/^\d+$/.test(id) || Number(id) < 1) {
      return res.status(400).json({
        message: "Invalid category ID.",
      });
    }

    if (
      typeof category_name !== "string" ||
      !category_name.trim() ||
      category_name.trim().length > 100
    ) {
      return res.status(400).json({
        message: "Please enter a valid category name.",
      });
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid category description.",
      });
    }

    const [existing] = await db.execute(
      "SELECT id FROM categories WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        message: "Category not found.",
      });
    }

    await db.execute(
      `UPDATE categories
       SET category_name = ?, description = ?
       WHERE id = ?`,
      [
        category_name.trim(),
        description?.trim() || null,
        id,
      ]
    );

    res.json({
      message: "Category updated successfully.",
    });

  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This category name is already being used.",
      });
    }

    console.error("Update category error:", error.message);

    res.status(500).json({
      message: "Failed to update category.",
    });
  }
};


// PATCH: Activate or deactivate a category
exports.updateCategoryStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    if (!/^\d+$/.test(id) || Number(id) < 1) {
      return res.status(400).json({
        message: "Invalid category ID.",
      });
    }

    if (typeof is_active !== "boolean") {
      return res.status(400).json({
        message: "is_active must be true or false.",
      });
    }

    const [existing] = await db.execute(
      "SELECT id FROM categories WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        message: "Category not found.",
      });
    }

    await db.execute(
      "UPDATE categories SET is_active = ? WHERE id = ?",
      [is_active, id]
    );

    res.json({
      message: `Category ${is_active ? "activated" : "deactivated"} successfully.`,
    });

  } catch (error) {
    console.error("Category status error:", error.message);

    res.status(500).json({
      message: "Failed to update category status.",
    });
  }
};


// DELETE: Delete a category without associated products
exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id) || Number(id) < 1) {
      return res.status(400).json({
        message: "Invalid category ID.",
      });
    }

    const [existing] = await db.execute(
      "SELECT id FROM categories WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        message: "Category not found.",
      });
    }

    const [products] = await db.execute(
      "SELECT COUNT(*) AS total FROM products WHERE category_id = ?",
      [id]
    );

    if (products[0].total > 0) {
      return res.status(409).json({
        message: "Cannot delete a category that contains products. Deactivate it instead.",
      });
    }

    await db.execute(
      "DELETE FROM categories WHERE id = ?",
      [id]
    );

    res.json({
      message: "Category deleted successfully.",
    });

  } catch (error) {
    console.error("Delete category error:", error.message);

    res.status(500).json({
      message: "Failed to delete category.",
    });
  }
};
