import { useAuth } from "../context/AuthContext";
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  ShoppingCart,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  X,
  Store,
  Package,
  LogOut,
  Leaf,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import api from "../services/api";

function getArray(data, possibleKeys = []) {
  if (Array.isArray(data)) return data;

  for (const key of possibleKeys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  if (Array.isArray(data?.data)) return data.data;

  return [];
}

function isActive(value) {
  return value === true || Number(value) === 1;
}

function money(value) {
  return `₱${Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function StorePage() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [variantsByProduct, setVariantsByProduct] = useState({});
  const [selectedVariants, setSelectedVariants] = useState({});

  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cartLoading, setCartLoading] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadCart = async () => {
    try {
      const response = await api.get("/cart");
      setCartItems(getArray(response.data, ["items"]));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your shopping cart."
      );
    }
  };

  useEffect(() => {
    const loadStore = async () => {
      try {
        setLoading(true);
        setError("");

        const [productResponse, categoryResponse] = await Promise.all([
          api.get("/products"),
          api.get("/categories"),
        ]);

        const activeProducts = getArray(
          productResponse.data,
          ["products"]
        ).filter((product) => isActive(product.is_active));

        const activeCategories = getArray(
          categoryResponse.data,
          ["categories"]
        ).filter((category) => isActive(category.is_active));

        setProducts(activeProducts);
        setCategories(activeCategories);

        // Load variants for each product.
        const variantResults = await Promise.allSettled(
          activeProducts.map((product) =>
            api.get(`/variants/product/${product.id}`)
          )
        );

        const variantMap = {};
        const selectedMap = {};

        variantResults.forEach((result, index) => {
          const product = activeProducts[index];

          if (result.status === "fulfilled") {
            const variants = getArray(
              result.value.data,
              ["variants"]
            ).filter((variant) => isActive(variant.is_active));

            variantMap[product.id] = variants;

            const firstAvailable =
              variants.find(
                (variant) => Number(variant.stock_quantity) > 0
              ) || variants[0];

            if (firstAvailable) {
              selectedMap[product.id] = String(firstAvailable.id);
            }
          } else {
            variantMap[product.id] = [];
          }
        });

        setVariantsByProduct(variantMap);
        setSelectedVariants(selectedMap);

        await loadCart();
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load the store. Please refresh the page."
        );
      } finally {
        setLoading(false);
      }
    };

    loadStore();
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        product.product_name
          ?.toLowerCase()
          .includes(search.toLowerCase()) ||
        product.description
          ?.toLowerCase()
          .includes(search.toLowerCase());

      const matchesCategory =
        selectedCategory === "ALL" ||
        String(product.category_id) === String(selectedCategory);

      return matchesSearch && matchesCategory;
    });
  }, [products, search, selectedCategory]);

  const cartCount = useMemo(
    () =>
      cartItems.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
      ),
    [cartItems]
  );

  const cartSubtotal = useMemo(
    () =>
      cartItems.reduce(
        (total, item) =>
          total +
          Number(item.retail_price || 0) *
            Number(item.quantity || 0),
        0
      ),
    [cartItems]
  );

  const addToCart = async (variant) => {
    if (!variant || Number(variant.stock_quantity) <= 0) return;

    try {
      setCartLoading(true);
      setError("");
      setNotice("");

      await api.post("/cart/items", {
        variant_id: Number(variant.id),
        quantity: 1,
      });

      await loadCart();
      setNotice("Item added to your cart!");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to add this item to your cart."
      );
    } finally {
      setCartLoading(false);
    }
  };

  const updateCartQuantity = async (variantId, quantity) => {
    try {
      setCartLoading(true);
      setError("");

      if (quantity <= 0) {
        await api.delete(`/cart/items/${variantId}`);
      } else {
        await api.patch(`/cart/items/${variantId}`, {
          quantity,
        });
      }

      await loadCart();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update this cart item."
      );

      await loadCart();
    } finally {
      setCartLoading(false);
    }
  };

  const removeCartItem = async (variantId) => {
    await updateCartQuantity(variantId, 0);
  };

  const handleLogout = () => {
  logout();
  navigate("/login", { replace: true });
};

  const getSelectedVariant = (product) => {
    const variants = variantsByProduct[product.id] || [];

    return (
      variants.find(
        (variant) =>
          String(variant.id) ===
          String(selectedVariants[product.id])
      ) || variants[0]
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#24372D]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#244B35]/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
          <button
            onClick={() => navigate("/store")}
            className="flex items-center gap-2"
          >
            <div className="rounded-xl bg-[#244B35] p-2 text-white">
              <Store size={21} />
            </div>

            <div className="text-left">
              <p className="text-lg font-bold leading-tight text-[#244B35]">
                SariSmart
              </p>
              <p className="text-[10px] tracking-wide text-gray-500">
                YOUR NEIGHBORHOOD STORE
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 sm:gap-4">

            <button
              onClick={() => navigate("/store/orders")}
              className="hidden items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#244B35] transition hover:bg-[#244B35]/5 sm:flex"
            >
              <ShoppingBag size={18} />
              My Orders
            </button>

            <button
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-2 rounded-xl bg-[#244B35] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193926]"
            >
              <ShoppingCart size={18} />
              <span className="hidden sm:inline">Cart</span>

              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D48A43] px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-xl px-2 py-2 text-sm text-gray-500 transition hover:bg-gray-100 hover:text-red-600"
              title="Log out"
            >
              <LogOut size={17} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-7 md:px-8 md:py-10">
        {/* Hero */}
        <section className="relative mb-9 overflow-hidden rounded-3xl bg-[#244B35] px-6 py-10 text-white md:px-12 md:py-14">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-[#F5D6B5]">
              <Leaf size={14} />
              Welcome to SariSmart
            </div>

            <h1 className="text-3xl font-bold leading-tight md:text-5xl">
              Your everyday
              <br />
              essentials, made easy.
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/75 md:text-base">
              Browse your neighborhood store's products, choose the
              sizes you need, and add your favorites to your cart.
            </p>

            <button
              onClick={() =>
                document
                  .getElementById("store-products")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#D48A43] px-5 py-3 text-sm font-bold text-white transition hover:brightness-110"
            >
              Shop Products
              <ArrowRight size={17} />
            </button>
          </div>

          <div className="pointer-events-none absolute -bottom-24 -right-10 hidden h-80 w-80 rounded-full border-[35px] border-white/5 md:block" />
          <div className="pointer-events-none absolute -right-5 -top-20 hidden h-64 w-64 rounded-full bg-white/5 md:block" />
        </section>

        {/* Notices */}
        {notice && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            <CheckCircle2 size={17} />
            {notice}
            <button
              onClick={() => setNotice("")}
              className="ml-auto"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            {error}
            <button
              onClick={() => setError("")}
              className="ml-auto shrink-0"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Store products */}
        <section id="store-products" className="scroll-mt-28">
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-semibold text-[#D48A43]">
                Shop Local
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#244B35] md:text-3xl">
                Explore Our Products
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Find the items you need for everyday living.
              </p>
            </div>

            <div className="relative w-full md:max-w-sm">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products..."
                className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#244B35]"
              />
            </div>
          </div>

          {/* Categories */}
          <div className="mb-7 flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory("ALL")}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                selectedCategory === "ALL"
                  ? "bg-[#244B35] text-white"
                  : "border border-gray-200 bg-white text-gray-600 hover:border-[#244B35]"
              }`}
            >
              All Products
            </button>

            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() =>
                  setSelectedCategory(String(category.id))
                }
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  String(selectedCategory) === String(category.id)
                    ? "bg-[#244B35] text-white"
                    : "border border-gray-200 bg-white text-gray-600 hover:border-[#244B35]"
                }`}
              >
                {category.category_name}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-gray-100 bg-white p-16 text-sm text-gray-500">
              <RefreshCw size={19} className="animate-spin" />
              Loading products...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-gray-100 bg-white p-14 text-center">
              <Package
                size={38}
                className="mx-auto mb-3 text-gray-300"
              />
              <h3 className="font-bold text-gray-700">
                No products found
              </h3>
              <p className="mt-1 text-sm text-gray-400">
                Try another search or category.
              </p>
            </div>
          ) : (
            <div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              
{filteredProducts.map((product) => {
  const variants = variantsByProduct[product.id] || [];
  const selectedVariant = getSelectedVariant(product);

  const availableStock = Number(
    selectedVariant?.stock_quantity || 0
  );

  const threshold = Number(
    selectedVariant?.low_stock_threshold || 0
  );

  const isLowStock =
    availableStock > 0 && availableStock <= threshold;

  return (
    <article
      key={product.id}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#E7E4D9] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#244B35]/20 hover:shadow-lg"
    >
      {/* Product Image */}
      <div className="relative flex h-48 items-center justify-center overflow-hidden bg-[#F4F4ED]">

        {product.image_url && (
          <img
            src={product.image_url}
            alt={product.product_name}
            className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
            onError={(event) => {
              event.currentTarget.classList.add("hidden");
              event.currentTarget.nextElementSibling?.classList.remove("hidden");
            }}
          />
        )}

        {/* Image placeholder / fallback */}
        <div
          className={`flex h-full w-full flex-col items-center justify-center gap-3 ${
            product.image_url ? "hidden" : ""
          }`}
        >
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <Package
              size={38}
              strokeWidth={1.4}
              className="text-[#244B35]/40"
            />
          </div>

          <span className="text-xs font-medium text-gray-400">
            Product photo coming soon
          </span>
        </div>

        {/* Category Badge */}
        <span className="absolute left-3 top-3 rounded-full border border-white/70 bg-white/95 px-3 py-1.5 text-[10px] font-bold text-[#244B35] shadow-sm">
          {product.category_name || "General"}
        </span>

        {/* Stock Badge */}
        {selectedVariant && (
          <span
            className={`absolute right-3 top-3 rounded-full px-3 py-1.5 text-[10px] font-bold shadow-sm ${
              availableStock === 0
                ? "bg-red-100 text-red-700"
                : isLowStock
                ? "bg-amber-100 text-amber-700"
                : "bg-[#E8EFE8] text-[#244B35]"
            }`}
          >
            {availableStock === 0
              ? "Out of Stock"
              : isLowStock
              ? "Low Stock"
              : "Available"}
          </span>
        )}
      </div>

      {/* Product Information */}
      <div className="flex flex-1 flex-col p-5">

        <div>
          <h3 className="text-base font-bold leading-6 text-[#244B35]">
            {product.product_name}
          </h3>

          <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-gray-500">
            {product.description ||
              "Everyday essential available at your neighborhood store."}
          </p>
        </div>

        {variants.length > 0 ? (
          <>
            {/* Variant Selection */}
            <div className="mt-4">
              <label className="mb-2 block text-xs font-bold text-gray-600">
                Select Product Variant
              </label>

              <select
                value={selectedVariant?.id || ""}
                onChange={(event) =>
                  setSelectedVariants((current) => ({
                    ...current,
                    [product.id]: event.target.value,
                  }))
                }
                className="w-full rounded-xl border border-gray-200 bg-[#FAF9F4] px-3 py-3 text-sm text-[#24372D] outline-none transition focus:border-[#244B35] focus:ring-2 focus:ring-[#244B35]/10"
              >
                {variants.map((variant) => (
                  <option
                    key={variant.id}
                    value={variant.id}
                  >
                    {variant.variant_name} — {money(variant.retail_price)}
                  </option>
                ))}
              </select>
            </div>

            {/* Price and Available Stock */}
            <div className="mt-4 flex items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  Price
                </p>

                <p className="mt-1 text-xl font-extrabold text-[#244B35]">
                  {money(selectedVariant?.retail_price)}
                </p>

                <p className="mt-0.5 text-[11px] text-gray-400">
                  Per {selectedVariant?.unit_label || "unit"}
                </p>
              </div>

              <div className="text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  Available Stock
                </p>

                <p
                  className={`mt-1 text-sm font-bold ${
                    availableStock === 0
                      ? "text-red-600"
                      : isLowStock
                      ? "text-amber-600"
                      : "text-green-700"
                  }`}
                >
                  {availableStock} units
                </p>

                {isLowStock && (
                  <p className="mt-0.5 text-[10px] text-amber-600">
                    Running low
                  </p>
                )}
              </div>
            </div>

            {/* Add to Cart */}
            <button
              onClick={() => addToCart(selectedVariant)}
              disabled={
                cartLoading ||
                !selectedVariant ||
                availableStock <= 0
              }
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#244B35] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#193A28] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
            >
              <Plus size={17} />

              {availableStock > 0
                ? "Add to Cart"
                : "Currently Unavailable"}
            </button>
          </>
        ) : (
          /* No Active Variants */
          <div className="mt-5 rounded-xl border border-dashed border-gray-200 bg-[#FAF9F4] p-4 text-center">
            <Package
              size={23}
              className="mx-auto mb-2 text-gray-300"
            />

            <p className="text-xs font-semibold text-gray-500">
              No active variants available
            </p>

            <p className="mt-1 text-[10px] text-gray-400">
              Please check back later.
            </p>
          </div>
        )}
      </div>
    </article>
  );
})}

            </div>
          )}
        </section>

        <footer className="mt-14 border-t border-[#244B35]/10 py-7 text-center">
          <p className="font-bold text-[#244B35]">
            SariSmart
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Making neighborhood shopping smarter and simpler.
          </p>
        </footer>
      </main>

      {/* Cart drawer */}
      
      {/* Redesigned Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Overlay */}
          <button
            aria-label="Close cart"
            onClick={() => setCartOpen(false)}
            className="absolute inset-0 bg-[#24372D]/50 backdrop-blur-[2px]"
          />

          <aside className="relative flex h-full w-full max-w-md flex-col bg-[#FAF9F4] shadow-2xl">

            {/* Cart Header */}
            <div className="flex items-center justify-between border-b border-[#E7E4D9] bg-white px-5 py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#E8EFE8] p-2.5 text-[#244B35]">
                  <ShoppingCart size={21} />
                </div>

                <div>
                  <h2 className="text-lg font-extrabold text-[#244B35]">
                    Your Shopping Cart
                  </h2>

                  <p className="mt-0.5 text-xs text-gray-500">
                    {cartCount} {cartCount === 1 ? "item" : "items"} selected
                  </p>
                </div>
              </div>

              <button
                onClick={() => setCartOpen(false)}
                className="rounded-xl p-2 text-gray-500 transition hover:bg-gray-100 hover:text-[#244B35]"
              >
                <X size={21} />
              </button>
            </div>

            {/* Cart Contents */}
            <div className="flex-1 overflow-y-auto p-5">

              {cartItems.length === 0 ? (
                /* Empty Cart */
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="rounded-full bg-white p-6 shadow-sm">
                    <ShoppingCart
                      size={43}
                      strokeWidth={1.5}
                      className="text-[#244B35]/40"
                    />
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-[#244B35]">
                    Your cart is empty
                  </h3>

                  <p className="mt-2 max-w-xs text-sm leading-6 text-gray-500">
                    Looks like you haven't added anything yet.
                    Explore our products and find your everyday essentials!
                  </p>

                  <button
                    onClick={() => setCartOpen(false)}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#244B35] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#193A28]"
                  >
                    Continue Shopping
                    <ArrowRight size={16} />
                  </button>
                </div>
              ) : (
                <div className="space-y-4">

                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Selected Products
                    </p>

                    <span className="text-xs font-semibold text-[#244B35]">
                      {cartItems.length} product(s)
                    </span>
                  </div>

                  {cartItems.map((item) => {
                    const quantity = Number(item.quantity || 0);
                    const stock = Number(item.stock_quantity || 0);

                    const unavailable = stock <= 0 || quantity > stock;

                    return (
                      <div
                        key={item.variant_id}
                        className="rounded-2xl border border-[#E7E4D9] bg-white p-4 shadow-sm"
                      >

                        {/* Product Information */}
                        <div className="flex items-start gap-3">

                          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F3F3EB]">
                            {item.image_url ? (
                              <img
                                src={item.image_url}
                                alt={item.product_name}
                                className="h-full w-full object-cover object-center"
                              />
                            ) : (
                              <Package
                                size={30}
                                strokeWidth={1.4}
                                className="text-[#244B35]/35"
                              />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold leading-5 text-[#244B35]">
                              {item.product_name}
                            </h3>

                            <p className="mt-1 text-xs text-gray-500">
                              {item.variant_name}
                            </p>

                            <p className="mt-1 text-[11px] text-gray-400">
                              Per {item.unit_label || "unit"}
                            </p>

                            <p className="mt-2 font-bold text-[#D48A43]">
                              {money(item.retail_price)}
                            </p>
                          </div>

                          {/* Remove Item */}
                          <button
                            onClick={() =>
                              removeCartItem(item.variant_id)
                            }
                            disabled={cartLoading}
                            title="Remove item"
                            className="shrink-0 rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>

                        {/* Quantity and Line Total */}
                        <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">

                          <div>
                            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                              Quantity
                            </p>

                            <div className="flex items-center gap-3">
                              <button
                                onClick={() =>
                                  updateCartQuantity(
                                    item.variant_id,
                                    quantity - 1
                                  )
                                }
                                disabled={cartLoading}
                                className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-[#244B35] hover:bg-[#E8EFE8] disabled:opacity-40"
                              >
                                <Minus size={14} />
                              </button>

                              <span className="min-w-5 text-center text-sm font-bold text-[#244B35]">
                                {quantity}
                              </span>

                              <button
                                onClick={() =>
                                  updateCartQuantity(
                                    item.variant_id,
                                    quantity + 1
                                  )
                                }
                                disabled={
                                  cartLoading ||
                                  quantity >= stock
                                }
                                className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-[#244B35] hover:bg-[#E8EFE8] disabled:opacity-40"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          </div>

                          <div className="text-right">
                            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                              Item Total
                            </p>

                            <p className="text-base font-extrabold text-[#244B35]">
                              {money(
                                Number(item.retail_price) * quantity
                              )}
                            </p>
                          </div>

                        </div>

                        {/* Stock Warning */}
                        {unavailable && (
                          <div className="mt-3 rounded-lg border border-red-100 bg-red-50 p-2.5 text-xs text-red-700">
                            {stock <= 0
                              ? "This item is currently out of stock. Please remove it."
                              : `Only ${stock} unit(s) available. Please adjust your quantity.`}
                          </div>
                        )}

                      </div>
                    );
                  })}

                </div>
              )}
            </div>

            {/* Cart Summary */}
            {cartItems.length > 0 && (
              <div className="border-t border-[#E7E4D9] bg-white p-5 shadow-[0_-5px_20px_rgba(0,0,0,0.03)]">

                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-500">
                    Subtotal
                  </span>

                  <span className="text-xl font-extrabold text-[#244B35]">
                    {money(cartSubtotal)}
                  </span>
                </div>

                <div className="rounded-xl bg-[#FFF8EC] p-3">
                  <p className="text-xs leading-5 text-[#8A623B]">
                    Delivery fees and fulfillment details will be
                    confirmed during checkout.
                  </p>
                </div>

                {cartItems.some(
                  (item) =>
                    Number(item.stock_quantity) <= 0 ||
                    Number(item.quantity) > Number(item.stock_quantity)
                ) && (
                  <p className="mt-3 text-xs font-medium text-red-600">
                    Please resolve the stock issues before proceeding.
                  </p>
                )}

                <button
                  onClick={() => {
                    setCartOpen(false);
                    navigate("/store/checkout");
                  }}
                  disabled={
                    cartLoading ||
                    cartItems.some(
                      (item) =>
                        Number(item.stock_quantity) <= 0 ||
                        Number(item.quantity) > Number(item.stock_quantity)
                    )
                  }
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#244B35] px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#193A28] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
                >
                  Proceed to Checkout
                  <ArrowRight size={18} />
                </button>

                <button
                  onClick={() => setCartOpen(false)}
                  className="mt-3 w-full py-2 text-xs font-semibold text-gray-500 transition hover:text-[#244B35]"
                >
                  Continue Shopping
                </button>

              </div>
            )}

          </aside>
        </div>
      )}

    </div>
  );
}

export default StorePage;