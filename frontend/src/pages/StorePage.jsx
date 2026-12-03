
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
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

// Helpers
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
  const { user, logout } = useAuth();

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

  const greetingName =
    user?.full_name?.trim().split(/\s+/)[0] || "there";

  // Load customer cart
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

  // Load products, categories, and variants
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

  // Search and category filtering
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

  // Cart calculations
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

  // Add product to cart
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

  // Update cart quantity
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

  // Logout
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  // Get selected product variant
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

  // Category button
  const categoryButton = (category, isMobile = false) => {
    const isSelected =
      String(selectedCategory) === String(category.id);

    return (
      <button
        key={category.id}
        onClick={() => setSelectedCategory(String(category.id))}
        className={`transition-all duration-200 ${
          isMobile
            ? "shrink-0 rounded-full px-4 py-2 text-xs font-semibold"
            : "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium"
        } ${
          isSelected
            ? "bg-[#244B35] text-white shadow-sm"
            : "text-gray-600 hover:bg-[#E8EFE8] hover:text-[#244B35]"
        }`}
      >
        <span>{category.category_name}</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#24372D]">

      {/* Cute, subtle animations */}
      <style>{`
        @keyframes ssFadeUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes ssPop {
          0% { transform: scale(0.75); }
          70% { transform: scale(1.12); }
          100% { transform: scale(1); }
        }

        .ss-fade-up {
          animation: ssFadeUp 450ms ease-out both;
        }

        .ss-product-card {
          animation: ssFadeUp 450ms ease-out both;
        }

        .ss-pop {
          animation: ssPop 300ms ease-out;
        }

        @media (prefers-reduced-motion: reduce) {
          .ss-fade-up,
          .ss-product-card,
          .ss-pop {
            animation: none !important;
          }
        }
      `}</style>

      {/* COMPACT NAVIGATION */}
      <header className="sticky top-0 z-30 border-b border-[#244B35]/10 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">

          {/* Brand */}
          <button
            onClick={() => navigate("/store")}
            className="flex items-center gap-2.5"
          >
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-[#244B35] text-white transition-transform duration-200 hover:rotate-3 hover:scale-105">
              <img
                src="/sarismart-logo.png"
                alt=""
                className="h-full w-full object-contain"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
              <Store size={21} className="hidden" />
            </div>

            <div className="text-left">
              <p className="text-lg font-extrabold leading-tight text-[#244B35]">
                Sari<span className="text-[#D48A43]">Smart</span>
              </p>
              <p className="hidden text-[10px] tracking-wide text-gray-500 sm:block">
                YOUR NEIGHBORHOOD STORE
              </p>
            </div>
          </button>

          {/* Navigation Actions */}
          <div className="flex items-center gap-1 sm:gap-3">

            <button
              onClick={() => navigate("/store/orders")}
              title="My Orders"
              aria-label="My Orders"
              className="flex items-center gap-2 rounded-xl px-2.5 py-2.5 text-sm font-semibold text-[#244B35] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#E8EFE8] active:scale-95 sm:px-3"
            >
              <ShoppingBag size={19} />
              <span className="hidden sm:inline">My Orders</span>
            </button>

            <button
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-2 rounded-xl bg-[#244B35] px-3 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#193926] hover:shadow-md active:scale-95"
            >
              <ShoppingCart size={19} />
              <span className="hidden sm:inline">Cart</span>

              {cartCount > 0 && (
                <span
                  key={cartCount}
                  className="ss-pop absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D48A43] px-1 text-[10px] font-bold text-white"
                >
                  {cartCount}
                </span>
              )}
            </button>

            <button
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
              className="flex items-center gap-1.5 rounded-xl px-2.5 py-2.5 text-sm font-semibold text-gray-500 transition-all duration-200 hover:bg-red-50 hover:text-red-600 active:scale-95"
            >
              <LogOut size={18} />
              <span className="hidden sm:inline">Logout</span>
            </button>

          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8">

        {/* COMPACT WELCOME SECTION */}
        <section className="ss-fade-up mb-5 flex flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-[#244B35]/10 bg-[#E8EFE8] px-5 py-4 sm:flex-row sm:items-center sm:px-6">

          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#D48A43]" />
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#D48A43]">
                Your neighborhood market
              </p>
            </div>

            <h1 className="text-xl font-extrabold text-[#244B35] sm:text-2xl">
              Hello, {greetingName}! <span className="inline-block transition-transform duration-300 hover:rotate-12">♡</span>
            </h1>

            <p className="mt-1 text-xs text-gray-600 sm:text-sm">
              What do you need today?
            </p>
          </div>

          <div className="hidden shrink-0 items-center gap-3 rounded-xl border border-white/70 bg-white/60 px-4 py-3 sm:flex">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#244B35] text-white">
              <ShoppingBag size={18} />
            </div>
            <div>
              <p className="text-xs font-bold text-[#244B35]">
                Shop local, shop easy
              </p>
              <p className="text-[10px] text-gray-500">
                Everything in one place
              </p>
            </div>
          </div>

        </section>

        {/* NOTICES */}
        {notice && (
          <div className="ss-fade-up mb-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            <CheckCircle2 size={17} />
            {notice}
            <button
              onClick={() => setNotice("")}
              aria-label="Dismiss notice"
              className="ml-auto transition-transform hover:scale-110"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {error && (
          <div className="ss-fade-up mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{error}</span>
            <button
              onClick={() => setError("")}
              aria-label="Dismiss error"
              className="ml-auto shrink-0 transition-transform hover:scale-110"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* MOBILE CATEGORY CHIPS */}
        <div className="ss-fade-up mb-5 lg:hidden">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
            Browse categories
          </p>

          <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">

            <button
              onClick={() => setSelectedCategory("ALL")}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                selectedCategory === "ALL"
                  ? "bg-[#244B35] text-white shadow-sm"
                  : "border border-gray-200 bg-white text-gray-600 hover:bg-[#E8EFE8]"
              }`}
            >
              All Products
            </button>

            {categories.map((category) =>
              categoryButton(category, true)
            )}

          </div>
        </div>

        {/* STORE CATALOG */}
        <section
          id="store-products"
          className="grid scroll-mt-24 gap-5 lg:grid-cols-[205px_minmax(0,1fr)]"
        >

          {/* DESKTOP CATEGORY SIDEBAR */}
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-2xl border border-[#E7E4D9] bg-white p-3 shadow-sm">

              <div className="mb-3 px-2 pt-1">
                <p className="text-sm font-extrabold text-[#244B35]">
                  Shop by category
                </p>
                <p className="mt-0.5 text-[10px] text-gray-400">
                  Find what you need
                </p>
              </div>

              <div className="space-y-1">

                <button
                  onClick={() => setSelectedCategory("ALL")}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200 ${
                    selectedCategory === "ALL"
                      ? "bg-[#244B35] text-white shadow-sm"
                      : "text-gray-600 hover:bg-[#E8EFE8] hover:text-[#244B35]"
                  }`}
                >
                  All Products
                  <span className="text-[10px] opacity-75">
                    {products.length}
                  </span>
                </button>

                {categories.map((category) => {
                  const count = products.filter(
                    (product) =>
                      String(product.category_id) === String(category.id)
                  ).length;

                  const isSelected =
                    String(selectedCategory) === String(category.id);

                  return (
                    <button
                      key={category.id}
                      onClick={() =>
                        setSelectedCategory(String(category.id))
                      }
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all duration-200 ${
                        isSelected
                          ? "bg-[#244B35] text-white shadow-sm"
                          : "text-gray-600 hover:bg-[#E8EFE8] hover:text-[#244B35]"
                      }`}
                    >
                      <span className="truncate">
                        {category.category_name}
                      </span>
                      <span className="ml-2 shrink-0 text-[10px] opacity-70">
                        {count}
                      </span>
                    </button>
                  );
                })}

              </div>
            </div>
          </aside>

          {/* PRODUCT CATALOG */}
          <div className="min-w-0">

            {/* Catalog Heading + Search */}
            <div className="ss-fade-up mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#D48A43]">
                  Fresh finds, everyday essentials
                </p>

                <h2 className="mt-0.5 text-xl font-extrabold text-[#244B35] sm:text-2xl">
                  Explore Products
                </h2>

                <p className="mt-0.5 text-xs text-gray-500">
                  {loading
                    ? "Finding your essentials..."
                    : `Showing ${filteredProducts.length} of ${products.length} products`}
                </p>
              </div>

              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search for products..."
                  className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-9 pr-4 text-xs outline-none transition-all duration-200 placeholder:text-gray-400 focus:border-[#244B35] focus:ring-2 focus:ring-[#244B35]/10"
                />
              </div>

            </div>

            {/* PRODUCT LOADING */}
            {loading ? (
              <div className="flex min-h-52 items-center justify-center gap-3 rounded-2xl border border-gray-100 bg-white p-10 text-sm text-gray-500">
                <RefreshCw size={19} className="animate-spin text-[#244B35]" />
                Finding your products...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="ss-fade-up rounded-2xl border border-gray-100 bg-white p-12 text-center">
                <Package
                  size={36}
                  className="mx-auto mb-3 text-gray-300"
                />

                <h3 className="font-bold text-gray-700">
                  No products found
                </h3>

                <p className="mt-1 text-xs text-gray-400">
                  Try a different search or category.
                </p>

                <button
                  onClick={() => {
                    setSearch("");
                    setSelectedCategory("ALL");
                  }}
                  className="mt-4 rounded-xl bg-[#244B35] px-4 py-2 text-xs font-bold text-white transition-all hover:bg-[#193926] active:scale-95"
                >
                  Show all products
                </button>
              </div>
            ) : (

              /* PRODUCT GRID */
              <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-4">

                {filteredProducts.map((product, index) => {
                  const variants = variantsByProduct[product.id] || [];
                  const selectedVariant = getSelectedVariant(product);

                  const availableStock = Number(
                    selectedVariant?.stock_quantity || 0
                  );

                  const threshold = Number(
                    selectedVariant?.low_stock_threshold || 0
                  );

                  const isLowStock =
                    availableStock > 0 &&
                    availableStock <= threshold;

                  return (
                    <article
                      key={product.id}
                      style={{
                        animationDelay: `${Math.min(index, 8) * 55}ms`,
                      }}
                      className="ss-product-card group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#E7E4D9] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#244B35]/25 hover:shadow-lg"
                    >

                      {/* Product Image */}
                      <div className="relative flex h-28 items-center justify-center overflow-hidden bg-[#F4F4ED] sm:h-36">

                        {product.image_url && (
                          <img
                            src={product.image_url}
                            alt={product.product_name}
                            loading="lazy"
                            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                              event.currentTarget.nextElementSibling?.classList.remove("hidden");
                            }}
                          />
                        )}

                        {/* Image Fallback */}
                        <div
                          className={`flex h-full w-full flex-col items-center justify-center gap-1 ${
                            product.image_url ? "hidden" : ""
                          }`}
                        >
                          <div className="rounded-2xl bg-white p-3 shadow-sm transition-transform duration-300 group-hover:rotate-3 group-hover:scale-105">
                            <Package
                              size={29}
                              strokeWidth={1.4}
                              className="text-[#244B35]/40"
                            />
                          </div>

                          <span className="text-[9px] font-medium text-gray-400">
                            Product photo coming soon
                          </span>
                        </div>

                        {/* Category */}
                        <span className="absolute left-2 top-2 max-w-[65%] truncate rounded-full border border-white/70 bg-white/95 px-2 py-1 text-[9px] font-bold text-[#244B35] shadow-sm">
                          {product.category_name || "General"}
                        </span>

                        {/* Stock Badge */}
                        {selectedVariant && (
                          <span
                            className={`absolute right-2 top-2 rounded-full px-2 py-1 text-[8px] font-bold shadow-sm sm:text-[9px] ${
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
                      <div className="flex flex-1 flex-col p-3 sm:p-4">

                        <div>
                          <h3 className="line-clamp-1 text-xs font-extrabold leading-5 text-[#244B35] sm:text-sm">
                            {product.product_name}
                          </h3>

                          <p className="mt-1 line-clamp-2 min-h-8 text-[10px] leading-4 text-gray-500 sm:text-xs">
                            {product.description ||
                              "Everyday essential available at your neighborhood store."}
                          </p>
                        </div>

                        {variants.length > 0 ? (
                          <>
                            {/* Variant Selection */}
                            <div className="mt-3">
                              <label className="mb-1.5 block text-[9px] font-bold text-gray-600 sm:text-[10px]">
                                Choose variant
                              </label>

                              <select
                                value={selectedVariant?.id || ""}
                                onChange={(event) =>
                                  setSelectedVariants((current) => ({
                                    ...current,
                                    [product.id]: event.target.value,
                                  }))
                                }
                                className="w-full min-w-0 rounded-lg border border-gray-200 bg-[#FAF9F4] px-2 py-2 text-[10px] text-[#24372D] outline-none transition focus:border-[#244B35] focus:ring-2 focus:ring-[#244B35]/10 sm:text-xs"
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

                            {/* Price and Stock */}
                            <div className="mt-3 flex items-end justify-between gap-1">
                              <div className="min-w-0">
                                <p className="text-[8px] font-semibold uppercase tracking-wider text-gray-400 sm:text-[9px]">
                                  Price
                                </p>

                                <p className="mt-0.5 truncate text-sm font-extrabold text-[#244B35] sm:text-lg">
                                  {money(selectedVariant?.retail_price)}
                                </p>

                                <p className="text-[9px] text-gray-400">
                                  Per {selectedVariant?.unit_label || "unit"}
                                </p>
                              </div>

                              <div className="text-right">
                                <p className="text-[8px] font-semibold uppercase tracking-wider text-gray-400 sm:text-[9px]">
                                  Stock
                                </p>

                                <p
                                  className={`mt-1 text-[10px] font-bold sm:text-xs ${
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
                                  <p className="text-[8px] text-amber-600">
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
                              className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#244B35] px-2 py-2.5 text-[10px] font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#193A28] hover:shadow-md active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 sm:mt-4 sm:py-3 sm:text-xs"
                            >
                              <Plus size={14} />

                              {availableStock > 0
                                ? "Add to Cart"
                                : "Unavailable"}
                            </button>
                          </>
                        ) : (
                          <div className="mt-4 rounded-xl border border-dashed border-gray-200 bg-[#FAF9F4] p-3 text-center">
                            <Package
                              size={20}
                              className="mx-auto mb-1 text-gray-300"
                            />

                            <p className="text-[9px] font-semibold text-gray-500 sm:text-[10px]">
                              No active variants available
                            </p>
                          </div>
                        )}

                      </div>
                    </article>
                  );
                })}

              </div>
            )}
          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-10 border-t border-[#244B35]/10 py-6 text-center">
          <p className="font-extrabold text-[#244B35]">
            Sari<span className="text-[#D48A43]">Smart</span>
          </p>
          <p className="mt-1 text-[10px] text-gray-500">
            Making neighborhood shopping smarter and simpler.
          </p>
        </footer>

      </main>

      {/* CART DRAWER */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">

          {/* Overlay */}
          <button
            aria-label="Close cart"
            onClick={() => setCartOpen(false)}
            className="ss-fade-up absolute inset-0 bg-[#24372D]/50 backdrop-blur-[2px]"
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
                aria-label="Close cart"
                className="rounded-xl p-2 text-gray-500 transition hover:bg-gray-100 hover:text-[#244B35]"
              >
                <X size={21} />
              </button>
            </div>

            {/* Cart Contents */}
            <div className="flex-1 overflow-y-auto p-5">

              {cartItems.length === 0 ? (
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
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#244B35] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#193A28] active:scale-95"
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

                    const unavailable =
                      stock <= 0 || quantity > stock;

                    return (
                      <div
                        key={item.variant_id}
                        className="rounded-2xl border border-[#E7E4D9] bg-white p-4 shadow-sm"
                      >
                        <div className="flex items-start gap-3">

                          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F3F3EB]">
                            {item.image_url ? (
                              <img
                                src={item.image_url}
                                alt={item.product_name}
                                className="h-full w-full object-cover"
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

                          <button
                            onClick={() =>
                              removeCartItem(item.variant_id)
                            }
                            disabled={cartLoading}
                            title="Remove item"
                            aria-label={`Remove ${item.product_name}`}
                            className="shrink-0 rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>

                        {/* Quantity and Total */}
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
                                aria-label="Decrease quantity"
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
                                  cartLoading || quantity >= stock
                                }
                                aria-label="Increase quantity"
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
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#244B35] px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#193A28] active:scale-95 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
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
