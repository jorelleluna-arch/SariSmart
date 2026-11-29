
import { useEffect, useState } from "react";

import {
  Boxes,
  Package,
  AlertTriangle,
  PackageX,
  Plus,
  Pencil,
  Power,
  Trash2,
  RefreshCw,
  History,
  X,
  ArrowDownToLine,
  SlidersHorizontal,
  Store,
} from "lucide-react";

import api from "../services/api";
import DashboardSidebar from "../components/DashboardSidebar";


const emptyVariant = {
  variant_name: "",
  sku: "",
  unit_label: "piece",
  retail_price: "",
  low_stock_threshold: 5,
};

function formatMoney(amount) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(amount || 0));
}


// Reusable summary card
function SummaryCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-[#E7E4D9] bg-white p-5 shadow-sm">

      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>

          <h2 className="mt-3 text-2xl font-extrabold text-[#24372D]">
            {value}
          </h2>
        </div>

        <div className="rounded-xl bg-[#E8EFE8] p-3 text-[#244B35]">
          <Icon size={23} />
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-400">
        {description}
      </p>

    </div>
  );
}


// Stock status badge
function StockBadge({ variant }) {
  let label = "In Stock";
  let style = "bg-green-100 text-green-700";

  if (!variant.is_active) {
    label = "Inactive";
    style = "bg-gray-100 text-gray-500";
  } else if (variant.stock_status === "OUT_OF_STOCK") {
    label = "Out of Stock";
    style = "bg-red-100 text-red-700";
  } else if (variant.stock_status === "LOW_STOCK") {
    label = "Low Stock";
    style = "bg-amber-100 text-amber-700";
  }

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${style}`}>
      {label}
    </span>
  );
}


export default function InventoryPage() {

  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState("");

  const [variants, setVariants] = useState([]);

  const [summary, setSummary] = useState({
    total_variants: 0,
    low_stock: 0,
    out_of_stock: 0,
    in_stock: 0,
  });

  const [lowStock, setLowStock] = useState([]);
  const [outOfStock, setOutOfStock] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [variantLoading, setVariantLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [feedback, setFeedback] = useState({
    type: "",
    message: "",
  });


  // Variant form
  const [showVariantForm, setShowVariantForm] = useState(false);
  const [editingVariantId, setEditingVariantId] = useState(null);
  const [variantForm, setVariantForm] = useState(emptyVariant);


  // Stock operation form
  const [stockAction, setStockAction] = useState("");
  const [stockVariant, setStockVariant] = useState(null);

  const [stockForm, setStockForm] = useState({
    quantity: "",
    notes: "",
  });


  // History modal
  const [historyVariant, setHistoryVariant] = useState(null);
  const [historyRecords, setHistoryRecords] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);


  function showMessage(type, message) {
    setFeedback({ type, message });
  }


  // Load page information
  async function loadData(preferredProductId = selectedProductId) {
    setRefreshing(true);

    try {
      const [
        productResponse,
        summaryResponse,
        lowResponse,
        outResponse,
      ] = await Promise.all([
        api.get("/products"),
        api.get("/inventory/summary"),
        api.get("/inventory/low-stock"),
        api.get("/inventory/out-of-stock"),
      ]);

      const productList = productResponse.data;

      setProducts(productList);
      setSummary(summaryResponse.data);
      setLowStock(lowResponse.data);
      setOutOfStock(outResponse.data);

      // Only active products can receive new variants
      const activeProducts = productList.filter(
        (product) => Boolean(product.is_active)
      );

      const selectedExists = activeProducts.some(
        (product) => String(product.id) === String(preferredProductId)
      );

      const nextProductId = selectedExists
        ? String(preferredProductId)
        : activeProducts[0]
          ? String(activeProducts[0].id)
          : "";

      setSelectedProductId(nextProductId);

      if (nextProductId) {
        const response = await api.get(
          `/variants/product/${nextProductId}`
        );

        setVariants(response.data);
      } else {
        setVariants([]);
      }

    } catch (error) {
      console.error("Inventory loading error:", error);

      showMessage(
        "error",
        error.response?.data?.message ||
          "Unable to load inventory information."
      );

    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }


  useEffect(() => {
    loadData("");
  }, []);


  // Select another product
  async function handleProductChange(productId) {
    setSelectedProductId(productId);
    setVariants([]);

    if (!productId) return;

    setVariantLoading(true);

    try {
      const response = await api.get(
        `/variants/product/${productId}`
      );

      setVariants(response.data);

    } catch (error) {
      showMessage(
        "error",
        error.response?.data?.message ||
          "Unable to load product variants."
      );

    } finally {
      setVariantLoading(false);
    }
  }


  // Reset variant form
  function resetVariantForm() {
    setVariantForm(emptyVariant);
    setEditingVariantId(null);
    setShowVariantForm(false);
  }


  // Create or update variant
  async function handleVariantSubmit(event) {
    event.preventDefault();

    if (!selectedProductId) {
      showMessage("error", "Please select a product first.");
      return;
    }

    setSaving(true);
    setFeedback({ type: "", message: "" });

    try {
      const data = {
        variant_name: variantForm.variant_name.trim(),
        sku: variantForm.sku.trim() || null,
        unit_label: variantForm.unit_label.trim(),
        retail_price: Number(variantForm.retail_price),
        low_stock_threshold: Number(
          variantForm.low_stock_threshold
        ),
      };

      if (editingVariantId) {
        await api.put(
          `/variants/${editingVariantId}`,
          data
        );

        showMessage(
          "success",
          "Product variant updated successfully."
        );

      } else {
        await api.post(
          `/variants/product/${selectedProductId}`,
          data
        );

        showMessage(
          "success",
          "Product variant added successfully. Initial stock is zero."
        );
      }

      resetVariantForm();

      await loadData(selectedProductId);

    } catch (error) {
      showMessage(
        "error",
        error.response?.data?.message ||
          "Unable to save product variant."
      );

    } finally {
      setSaving(false);
    }
  }


  // Edit variant
  function handleEditVariant(variant) {
    setVariantForm({
      variant_name: variant.variant_name,
      sku: variant.sku || "",
      unit_label: variant.unit_label,
      retail_price: String(variant.retail_price),
      low_stock_threshold: String(
        variant.low_stock_threshold
      ),
    });

    setEditingVariantId(variant.id);
    setShowVariantForm(true);

    setFeedback({ type: "", message: "" });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }


  // Activate or deactivate variant
  async function handleVariantStatus(variant) {
    const nextStatus = !Boolean(variant.is_active);

    try {
      await api.patch(
        `/variants/${variant.id}/status`,
        { is_active: nextStatus }
      );

      showMessage(
        "success",
        `Variant ${nextStatus ? "activated" : "deactivated"} successfully.`
      );

      await loadData(selectedProductId);

    } catch (error) {
      showMessage(
        "error",
        error.response?.data?.message ||
          "Unable to update variant status."
      );
    }
  }


  // Delete an unused variant
  async function handleDeleteVariant(variant) {
    const confirmed = window.confirm(
      `Delete ${variant.variant_name}? This is only allowed when there is no stock or transaction history.`
    );

    if (!confirmed) return;

    try {
      await api.delete(`/variants/${variant.id}`);

      showMessage(
        "success",
        "Product variant deleted successfully."
      );

      await loadData(selectedProductId);

    } catch (error) {
      showMessage(
        "error",
        error.response?.data?.message ||
          "Unable to delete product variant."
      );
    }
  }


  // Open stock operation form
  function openStockForm(action, variant) {
    setStockAction(action);
    setStockVariant(variant);

    setStockForm({
      quantity: action === "adjust"
        ? String(variant.stock_quantity)
        : "",
      notes: "",
    });

    setFeedback({ type: "", message: "" });
  }


  function closeStockForm() {
    setStockAction("");
    setStockVariant(null);

    setStockForm({
      quantity: "",
      notes: "",
    });
  }


  // Restock or adjust inventory
  async function handleStockSubmit(event) {
    event.preventDefault();

    if (!stockVariant) return;

    const quantity = Number(stockForm.quantity);

    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      showMessage(
        "error",
        "Please enter a valid non-negative whole number."
      );

      return;
    }

    if (stockAction === "restock" && quantity < 1) {
      showMessage(
        "error",
        "Restock quantity must be at least 1."
      );

      return;
    }

    if (
      stockAction === "adjust" &&
      quantity === Number(stockVariant.stock_quantity)
    ) {
      showMessage(
        "error",
        "The new stock quantity is the same as the current stock."
      );

      return;
    }

    setSaving(true);

    try {
      if (stockAction === "restock") {
        await api.post("/inventory/restock", {
          variant_id: stockVariant.id,
          quantity,
          notes: stockForm.notes.trim(),
        });

        showMessage(
          "success",
          "Stock restocked successfully."
        );

      } else {
        await api.post("/inventory/adjust", {
          variant_id: stockVariant.id,
          new_stock_quantity: quantity,
          notes: stockForm.notes.trim(),
        });

        showMessage(
          "success",
          "Inventory quantity adjusted successfully."
        );
      }

      closeStockForm();

      await loadData(selectedProductId);

    } catch (error) {
      showMessage(
        "error",
        error.response?.data?.message ||
          "Unable to update inventory."
      );

    } finally {
      setSaving(false);
    }
  }


  // Retrieve movement history
  async function openHistory(variant) {
    setHistoryVariant(variant);
    setHistoryRecords([]);
    setHistoryLoading(true);

    try {
      const response = await api.get(
        `/inventory/variant/${variant.id}/movements`
      );

      setHistoryRecords(response.data);

    } catch (error) {
      showMessage(
        "error",
        error.response?.data?.message ||
          "Unable to retrieve inventory history."
      );

      setHistoryVariant(null);

    } finally {
      setHistoryLoading(false);
    }
  }


  function closeHistory() {
    setHistoryVariant(null);
    setHistoryRecords([]);
  }


  function formatDate(date) {
    if (!date) return "—";

    return new Date(date).toLocaleString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }


  const selectedProduct = products.find(
    (product) => String(product.id) === String(selectedProductId)
  );


  return (
    <div className="min-h-screen bg-[#FAF9F4] md:flex">

      <DashboardSidebar />

      <main className="min-w-0 flex-1 px-5 py-7 md:px-9 md:py-9">


        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#D48A43]">
              Store Management
            </p>

            <h1 className="mt-2 text-3xl font-extrabold text-[#24372D]">
              Inventory Management
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Manage product variants, stock quantities, and inventory history.
            </p>
          </div>

          <button
            onClick={() => loadData(selectedProductId)}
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


        {/* Inventory Summary */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <SummaryCard
            title="Total Variants"
            value={loading ? "..." : Number(summary.total_variants || 0)}
            description="Active product variants"
            icon={Boxes}
          />

          <SummaryCard
            title="In Stock"
            value={loading ? "..." : Number(summary.in_stock || 0)}
            description="Variants above their stock threshold"
            icon={Package}
          />

          <SummaryCard
            title="Low Stock"
            value={loading ? "..." : Number(summary.low_stock || 0)}
            description="Variants approaching depletion"
            icon={AlertTriangle}
          />

          <SummaryCard
            title="Out of Stock"
            value={loading ? "..." : Number(summary.out_of_stock || 0)}
            description="Variants with zero quantity"
            icon={PackageX}
          />

        </section>


        {/* Product Selection */}
        <section className="mt-9 rounded-2xl border border-[#E7E4D9] bg-white p-5 shadow-sm">

          <label className="mb-2 block text-sm font-bold text-[#24372D]">
            Select Product
          </label>

          <select
            value={selectedProductId}
            onChange={(e) => handleProductChange(e.target.value)}
            className="w-full max-w-lg rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#244B35]"
          >

            <option value="">
              Select a product
            </option>

            {products
              .filter((product) => Boolean(product.is_active))
              .map((product) => (
                <option key={product.id} value={String(product.id)}>
                  {product.product_name}
                </option>
              ))}

          </select>

          {selectedProduct && (
            <p className="mt-3 text-sm text-gray-500">
              Selected product:{" "}
              <span className="font-semibold text-[#244B35]">
                {selectedProduct.product_name}
              </span>
              {" · "}
              {variants.length} variant(s)
            </p>
          )}

        </section>


        {/* Variant Section */}
        <section className="mt-8">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div>
              <h2 className="text-xl font-bold text-[#24372D]">
                Product Variants
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Manage packaging, retail prices, and available quantities.
              </p>
            </div>

            <button
              type="button"
              disabled={!selectedProductId}
              onClick={() => {
                setVariantForm(emptyVariant);
                setEditingVariantId(null);
                setShowVariantForm(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-[#244B35] px-5 py-3 text-sm font-semibold text-white hover:bg-[#193A28] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={18} />
              Add Variant
            </button>

          </div>


          {/* Variant Form */}
          {showVariantForm && (
            <div className="mt-6 rounded-2xl border border-[#E7E4D9] bg-white p-6 shadow-sm">

              <div className="mb-6 flex items-center justify-between">

                <div>
                  <h3 className="text-lg font-bold text-[#24372D]">
                    {editingVariantId
                      ? "Edit Product Variant"
                      : "Add New Variant"}
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    {selectedProduct?.product_name}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={resetVariantForm}
                  className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                >
                  <X size={20} />
                </button>

              </div>


              <form
                onSubmit={handleVariantSubmit}
                className="grid gap-5 md:grid-cols-2"
              >

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Variant Name *
                  </label>

                  <input
                    value={variantForm.variant_name}
                    onChange={(e) =>
                      setVariantForm({
                        ...variantForm,
                        variant_name: e.target.value,
                      })
                    }
                    placeholder="Example: 1 Sachet"
                    maxLength={100}
                    required
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35]"
                  />
                </div>


                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    SKU
                  </label>

                  <input
                    value={variantForm.sku}
                    onChange={(e) =>
                      setVariantForm({
                        ...variantForm,
                        sku: e.target.value,
                      })
                    }
                    placeholder="Example: COF-001"
                    maxLength={50}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35]"
                  />
                </div>


                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Unit Label *
                  </label>

                  <input
                    value={variantForm.unit_label}
                    onChange={(e) =>
                      setVariantForm({
                        ...variantForm,
                        unit_label: e.target.value,
                      })
                    }
                    placeholder="piece, sachet, pack, box"
                    maxLength={30}
                    required
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35]"
                  />
                </div>


                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Retail Price (PHP) *
                  </label>

                  <input
                    type="number"
                    min="0"
                    max="99999999.99"
                    step="0.01"
                    value={variantForm.retail_price}
                    onChange={(e) =>
                      setVariantForm({
                        ...variantForm,
                        retail_price: e.target.value,
                      })
                    }
                    placeholder="0.00"
                    required
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35]"
                  />
                </div>


                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Low-Stock Threshold *
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={variantForm.low_stock_threshold}
                    onChange={(e) =>
                      setVariantForm({
                        ...variantForm,
                        low_stock_threshold: e.target.value,
                      })
                    }
                    required
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35]"
                  />
                </div>


                {!editingVariantId && (
                  <div className="rounded-xl bg-[#F6F7F2] p-4 text-sm text-gray-600">
                    Initial stock:{" "}
                    <strong>0</strong>

                    <p className="mt-1 text-xs text-gray-400">
                      Use the Restock action to add available quantities.
                    </p>
                  </div>
                )}


                <div className="flex flex-wrap gap-3 md:col-span-2">

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-[#244B35] px-6 py-3 text-sm font-semibold text-white hover:bg-[#193A28] disabled:opacity-60"
                  >
                    {saving
                      ? "Saving..."
                      : editingVariantId
                        ? "Update Variant"
                        : "Save Variant"}
                  </button>

                  <button
                    type="button"
                    onClick={resetVariantForm}
                    className="rounded-xl border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-500"
                  >
                    Cancel
                  </button>

                </div>

              </form>

            </div>
          )}


          {/* Variant Table */}
          <div className="mt-6 overflow-hidden rounded-2xl border border-[#E7E4D9] bg-white shadow-sm">

            {loading || variantLoading ? (
              <p className="p-8 text-center text-sm text-gray-500">
                Loading variants...
              </p>

            ) : !selectedProductId ? (
              <p className="p-8 text-center text-sm text-gray-500">
                Please select an active product first.
              </p>

            ) : variants.length === 0 ? (
              <div className="p-10 text-center">

                <Boxes
                  size={38}
                  className="mx-auto text-gray-300"
                />

                <h3 className="mt-4 font-bold text-gray-600">
                  No variants yet.
                </h3>

                <p className="mt-2 text-sm text-gray-400">
                  Add your first variant to start managing its inventory.
                </p>

              </div>

            ) : (

              <div className="overflow-x-auto">

                <table className="w-full text-left text-sm">

                  <thead className="bg-[#F6F7F2] text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-5 py-4">Variant</th>
                      <th className="px-5 py-4">SKU</th>
                      <th className="px-5 py-4">Retail Price</th>
                      <th className="px-5 py-4">Stock</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody>

                    {variants.map((variant) => (

                      <tr
                        key={variant.id}
                        className="border-t border-[#E7E4D9] hover:bg-[#FAF9F4]"
                      >

                        <td className="px-5 py-4">

                          <p className="font-bold text-[#24372D]">
                            {variant.variant_name}
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            Per {variant.unit_label}
                          </p>

                        </td>

                        <td className="px-5 py-4 text-gray-500">
                          {variant.sku || "—"}
                        </td>

                        <td className="px-5 py-4 font-semibold text-[#24372D]">
                          {formatMoney(variant.retail_price)}
                        </td>

                        <td className="px-5 py-4">

                          <p className="font-bold text-[#24372D]">
                            {variant.stock_quantity}
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            Threshold: {variant.low_stock_threshold}
                          </p>

                        </td>

                        <td className="px-5 py-4">
                          <StockBadge variant={variant} />
                        </td>

                        <td className="px-5 py-4">

                          <div className="flex flex-wrap gap-2">

                            <button
                              type="button"
                              onClick={() => handleEditVariant(variant)}
                              title="Edit variant"
                              className="rounded-lg border border-gray-200 p-2 text-blue-600 hover:bg-blue-50"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              disabled={!variant.is_active}
                              onClick={() => openStockForm("restock", variant)}
                              title="Restock"
                              className="rounded-lg border border-gray-200 p-2 text-green-600 hover:bg-green-50 disabled:opacity-40"
                            >
                              <Plus size={16} />
                            </button>

                            <button
                              type="button"
                              disabled={!variant.is_active}
                              onClick={() => openStockForm("adjust", variant)}
                              title="Adjust stock"
                              className="rounded-lg border border-gray-200 p-2 text-amber-600 hover:bg-amber-50 disabled:opacity-40"
                            >
                              <SlidersHorizontal size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() => openHistory(variant)}
                              title="Movement history"
                              className="rounded-lg border border-gray-200 p-2 text-[#244B35] hover:bg-[#E8EFE8]"
                            >
                              <History size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleVariantStatus(variant)}
                              title={variant.is_active ? "Deactivate" : "Activate"}
                              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-100"
                            >
                              <Power size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteVariant(variant)}
                              title="Delete unused variant"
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

        </section>


        {/* Stock Monitoring */}
        <section className="mt-10 grid gap-6 xl:grid-cols-2">

          {/* Low Stock */}
          <div className="rounded-2xl border border-[#E7E4D9] bg-white shadow-sm">

            <div className="flex items-center gap-3 border-b border-[#E7E4D9] p-5">

              <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
                <AlertTriangle size={22} />
              </div>

              <div>
                <h2 className="font-bold text-[#24372D]">
                  Low Stock Monitoring
                </h2>

                <p className="mt-1 text-xs text-gray-400">
                  Products approaching depletion
                </p>
              </div>

            </div>

            <div className="space-y-4 p-5">

              {loading ? (
                <p className="text-sm text-gray-500">
                  Loading...
                </p>
              ) : lowStock.length === 0 ? (
                <p className="py-5 text-center text-sm text-gray-400">
                  No low-stock variants.
                </p>
              ) : (
                lowStock.map((item) => (

                  <div
                    key={item.variant_id}
                    className="flex items-center justify-between gap-3 border-b border-gray-100 pb-4 last:border-0"
                  >

                    <div>
                      <p className="font-semibold text-[#24372D]">
                        {item.product_name}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {item.variant_name}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-bold text-amber-600">
                        {item.stock_quantity} left
                      </p>

                      <p className="text-xs text-gray-400">
                        Threshold: {item.low_stock_threshold}
                      </p>
                    </div>

                  </div>

                ))
              )}

            </div>

          </div>


          {/* Out of Stock */}
          <div className="rounded-2xl border border-[#E7E4D9] bg-white shadow-sm">

            <div className="flex items-center gap-3 border-b border-[#E7E4D9] p-5">

              <div className="rounded-xl bg-red-50 p-2 text-red-600">
                <PackageX size={22} />
              </div>

              <div>
                <h2 className="font-bold text-[#24372D]">
                  Out-of-Stock Products
                </h2>

                <p className="mt-1 text-xs text-gray-400">
                  Active variants with zero stock
                </p>
              </div>

            </div>

            <div className="space-y-4 p-5">

              {loading ? (
                <p className="text-sm text-gray-500">
                  Loading...
                </p>
              ) : outOfStock.length === 0 ? (
                <p className="py-5 text-center text-sm text-gray-400">
                  No out-of-stock variants.
                </p>
              ) : (
                outOfStock.map((item) => (

                  <div
                    key={item.variant_id}
                    className="flex items-center justify-between gap-3 border-b border-gray-100 pb-4 last:border-0"
                  >

                    <div>
                      <p className="font-semibold text-[#24372D]">
                        {item.product_name}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {item.variant_name}
                      </p>
                    </div>

                    <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
                      Out of Stock
                    </span>

                  </div>

                ))
              )}

            </div>

          </div>

        </section>

      </main>


      {/* STOCK OPERATION MODAL */}
      {stockAction && stockVariant && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">

          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">

            <div className="flex items-center justify-between">

              <h2 className="text-xl font-bold text-[#24372D]">
                {stockAction === "restock"
                  ? "Restock Product"
                  : "Adjust Stock"}
              </h2>

              <button
                onClick={closeStockForm}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>

            </div>


            <p className="mt-2 text-sm text-gray-500">
              {selectedProduct?.product_name} — {stockVariant.variant_name}
            </p>

            <div className="mt-5 rounded-xl bg-[#F6F7F2] p-4">

              <p className="text-xs text-gray-500">
                Current Stock
              </p>

              <p className="mt-1 text-2xl font-extrabold text-[#244B35]">
                {stockVariant.stock_quantity}
              </p>

            </div>


            <form
              onSubmit={handleStockSubmit}
              className="mt-5 space-y-5"
            >

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  {stockAction === "restock"
                    ? "Quantity to Add"
                    : "New Stock Quantity"}
                </label>

                <input
                  type="number"
                  min={stockAction === "restock" ? "1" : "0"}
                  step="1"
                  value={stockForm.quantity}
                  onChange={(e) =>
                    setStockForm({
                      ...stockForm,
                      quantity: e.target.value,
                    })
                  }
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35]"
                />
              </div>


              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Notes
                  <span className="ml-1 font-normal text-gray-400">
                    (Optional)
                  </span>
                </label>

                <textarea
                  value={stockForm.notes}
                  onChange={(e) =>
                    setStockForm({
                      ...stockForm,
                      notes: e.target.value,
                    })
                  }
                  placeholder="Reason for stock operation..."
                  rows={3}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35]"
                />

              </div>


              <div className="flex gap-3">

                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-[#244B35] py-3 text-sm font-semibold text-white hover:bg-[#193A28] disabled:opacity-60"
                >
                  {saving
                    ? "Processing..."
                    : stockAction === "restock"
                      ? "Confirm Restock"
                      : "Save Adjustment"}
                </button>

                <button
                  type="button"
                  onClick={closeStockForm}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-500"
                >
                  Cancel
                </button>

              </div>

            </form>

          </div>

        </div>

      )}


      {/* MOVEMENT HISTORY MODAL */}
      {historyVariant && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">

          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">

            <div className="flex items-center justify-between">

              <div>
                <h2 className="text-xl font-bold text-[#24372D]">
                  Inventory History
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {selectedProduct?.product_name} — {historyVariant.variant_name}
                </p>
              </div>

              <button
                onClick={closeHistory}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>

            </div>


            {historyLoading ? (
              <p className="py-10 text-center text-sm text-gray-500">
                Loading inventory history...
              </p>

            ) : historyRecords.length === 0 ? (
              <p className="py-10 text-center text-sm text-gray-500">
                No inventory movements recorded yet.
              </p>

            ) : (

              <div className="mt-6 overflow-x-auto">

                <table className="w-full text-left text-sm">

                  <thead className="bg-[#F6F7F2] text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Change</th>
                      <th className="px-4 py-3">Before</th>
                      <th className="px-4 py-3">After</th>
                      <th className="px-4 py-3">Performed By</th>
                    </tr>
                  </thead>

                  <tbody>

                    {historyRecords.map((record) => (

                      <tr
                        key={record.id}
                        className="border-t border-gray-100"
                      >

                        <td className="px-4 py-3 text-gray-500">
                          {formatDate(record.created_at)}
                        </td>

                        <td className="px-4 py-3 font-semibold">
                          {record.movement_type}
                        </td>

                        <td className={`px-4 py-3 font-bold ${
                          Number(record.quantity_change) > 0
                            ? "text-green-600"
                            : "text-red-600"
                        }`}>
                          {Number(record.quantity_change) > 0
                            ? `+${record.quantity_change}`
                            : record.quantity_change}
                        </td>

                        <td className="px-4 py-3">
                          {record.stock_before}
                        </td>

                        <td className="px-4 py-3 font-semibold">
                          {record.stock_after}
                        </td>

                        <td className="px-4 py-3 text-gray-600">
                          {record.performed_by}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}

          </div>

        </div>

      )}

    </div>
  );
}
