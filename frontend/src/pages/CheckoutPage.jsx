
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  MapPin,
  Store,
  Truck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ClipboardCheck,
  Package,
  UserRound,
  Phone,
  FileText,
  ShieldCheck,
  X,
} from "lucide-react";

import api from "../services/api";

function getRows(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function money(value) {
  return `₱${Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function CheckoutPage() {
  const navigate = useNavigate();

  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [fulfillmentMethod, setFulfillmentMethod] = useState("PICKUP");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [notes, setNotes] = useState("");

  const subtotal = useMemo(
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

  const totalQuantity = useMemo(
    () =>
      cartItems.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
      ),
    [cartItems]
  );

  // Load cart and customer profile
  useEffect(() => {
    const loadCheckoutData = async () => {
      try {
        setLoading(true);
        setError("");

        const [cartResponse, profileResponse] = await Promise.all([
          api.get("/cart"),
          api.get("/auth/me"),
        ]);

        setCartItems(getRows(cartResponse.data, "items"));

        const profile =
          profileResponse.data?.user ||
          profileResponse.data?.data?.user ||
          profileResponse.data?.data ||
          profileResponse.data;

        setCustomerName(profile?.full_name || "");
        setCustomerPhone(profile?.phone || "");
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load checkout information."
        );
      } finally {
        setLoading(false);
      }
    };

    loadCheckoutData();
  }, []);

  // Place customer order
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (cartItems.length === 0) {
      setError("Your cart is empty. Add products before checking out.");
      return;
    }

    if (!customerName.trim() || !customerPhone.trim()) {
      setError("Please provide your name and contact number.");
      return;
    }

    if (
      fulfillmentMethod === "DELIVERY" &&
      !deliveryAddress.trim()
    ) {
      setError("Please provide your complete delivery address.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const orderPayload = {
        items: cartItems.map((item) => ({
          variant_id: Number(item.variant_id),
          quantity: Number(item.quantity),
        })),
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        fulfillment_method: fulfillmentMethod,
        delivery_address:
          fulfillmentMethod === "DELIVERY"
            ? deliveryAddress.trim()
            : null,
        delivery_fee: 0,
        notes: notes.trim(),
      };

      const response = await api.post("/orders", orderPayload);

      const orderData =
        response.data?.order ||
        response.data?.data?.order ||
        response.data?.data ||
        response.data;

      const orderNumber =
        orderData?.order_number ||
        orderData?.id ||
        response.data?.order_number ||
        response.data?.order_id ||
        "";

      // Clear cart only after successful order creation
      try {
        await api.delete("/cart");
      } catch (clearError) {
        console.error("Cart cleanup error:", clearError);
      }

      navigate("/store/orders", {
        state: {
          successMessage: "Your order was placed successfully!",
          orderNumber,
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to place your order. Please check your cart and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Loading Screen
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 bg-[#FAF9F4] text-sm text-gray-500">
        <RefreshCw size={19} className="animate-spin text-[#244B35]" />
        Preparing your checkout...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#24372D]">

      {/* Checkout Animations */}
      <style>{`
        @keyframes checkoutFade {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes checkoutScale {
          from {
            opacity: 0;
            transform: scale(0.97);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .checkout-fade {
          animation: checkoutFade 400ms ease-out both;
        }

        .checkout-card {
          animation: checkoutScale 350ms ease-out both;
        }

        @media (prefers-reduced-motion: reduce) {
          .checkout-fade,
          .checkout-card {
            animation: none !important;
          }
        }
      `}</style>

      {/* NAVIGATION */}
      <header className="sticky top-0 z-30 border-b border-[#244B35]/10 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">

          {/* Logo */}
          <button
            onClick={() => navigate("/store")}
            className="flex items-center gap-2.5"
          >
            <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-[#244B35] transition-transform duration-200 hover:rotate-3 hover:scale-105">
              <Store size={21} className="text-white" />
              <img
                src="/sarismart-logo.png"
                alt=""
                className="absolute inset-0 h-full w-full object-contain"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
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

          <button
            onClick={() => navigate("/store")}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#244B35] transition-all hover:bg-[#E8EFE8] active:scale-95 sm:text-sm"
          >
            <ArrowLeft size={16} />
            Back to Store
          </button>

        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

        {/* WELCOME SECTION */}
        <section className="checkout-fade mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-[#244B35]/10 bg-[#E8EFE8] px-5 py-5 sm:flex-row sm:items-center sm:px-7">

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#D48A43]">
              Almost there ♡
            </p>

            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#244B35] sm:text-3xl">
              Complete Your Order
            </h1>

            <p className="mt-1 text-xs text-gray-600 sm:text-sm">
              A few more details and your order is ready.
            </p>
          </div>

          {/* Checkout Progress */}
          <div className="flex items-center gap-2 self-start rounded-xl border border-white/70 bg-white/70 px-4 py-3 sm:self-center">

            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-green-100 text-green-700">
              <CheckCircle2 size={16} />
            </div>

            <div>
              <p className="text-[10px] font-bold text-[#244B35]">
                Shopping Cart
              </p>
              <p className="text-[9px] text-gray-400">
                Completed
              </p>
            </div>

            <ArrowRight size={14} className="mx-1 text-gray-300" />

            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#244B35] text-white">
              <span className="text-xs font-bold">2</span>
            </div>

            <div>
              <p className="text-[10px] font-bold text-[#244B35]">
                Checkout
              </p>
              <p className="text-[9px] text-gray-400">
                Current step
              </p>
            </div>
          </div>

        </section>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="checkout-fade mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
            <button
              onClick={() => setError("")}
              aria-label="Dismiss error"
              className="ml-auto"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* EMPTY CART */}
        {cartItems.length === 0 ? (
          <div className="checkout-fade rounded-2xl border border-[#E7E4D9] bg-white px-5 py-14 text-center shadow-sm">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8EFE8] text-[#244B35]">
              <ShoppingBag size={30} />
            </div>

            <h2 className="mt-5 text-lg font-extrabold text-[#244B35]">
              Your cart is empty ♡
            </h2>

            <p className="mt-2 text-xs text-gray-500 sm:text-sm">
              Add something to your cart before proceeding to checkout.
            </p>

            <button
              onClick={() => navigate("/store")}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#244B35] px-5 py-3 text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-[#193926] hover:shadow-md active:scale-95"
            >
              Browse Products
              <ArrowRight size={17} />
            </button>
          </div>

        ) : (

          <form
            onSubmit={handleSubmit}
            className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]"
          >

            {/* CHECKOUT FORM */}
            <div className="space-y-4">

              {/* CUSTOMER INFORMATION */}
              <section className="checkout-card rounded-2xl border border-[#E7E4D9] bg-white p-5 shadow-sm sm:p-6">

                <div className="mb-5 flex items-center gap-3">

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EFE8] text-[#244B35]">
                    <UserRound size={20} />
                  </div>

                  <div>
                    <h2 className="text-sm font-extrabold text-[#244B35] sm:text-base">
                      Customer Information
                    </h2>
                    <p className="text-[10px] text-gray-400">
                      Your contact details for this order
                    </p>
                  </div>

                </div>

                <div className="grid gap-4 sm:grid-cols-2">

                  <div>
                    <label
                      htmlFor="customerName"
                      className="mb-1.5 block text-xs font-bold text-gray-600"
                    >
                      Full Name
                    </label>

                    <div className="relative">
                      <UserRound
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />

                      <input
                        id="customerName"
                        value={customerName}
                        onChange={(event) =>
                          setCustomerName(event.target.value)
                        }
                        required
                        autoComplete="name"
                        className="w-full rounded-xl border border-gray-200 bg-[#FAF9F4] py-3 pl-9 pr-3 text-xs outline-none transition-all focus:border-[#244B35] focus:ring-2 focus:ring-[#244B35]/10 sm:text-sm"
                        placeholder="Enter your full name"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="customerPhone"
                      className="mb-1.5 block text-xs font-bold text-gray-600"
                    >
                      Contact Number
                    </label>

                    <div className="relative">
                      <Phone
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />

                      <input
                        id="customerPhone"
                        type="tel"
                        value={customerPhone}
                        onChange={(event) =>
                          setCustomerPhone(event.target.value)
                        }
                        required
                        autoComplete="tel"
                        className="w-full rounded-xl border border-gray-200 bg-[#FAF9F4] py-3 pl-9 pr-3 text-xs outline-none transition-all focus:border-[#244B35] focus:ring-2 focus:ring-[#244B35]/10 sm:text-sm"
                        placeholder="Enter your phone number"
                      />
                    </div>
                  </div>

                </div>
              </section>

              {/* FULFILLMENT METHOD */}
              <section className="checkout-card rounded-2xl border border-[#E7E4D9] bg-white p-5 shadow-sm sm:p-6">

                <div className="mb-5 flex items-center gap-3">

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EFE8] text-[#244B35]">
                    <MapPin size={20} />
                  </div>

                  <div>
                    <h2 className="text-sm font-extrabold text-[#244B35] sm:text-base">
                      Fulfillment Method
                    </h2>
                    <p className="text-[10px] text-gray-400">
                      How would you like to receive your order?
                    </p>
                  </div>

                </div>

                <div className="grid gap-3 sm:grid-cols-2">

                  {/* PICKUP */}
                  <button
                    type="button"
                    aria-pressed={fulfillmentMethod === "PICKUP"}
                    onClick={() => setFulfillmentMethod("PICKUP")}
                    className={`group rounded-xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.98] ${
                      fulfillmentMethod === "PICKUP"
                        ? "border-[#244B35] bg-[#E8EFE8]/60 ring-1 ring-[#244B35]"
                        : "border-gray-200 bg-white hover:border-[#244B35]/40"
                    }`}
                  >

                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EFE8] text-[#244B35] transition-transform duration-200 group-hover:scale-105">
                        <Store size={21} />
                      </div>

                      {fulfillmentMethod === "PICKUP" && (
                        <CheckCircle2
                          size={19}
                          className="text-[#244B35]"
                        />
                      )}
                    </div>

                    <p className="text-sm font-extrabold text-[#244B35]">
                      Store Pickup
                    </p>

                    <p className="mt-1 text-[10px] leading-5 text-gray-500 sm:text-xs">
                      Pick up your order directly at the store.
                    </p>

                  </button>

                  {/* DELIVERY */}
                  <button
                    type="button"
                    aria-pressed={fulfillmentMethod === "DELIVERY"}
                    onClick={() => setFulfillmentMethod("DELIVERY")}
                    className={`group rounded-xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.98] ${
                      fulfillmentMethod === "DELIVERY"
                        ? "border-[#244B35] bg-[#E8EFE8]/60 ring-1 ring-[#244B35]"
                        : "border-gray-200 bg-white hover:border-[#244B35]/40"
                    }`}
                  >

                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1DF] text-[#D48A43] transition-transform duration-200 group-hover:scale-105">
                        <Truck size={21} />
                      </div>

                      {fulfillmentMethod === "DELIVERY" && (
                        <CheckCircle2
                          size={19}
                          className="text-[#244B35]"
                        />
                      )}
                    </div>

                    <p className="text-sm font-extrabold text-[#244B35]">
                      Delivery
                    </p>

                    <p className="mt-1 text-[10px] leading-5 text-gray-500 sm:text-xs">
                      Have your order delivered to your address.
                    </p>

                  </button>

                </div>

                {/* DELIVERY ADDRESS */}
                {fulfillmentMethod === "DELIVERY" && (
                  <div className="checkout-fade mt-5">

                    <label
                      htmlFor="deliveryAddress"
                      className="mb-1.5 block text-xs font-bold text-gray-600"
                    >
                      Complete Delivery Address
                    </label>

                    <div className="relative">
                      <MapPin
                        size={17}
                        className="absolute left-3 top-3.5 text-gray-400"
                      />

                      <textarea
                        id="deliveryAddress"
                        value={deliveryAddress}
                        onChange={(event) =>
                          setDeliveryAddress(event.target.value)
                        }
                        required
                        rows={3}
                        autoComplete="street-address"
                        placeholder="House number, street, barangay, city..."
                        className="w-full resize-y rounded-xl border border-gray-200 bg-[#FAF9F4] py-3 pl-10 pr-3 text-xs outline-none transition-all focus:border-[#244B35] focus:ring-2 focus:ring-[#244B35]/10 sm:text-sm"
                      />
                    </div>

                    <p className="mt-2 text-[10px] leading-5 text-gray-400">
                      Delivery arrangements and any applicable fee can be
                      confirmed by the store.
                    </p>

                  </div>
                )}

              </section>

              {/* ORDER NOTES */}
              <section className="checkout-card rounded-2xl border border-[#E7E4D9] bg-white p-5 shadow-sm sm:p-6">

                <div className="mb-4 flex items-center gap-3">

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1DF] text-[#D48A43]">
                    <FileText size={19} />
                  </div>

                  <div>
                    <h2 className="text-sm font-extrabold text-[#244B35] sm:text-base">
                      Order Notes
                    </h2>
                    <p className="text-[10px] text-gray-400">
                      Optional special instructions
                    </p>
                  </div>

                </div>

                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={3}
                  placeholder="Any special instructions for your order?"
                  className="w-full resize-y rounded-xl border border-gray-200 bg-[#FAF9F4] px-3 py-3 text-xs outline-none transition-all focus:border-[#244B35] focus:ring-2 focus:ring-[#244B35]/10 sm:text-sm"
                />

              </section>

              {/* PAYMENT INFORMATION */}
              <section className="checkout-card rounded-2xl border border-[#E7E4D9] bg-[#E8EFE8]/60 p-4 sm:p-5">

                <div className="flex items-start gap-3">

                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#244B35]">
                    <ShieldCheck size={19} />
                  </div>

                  <div>
                    <p className="text-xs font-extrabold text-[#244B35]">
                      Payment Information
                    </p>

                    <p className="mt-1 text-[10px] leading-5 text-gray-600 sm:text-xs">
                      Your order will initially be marked as unpaid.
                      Payment will be recorded by store staff when it is
                      received. This checkout does not process online
                      payments.
                    </p>
                  </div>

                </div>

              </section>

              {/* SUBMIT BUTTON */}
              <button
                type="submit"
                disabled={submitting || cartItems.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#244B35] px-5 py-4 text-sm font-extrabold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#193926] hover:shadow-lg active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:shadow-none"
              >
                {submitting ? (
                  <>
                    <RefreshCw size={17} className="animate-spin" />
                    Placing Your Order...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={17} />
                    Place Order
                    <ArrowRight size={17} />
                  </>
                )}
              </button>

              <p className="text-center text-[10px] text-gray-400">
                Please review your order details before placing your order.
              </p>

            </div>

            {/* ORDER SUMMARY */}
            <aside className="checkout-card h-fit rounded-2xl border border-[#E7E4D9] bg-white p-5 shadow-sm lg:sticky lg:top-24 lg:p-6">

              <div className="mb-5 flex items-center justify-between">

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#D48A43]">
                    Almost yours
                  </p>

                  <h2 className="mt-1 text-lg font-extrabold text-[#244B35]">
                    Order Summary
                  </h2>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EFE8] text-[#244B35]">
                  <ShoppingBag size={20} />
                </div>

              </div>

              {/* Item Count */}
              <div className="mb-4 flex items-center justify-between rounded-xl bg-[#FAF9F4] px-3 py-2.5">
                <span className="text-xs font-medium text-gray-500">
                  Your selected items
                </span>

                <span className="rounded-full bg-[#E8EFE8] px-2.5 py-1 text-[10px] font-bold text-[#244B35]">
                  {totalQuantity} items
                </span>
              </div>

              {/* Products */}
              <div className="max-h-72 space-y-3 overflow-y-auto pr-1">

                {cartItems.map((item) => (
                  <div
                    key={item.variant_id}
                    className="flex items-center gap-3 rounded-xl border border-[#E7E4D9] bg-white p-2.5 transition-colors hover:bg-[#FAF9F4]"
                  >

                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F4F4ED]">

                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.product_name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <Package
                          size={23}
                          className="text-[#244B35]/40"
                        />
                      )}

                    </div>

                    <div className="min-w-0 flex-1">

                      <p className="truncate text-xs font-bold text-[#244B35]">
                        {item.product_name}
                      </p>

                      <p className="mt-0.5 truncate text-[10px] text-gray-500">
                        {item.variant_name}
                      </p>

                      <p className="mt-1 text-[10px] text-gray-400">
                        Qty: {item.quantity}
                      </p>

                    </div>

                    <p className="shrink-0 text-xs font-extrabold text-[#244B35]">
                      {money(
                        Number(item.retail_price) *
                          Number(item.quantity)
                      )}
                    </p>

                  </div>
                ))}

              </div>

              {/* Summary Totals */}
              <div className="mt-5 space-y-3 border-t border-gray-100 pt-4">

                <div className="flex justify-between text-xs text-gray-500">
                  <span>Subtotal</span>
                  <span className="font-semibold text-gray-700">
                    {money(subtotal)}
                  </span>
                </div>

                <div className="flex justify-between text-xs text-gray-500">
                  <span>Delivery Fee</span>
                  <span className="font-semibold text-gray-700">
                    To be confirmed
                  </span>
                </div>

                <div className="rounded-xl bg-[#E8EFE8]/60 p-3">

                  <div className="flex items-center justify-between gap-2">

                    <span className="text-sm font-extrabold text-[#244B35]">
                      Estimated Total
                    </span>

                    <span className="text-xl font-extrabold text-[#244B35]">
                      {money(subtotal)}
                    </span>

                  </div>

                  <p className="mt-1 text-[9px] text-gray-500">
                    Final amount is subject to server-side pricing and stock validation.
                  </p>

                </div>

              </div>

              {/* Fulfillment Reminder */}
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#FFF8EC] p-3">

                {fulfillmentMethod === "DELIVERY" ? (
                  <Truck size={17} className="mt-0.5 shrink-0 text-[#D48A43]" />
                ) : (
                  <Store size={17} className="mt-0.5 shrink-0 text-[#D48A43]" />
                )}

                <div>
                  <p className="text-[10px] font-bold text-[#8A623B]">
                    {fulfillmentMethod === "DELIVERY"
                      ? "Delivery selected"
                      : "Store pickup selected"}
                  </p>

                  <p className="mt-0.5 text-[9px] leading-4 text-[#8A623B]">
                    {fulfillmentMethod === "DELIVERY"
                      ? "The store will confirm the delivery arrangements."
                      : "You can collect your order directly from the store."}
                  </p>
                </div>

              </div>

            </aside>

          </form>
        )}

        {/* FOOTER */}
        <footer className="mt-10 border-t border-[#244B35]/10 py-6 text-center">
          <p className="font-extrabold text-[#244B35]">
            Sari<span className="text-[#D48A43]">Smart</span>
          </p>

          <p className="mt-1 text-[10px] text-gray-500">
            Your neighborhood store, just a click away.
          </p>
        </footer>

      </main>

    </div>
  );
}
