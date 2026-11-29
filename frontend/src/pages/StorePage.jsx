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

  const logout = () => {
    sessionStorage.removeItem("sarismart_token");
    window.location.href = "/login";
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
              onClick={logout}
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
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => {
                const variants = variantsByProduct[product.id] || [];
                const selectedVariant = getSelectedVariant(product);
                const availableStock = Number(
                  selectedVariant?.stock_quantity || 0
                );

                return (
                  <article
                    key={product.id}
                    className="group overflow-hidden rounded-2xl border border-[#244B35]/10 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="relative flex h-44 items-center justify-center overflow-hidden bg-[#F3F3EB]">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.product_name}
                          className="h-full w-full object-contain p-5 transition duration-300 group-hover:scale-105"
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="text-center text-[#244B35]/30">
                          <Package
                            size={48}
                            className="mx-auto mb-2"
                          />
                          <span className="text-xs font-medium">
                            SariSmart Product
                          </span>
                        </div>
                      )}

                      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-semibold text-[#244B35] shadow-sm">
                        {product.category_name || "General"}
                      </span>
                    </div>

                    <div className="p-4">
                      <h3 className="font-bold text-[#244B35]">
                        {product.product_name}
                      </h3>

                      <p className="mt-1 min-h-9 text-xs leading-relaxed text-gray-500">
                        {product.description || "Everyday store essential."}
                      </p>

                      {variants.length > 0 ? (
                        <>
                          <label className="mb-1.5 mt-3 block text-xs font-semibold text-gray-600">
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
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#244B35]"
                          >
                            {variants.map((variant) => (
                              <option
                                key={variant.id}
                                value={variant.id}
                              >
                                {variant.variant_name}
                                {" — "}
                                {money(variant.retail_price)}
                              </option>
                            ))}
                          </select>

                          <div className="mt-3 flex items-center justify-between">
                            <div>
                              <p className="text-lg font-bold text-[#244B35]">
                                {money(selectedVariant?.retail_price)}
                              </p>
                              <p className="text-[11px] text-gray-500">
                                {selectedVariant?.unit_label || "per unit"}
                              </p>
                            </div>

                            <span
                              className={`text-xs font-semibold ${
                                availableStock > 0
                                  ? availableStock <=
                                    Number(
                                      selectedVariant?.low_stock_threshold || 0
                                    )
                                    ? "text-amber-600"
                                    : "text-green-700"
                                  : "text-red-600"
                              }`}
                            >
                              {availableStock > 0
                                ? `${availableStock} in stock`
                                : "Out of stock"}
                            </span>
                          </div>

                          <button
                            onClick={() =>
                              addToCart(selectedVariant)
                            }
                            disabled={
                              cartLoading ||
                              !selectedVariant ||
                              availableStock <= 0
                            }
                            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#244B35] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193926] disabled:cursor-not-allowed disabled:bg-gray-300"
                          >
                            <Plus size={16} />
                            Add to Cart
                          </button>
                        </>
                      ) : (
                        <div className="mt-4 rounded-xl bg-gray-50 p-3 text-center text-xs text-gray-500">
                          No active variants available.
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
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            aria-label="Close cart"
            onClick={() => setCartOpen(false)}
            className="absolute inset-0 bg-black/40"
          />

          <aside className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-5">
              <div>
                <h2 className="text-xl font-bold text-[#244B35]">
                  Your Cart
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {cartCount} item(s) in your cart
                </p>
              </div>

              <button
                onClick={() => setCartOpen(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {cartItems.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingCart
                    size={42}
                    className="mx-auto mb-3 text-gray-300"
                  />
                  <h3 className="font-bold text-gray-700">
                    Your cart is empty
                  </h3>
                  <p className="mt-1 text-sm text-gray-400">
                    Add some products to get started.
                  </p>

                  <button
                    onClick={() => setCartOpen(false)}
                    className="mt-5 rounded-xl bg-[#244B35] px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {cartItems.map((item) => (
                    <div
                      key={item.variant_id}
                      className="rounded-xl border border-gray-100 p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate font-bold text-[#244B35]">
                            {item.product_name}
                          </h3>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {item.variant_name} · {item.unit_label}
                          </p>
                          <p className="mt-2 text-sm font-semibold text-[#D48A43]">
                            {money(item.retail_price)}
                          </p>
                        </div>

                        <button
                          onClick={() =>
                            removeCartItem(item.variant_id)
                          }
                          disabled={cartLoading}
                          className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          title="Remove item"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() =>
                              updateCartQuantity(
                                item.variant_id,
                                Number(item.quantity) - 1
                              )
                            }
                            disabled={cartLoading}
                            className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                          >
                            <Minus size={14} />
                          </button>

                          <span className="min-w-5 text-center text-sm font-bold">
                            {item.quantity}
                          </span>

                          <button
                            onClick={() =>
                              updateCartQuantity(
                                item.variant_id,
                                Number(item.quantity) + 1
                              )
                            }
                            disabled={
                              cartLoading ||
                              Number(item.quantity) >=
                                Number(item.stock_quantity)
                            }
                            className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <p className="text-sm font-bold text-[#244B35]">
                          {money(
                            Number(item.retail_price) *
                              Number(item.quantity)
                          )}
                        </p>
                      </div>

                      {Number(item.quantity) >
                        Number(item.stock_quantity) && (
                        <p className="mt-2 text-xs text-red-600">
                          The available stock has changed. Please adjust
                          the quantity.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="border-t border-gray-100 p-5">
                <div className="mb-4 flex justify-between text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-bold text-[#244B35]">
                    {money(cartSubtotal)}
                  </span>
                </div>

                <div className="rounded-xl bg-[#FAF9F4] p-3 text-xs leading-relaxed text-gray-500">
                  Delivery fees and order details will be handled during
                  checkout.
                </div>

                <button
  onClick={() => {
    setCartOpen(false);
    navigate("/store/checkout");
  }}
  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#244B35] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#193926]"
>
  Proceed to Checkout
  <ArrowRight size={17} />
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