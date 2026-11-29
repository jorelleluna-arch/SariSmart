
import { useEffect, useState } from "react";

import {
  Package,
  Search,
  Plus,
  Pencil,
  Trash2,
  Power,
  FolderOpen,
  X,
  RefreshCw,
  Store,
} from "lucide-react";

import api from "../services/api";
import DashboardSidebar from "../components/DashboardSidebar";

const emptyProduct = {
  category_id: "",
  product_name: "",
  description: "",
  image_url: "",
};

const emptyCategory = {
  category_name: "",
  description: "",
};

export default function ProductsPage() {
  const [activeTab, setActiveTab] = useState("products");

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [showProductForm, setShowProductForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);

  const [editingProductId, setEditingProductId] = useState(null);
  const [editingCategoryId, setEditingCategoryId] = useState(null);

  const [productForm, setProductForm] = useState(emptyProduct);
  const [categoryForm, setCategoryForm] = useState(emptyCategory);

  const [saving, setSaving] = useState(false);

  const [feedback, setFeedback] = useState({
    type: "",
    message: "",
  });


  // Load products and categories from MySQL through the API
  async function loadData() {
    setRefreshing(true);

    try {
      const [productResponse, categoryResponse] =
        await Promise.all([
          api.get("/products"),
          api.get("/categories"),
        ]);

      setProducts(productResponse.data);
      setCategories(categoryResponse.data);

    } catch (error) {
      console.error("Product loading error:", error);

      setFeedback({
        type: "error",
        message:
          "Unable to load products and categories. Please check the server.",
      });

    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }


  useEffect(() => {
    loadData();
  }, []);


  function showMessage(type, message) {
    setFeedback({ type, message });
  }


  // Reset product form
  function resetProductForm() {
    setProductForm(emptyProduct);
    setEditingProductId(null);
    setShowProductForm(false);
  }


  // Reset category form
  function resetCategoryForm() {
    setCategoryForm(emptyCategory);
    setEditingCategoryId(null);
    setShowCategoryForm(false);
  }


  // Add or update product
  async function handleProductSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setFeedback({ type: "", message: "" });

    try {
      const productData = {
        category_id: Number(productForm.category_id),
        product_name: productForm.product_name.trim(),
        description: productForm.description.trim(),
        image_url: productForm.image_url.trim() || null,
      };

      if (editingProductId) {
        await api.put(
          `/products/${editingProductId}`,
          productData
        );

        showMessage("success", "Product updated successfully!");

      } else {
        await api.post("/products", productData);

        showMessage("success", "Product added successfully!");
      }

      resetProductForm();
      await loadData();

    } catch (error) {
      showMessage(
        "error",
        error.response?.data?.message ||
          "Unable to save product."
      );

    } finally {
      setSaving(false);
    }
  }


  // Prepare product information for editing
  function handleEditProduct(product) {
    setProductForm({
      category_id: String(product.category_id),
      product_name: product.product_name,
      description: product.description || "",
      image_url: product.image_url || "",
    });

    setEditingProductId(product.id);
    setShowProductForm(true);

    setFeedback({ type: "", message: "" });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }


  // Activate or deactivate product
  async function handleProductStatus(product) {
    const nextStatus = !product.is_active;

    try {
      await api.patch(
        `/products/${product.id}/status`,
        { is_active: Boolean(nextStatus) }
      );

      showMessage(
        "success",
        `Product ${nextStatus ? "activated" : "deactivated"} successfully!`
      );

      await loadData();

    } catch (error) {
      showMessage(
        "error",
        error.response?.data?.message ||
          "Unable to update product status."
      );
    }
  }


  // Delete product
  async function handleDeleteProduct(product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.product_name}"?`
    );

    if (!confirmed) return;

    try {
      await api.delete(`/products/${product.id}`);

      showMessage("success", "Product deleted successfully!");

      await loadData();

    } catch (error) {
      showMessage(
        "error",
        error.response?.data?.message ||
          "Unable to delete product."
      );
    }
  }


  // Add or update category
  async function handleCategorySubmit(event) {
    event.preventDefault();

    setSaving(true);
    setFeedback({ type: "", message: "" });

    try {
      const categoryData = {
        category_name: categoryForm.category_name.trim(),
        description: categoryForm.description.trim(),
      };

      if (editingCategoryId) {
        await api.put(
          `/categories/${editingCategoryId}`,
          categoryData
        );

        showMessage("success", "Category updated successfully!");

      } else {
        await api.post("/categories", categoryData);

        showMessage("success", "Category added successfully!");
      }

      resetCategoryForm();
      await loadData();

    } catch (error) {
      showMessage(
        "error",
        error.response?.data?.message ||
          "Unable to save category."
      );

    } finally {
      setSaving(false);
    }
  }


  // Prepare category for editing
  function handleEditCategory(category) {
    setCategoryForm({
      category_name: category.category_name,
      description: category.description || "",
    });

    setEditingCategoryId(category.id);
    setShowCategoryForm(true);

    setFeedback({ type: "", message: "" });
  }


  // Activate or deactivate category
  async function handleCategoryStatus(category) {
    const nextStatus = !category.is_active;

    try {
      await api.patch(
        `/categories/${category.id}/status`,
        { is_active: Boolean(nextStatus) }
      );

      showMessage(
        "success",
        `Category ${nextStatus ? "activated" : "deactivated"} successfully!`
      );

      await loadData();

    } catch (error) {
      showMessage(
        "error",
        error.response?.data?.message ||
          "Unable to update category status."
      );
    }
  }


  // Delete category
  async function handleDeleteCategory(category) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.category_name}"?`
    );

    if (!confirmed) return;

    try {
      await api.delete(`/categories/${category.id}`);

      showMessage("success", "Category deleted successfully!");

      await loadData();

    } catch (error) {
      showMessage(
        "error",
        error.response?.data?.message ||
          "Unable to delete category."
      );
    }
  }


  // Product search and filtering
  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.product_name
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      (product.category_name || "")
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesCategory =
      categoryFilter === "all" ||
      String(product.category_id) === categoryFilter;

    return matchesSearch && matchesCategory;
  });


  const activeProducts = products.filter(
    (product) => Boolean(product.is_active)
  ).length;

  const activeCategories = categories.filter(
    (category) => Boolean(category.is_active)
  ).length;


  function formatDate(date) {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }


  return (
    <div className="min-h-screen bg-[#FAF9F4] md:flex">

      <DashboardSidebar />

      <main className="min-w-0 flex-1 px-5 py-7 md:px-9 md:py-9">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#D48A43]">
              Store Management
            </p>

            <h1 className="mt-2 text-3xl font-extrabold text-[#24372D]">
              Products and Categories
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Organize and manage your store's product catalog.
            </p>
          </div>

          <button
            onClick={loadData}
            disabled={refreshing}
            className="flex items-center gap-2 rounded-xl border border-[#E7E4D9] bg-white px-4 py-3 text-sm font-semibold text-[#244B35] hover:bg-[#E8EFE8] disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

        </div>


        {/* Feedback */}
        {feedback.message && (
          <div
            className={`mt-6 rounded-xl border p-4 text-sm ${
              feedback.type === "success"
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {feedback.message}
          </div>
        )}


        {/* Summary Cards */}
        <section className="mt-8 grid gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-[#E7E4D9] bg-white p-5">
            <Package className="text-[#244B35]" size={23} />

            <p className="mt-4 text-sm text-gray-500">
              Total Products
            </p>

            <h2 className="mt-1 text-2xl font-extrabold text-[#24372D]">
              {loading ? "..." : products.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-[#E7E4D9] bg-white p-5">
            <Store className="text-[#244B35]" size={23} />

            <p className="mt-4 text-sm text-gray-500">
              Active Products
            </p>

            <h2 className="mt-1 text-2xl font-extrabold text-[#24372D]">
              {loading ? "..." : activeProducts}
            </h2>
          </div>

          <div className="rounded-2xl border border-[#E7E4D9] bg-white p-5">
            <FolderOpen className="text-[#244B35]" size={23} />

            <p className="mt-4 text-sm text-gray-500">
              Active Categories
            </p>

            <h2 className="mt-1 text-2xl font-extrabold text-[#24372D]">
              {loading ? "..." : activeCategories}
            </h2>
          </div>

        </section>


        {/* Tabs */}
        <div className="mt-9 flex gap-3 border-b border-[#E7E4D9]">

          <button
            onClick={() => {
              setActiveTab("products");
              resetCategoryForm();
            }}
            className={`border-b-2 px-4 py-3 text-sm font-bold ${
              activeTab === "products"
                ? "border-[#244B35] text-[#244B35]"
                : "border-transparent text-gray-400"
            }`}
          >
            Products
          </button>

          <button
            onClick={() => {
              setActiveTab("categories");
              resetProductForm();
            }}
            className={`border-b-2 px-4 py-3 text-sm font-bold ${
              activeTab === "categories"
                ? "border-[#244B35] text-[#244B35]"
                : "border-transparent text-gray-400"
            }`}
          >
            Categories
          </button>

        </div>


        {/* PRODUCTS SECTION */}
        {activeTab === "products" && (
          <section className="mt-7">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <div>
                <h2 className="text-xl font-bold text-[#24372D]">
                  Product List
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  View and manage your registered products.
                </p>
              </div>

              <button
                onClick={() => {
                  resetProductForm();
                  setShowProductForm(true);
                }}
                className="flex items-center gap-2 rounded-xl bg-[#244B35] px-5 py-3 text-sm font-semibold text-white hover:bg-[#193A28]"
              >
                <Plus size={18} />
                Add Product
              </button>

            </div>


            {/* Product Form */}
            {showProductForm && (
              <div className="mt-6 rounded-2xl border border-[#E7E4D9] bg-white p-6 shadow-sm">

                <div className="mb-6 flex items-center justify-between">

                  <div>
                    <h3 className="text-lg font-bold text-[#24372D]">
                      {editingProductId
                        ? "Edit Product"
                        : "Add New Product"}
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      Enter the basic product information.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                  >
                    <X size={20} />
                  </button>

                </div>

                <form
                  onSubmit={handleProductSubmit}
                  className="grid gap-5 md:grid-cols-2"
                >

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Product Name *
                    </label>

                    <input
                      value={productForm.product_name}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          product_name: e.target.value,
                        })
                      }
                      placeholder="Example: Instant Coffee"
                      maxLength={150}
                      required
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35]"
                    />
                  </div>


                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Category *
                    </label>

                    <select
                      value={productForm.category_id}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          category_id: e.target.value,
                        })
                      }
                      required
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#244B35]"
                    >

                      <option value="">
                        Select a category
                      </option>

                      {categories.map((category) => (
                        <option
                          key={category.id}
                          value={category.id}
                        >
                          {category.category_name}
                          {!category.is_active ? " (Inactive)" : ""}
                        </option>
                      ))}

                    </select>
                  </div>


                  <div className="md:col-span-2">

                    <label className="mb-2 block text-sm font-semibold">
                      Description
                    </label>

                    <textarea
                      value={productForm.description}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="Enter product description..."
                      rows={3}
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35]"
                    />

                  </div>


                  <div className="md:col-span-2">

                    <label className="mb-2 block text-sm font-semibold">
                      Product Image URL
                    </label>

                    <input
                      type="url"
                      value={productForm.image_url}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          image_url: e.target.value,
                        })
                      }
                      placeholder="https://example.com/product.jpg"
                      maxLength={1000}
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35]"
                    />

                    <p className="mt-1 text-xs text-gray-400">
                      Optional. You can leave this empty for now.
                    </p>

                  </div>


                  <div className="flex flex-wrap gap-3 md:col-span-2">

                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-[#244B35] px-6 py-3 text-sm font-semibold text-white hover:bg-[#193A28] disabled:opacity-60"
                    >
                      {saving
                        ? "Saving..."
                        : editingProductId
                          ? "Update Product"
                          : "Save Product"}
                    </button>

                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="rounded-xl border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-500 hover:bg-gray-50"
                    >
                      Cancel
                    </button>

                  </div>

                </form>

              </div>
            )}


            {/* Search and Filter */}
            <div className="mt-7 flex flex-wrap gap-3">

              <div className="relative min-w-0 flex-1">

                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products..."
                  className="w-full rounded-xl border border-[#E7E4D9] bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-[#244B35]"
                />

              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-[#E7E4D9] bg-white px-4 py-3 text-sm outline-none"
              >
                <option value="all">All Categories</option>

                {categories.map((category) => (
                  <option key={category.id} value={String(category.id)}>
                    {category.category_name}
                  </option>
                ))}

              </select>

            </div>


            {/* Product Table */}
            <div className="mt-5 overflow-hidden rounded-2xl border border-[#E7E4D9] bg-white shadow-sm">

              {loading ? (
                <p className="p-8 text-center text-sm text-gray-500">
                  Loading products...
                </p>

              ) : filteredProducts.length === 0 ? (
                <div className="p-10 text-center">

                  <Package
                    size={38}
                    className="mx-auto text-gray-300"
                  />

                  <p className="mt-4 font-semibold text-gray-600">
                    No products found.
                  </p>

                  <p className="mt-1 text-sm text-gray-400">
                    Try another search or add your first product.
                  </p>

                </div>

              ) : (

                <div className="overflow-x-auto">

                  <table className="w-full text-left text-sm">

                    <thead className="bg-[#F6F7F2] text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-5 py-4">Product</th>
                        <th className="px-5 py-4">Category</th>
                        <th className="px-5 py-4">Date Added</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4">Actions</th>
                      </tr>
                    </thead>

                    <tbody>

                      {filteredProducts.map((product) => (

                        <tr
                          key={product.id}
                          className="border-t border-[#E7E4D9] hover:bg-[#FAF9F4]"
                        >

                          <td className="px-5 py-4">

                            <div className="flex items-center gap-3">

                              {product.image_url ? (
                                <img
                                  src={product.image_url}
                                  alt={product.product_name}
                                  className="h-11 w-11 rounded-lg border border-gray-100 object-contain"
                                />
                              ) : (
                                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#E8EFE8] text-[#244B35]">
                                  <Package size={21} />
                                </div>
                              )}

                              <div>
                                <p className="font-bold text-[#24372D]">
                                  {product.product_name}
                                </p>

                                <p className="mt-1 max-w-52 truncate text-xs text-gray-400">
                                  {product.description || "No description"}
                                </p>
                              </div>

                            </div>

                          </td>

                          <td className="px-5 py-4 text-gray-600">
                            {product.category_name}
                          </td>

                          <td className="px-5 py-4 text-gray-500">
                            {formatDate(product.created_at)}
                          </td>

                          <td className="px-5 py-4">

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                product.is_active
                                  ? "bg-green-100 text-green-700"
                                  : "bg-gray-100 text-gray-500"
                              }`}
                            >
                              {product.is_active ? "Active" : "Inactive"}
                            </span>

                          </td>

                          <td className="px-5 py-4">

                            <div className="flex items-center gap-2">

                              <button
                                type="button"
                                onClick={() => handleEditProduct(product)}
                                title="Edit product"
                                className="rounded-lg border border-gray-200 p-2 text-blue-600 hover:bg-blue-50"
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleProductStatus(product)}
                                title={product.is_active ? "Deactivate product" : "Activate product"}
                                className="rounded-lg border border-gray-200 p-2 text-amber-600 hover:bg-amber-50"
                              >
                                <Power size={16} />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(product)}
                                title="Delete product"
                                className="rounded-lg border border-gray-200 p-2 text-red-600 hover:bg-red-50"
                              >
                                <Trash2 size={16} />
                              </button>

                            </div>

                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              )}

            </div>

            <p className="mt-3 text-xs text-gray-400">
              Showing {filteredProducts.length} of {products.length} products.
            </p>

          </section>
        )}


        {/* CATEGORIES SECTION */}
        {activeTab === "categories" && (
          <section className="mt-7">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <div>
                <h2 className="text-xl font-bold text-[#24372D]">
                  Category Management
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Organize your store products by category.
                </p>
              </div>

              <button
                onClick={() => {
                  resetCategoryForm();
                  setShowCategoryForm(true);
                }}
                className="flex items-center gap-2 rounded-xl bg-[#244B35] px-5 py-3 text-sm font-semibold text-white hover:bg-[#193A28]"
              >
                <Plus size={18} />
                Add Category
              </button>

            </div>


            {/* Category Form */}
            {showCategoryForm && (
              <div className="mt-6 rounded-2xl border border-[#E7E4D9] bg-white p-6 shadow-sm">

                <div className="mb-6 flex items-center justify-between">

                  <h3 className="text-lg font-bold text-[#24372D]">
                    {editingCategoryId
                      ? "Edit Category"
                      : "Add New Category"}
                  </h3>

                  <button
                    onClick={resetCategoryForm}
                    className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                  >
                    <X size={20} />
                  </button>

                </div>

                <form
                  onSubmit={handleCategorySubmit}
                  className="space-y-5"
                >

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Category Name *
                    </label>

                    <input
                      value={categoryForm.category_name}
                      onChange={(e) =>
                        setCategoryForm({
                          ...categoryForm,
                          category_name: e.target.value,
                        })
                      }
                      placeholder="Example: Beverages"
                      maxLength={100}
                      required
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Description
                    </label>

                    <textarea
                      value={categoryForm.description}
                      onChange={(e) =>
                        setCategoryForm({
                          ...categoryForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="Describe this category..."
                      rows={3}
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-3">

                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-[#244B35] px-6 py-3 text-sm font-semibold text-white hover:bg-[#193A28] disabled:opacity-60"
                    >
                      {saving
                        ? "Saving..."
                        : editingCategoryId
                          ? "Update Category"
                          : "Save Category"}
                    </button>

                    <button
                      type="button"
                      onClick={resetCategoryForm}
                      className="rounded-xl border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-500 hover:bg-gray-50"
                    >
                      Cancel
                    </button>

                  </div>

                </form>

              </div>
            )}


            {/* Category Table */}
            <div className="mt-7 overflow-hidden rounded-2xl border border-[#E7E4D9] bg-white shadow-sm">

              {loading ? (
                <p className="p-8 text-center text-sm text-gray-500">
                  Loading categories...
                </p>

              ) : categories.length === 0 ? (
                <p className="p-8 text-center text-sm text-gray-500">
                  No categories found.
                </p>

              ) : (

                <div className="overflow-x-auto">

                  <table className="w-full text-left text-sm">

                    <thead className="bg-[#F6F7F2] text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-5 py-4">Category</th>
                        <th className="px-5 py-4">Description</th>
                        <th className="px-5 py-4">Products</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4">Actions</th>
                      </tr>
                    </thead>

                    <tbody>

                      {categories.map((category) => {

                        const productCount = products.filter(
                          (product) =>
                            Number(product.category_id) ===
                            Number(category.id)
                        ).length;

                        return (

                          <tr
                            key={category.id}
                            className="border-t border-[#E7E4D9] hover:bg-[#FAF9F4]"
                          >

                            <td className="px-5 py-4 font-bold text-[#24372D]">
                              {category.category_name}
                            </td>

                            <td className="max-w-64 truncate px-5 py-4 text-gray-500">
                              {category.description || "No description"}
                            </td>

                            <td className="px-5 py-4 text-gray-600">
                              {productCount}
                            </td>

                            <td className="px-5 py-4">

                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  category.is_active
                                    ? "bg-green-100 text-green-700"
                                    : "bg-gray-100 text-gray-500"
                                }`}
                              >
                                {category.is_active ? "Active" : "Inactive"}
                              </span>

                            </td>

                            <td className="px-5 py-4">

                              <div className="flex items-center gap-2">

                                <button
                                  type="button"
                                  onClick={() => handleEditCategory(category)}
                                  title="Edit category"
                                  className="rounded-lg border border-gray-200 p-2 text-blue-600 hover:bg-blue-50"
                                >
                                  <Pencil size={16} />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleCategoryStatus(category)}
                                  title={category.is_active ? "Deactivate category" : "Activate category"}
                                  className="rounded-lg border border-gray-200 p-2 text-amber-600 hover:bg-amber-50"
                                >
                                  <Power size={16} />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDeleteCategory(category)}
                                  title="Delete category"
                                  className="rounded-lg border border-gray-200 p-2 text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 size={16} />
                                </button>

                              </div>

                            </td>

                          </tr>

                        );
                      })}

                    </tbody>

                  </table>

                </div>

              )}

            </div>

          </section>
        )}

      </main>

    </div>
  );
}
