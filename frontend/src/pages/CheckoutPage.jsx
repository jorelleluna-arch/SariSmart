import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ShoppingBag,
  MapPin,
  Store,
  Truck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ClipboardCheck,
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

      // Clear the cart only after the backend successfully creates the order.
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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 bg-[#FAF9F4] text-sm text-gray-500">
        <RefreshCw size={19} className="animate-spin" />
        Preparing checkout...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F4] px-4 py-8 md:px-8 md:py-12">
      <div className="mx-auto max-w-6xl">
        <button
          onClick={() => navigate("/store")}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#244B35] hover:underline"
        >
          <ArrowLeft size={17} />
          Back to Store
        </button>

        <div className="mb-8">
          <p className="text-sm font-semibold text-[#D48A43]">
            Almost There
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#244B35] md:text-4xl">
            Complete Your Order
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Review your items and provide your order information.
          </p>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {cartItems.length === 0 ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center">
            <ShoppingBag
              size={42}
              className="mx-auto mb-3 text-gray-300"
            />
            <h2 className="font-bold text-gray-700">
              Your cart is empty
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Add products to your cart before proceeding to checkout.
            </p>
            <button
              onClick={() => navigate("/store")}
              className="mt-5 rounded-xl bg-[#244B35] px-5 py-3 text-sm font-semibold text-white"
            >
              Browse Products
            </button>
          </div>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_0.7fr]">
            <form
              onSubmit={handleSubmit}
              className="space-y-7 rounded-3xl border border-[#E7E4D9] bg-white p-5 shadow-sm md:p-7"
            >
              <section>
                <div className="mb-4 flex items-center gap-2">
                  <ClipboardCheck className="text-[#D48A43]" size={20} />
                  <h2 className="font-bold text-[#244B35]">
                    Customer Information
                  </h2>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-600">
                      Full Name
                    </label>
                    <input
                      value={customerName}
                      onChange={(event) =>
                        setCustomerName(event.target.value)
                      }
                      required
                      className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#244B35]"
                      placeholder="Enter your full name"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-600">
                      Contact Number
                    </label>
                    <input
                      value={customerPhone}
                      onChange={(event) =>
                        setCustomerPhone(event.target.value)
                      }
                      required
                      className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#244B35]"
                      placeholder="Enter your phone number"
                    />
                  </div>
                </div>
              </section>

              <section className="border-t border-gray-100 pt-6">
                <div className="mb-4 flex items-center gap-2">
                  <MapPin className="text-[#D48A43]" size={20} />
                  <h2 className="font-bold text-[#244B35]">
                    Fulfillment Method
                  </h2>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setFulfillmentMethod("PICKUP")}
                    className={`rounded-xl border p-4 text-left transition ${
                      fulfillmentMethod === "PICKUP"
                        ? "border-[#244B35] bg-[#244B35]/5 ring-1 ring-[#244B35]"
                        : "border-gray-200 hover:border-[#244B35]/40"
                    }`}
                  >
                    <Store
                      size={22}
                      className="mb-3 text-[#244B35]"
                    />
                    <p className="font-bold text-[#244B35]">
                      Store Pickup
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Pick up your order at the store.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFulfillmentMethod("DELIVERY")}
                    className={`rounded-xl border p-4 text-left transition ${
                      fulfillmentMethod === "DELIVERY"
                        ? "border-[#244B35] bg-[#244B35]/5 ring-1 ring-[#244B35]"
                        : "border-gray-200 hover:border-[#244B35]/40"
                    }`}
                  >
                    <Truck
                      size={22}
                      className="mb-3 text-[#244B35]"
                    />
                    <p className="font-bold text-[#244B35]">
                      Delivery
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Have your order delivered to your address.
                    </p>
                  </button>
                </div>

                {fulfillmentMethod === "DELIVERY" && (
                  <div className="mt-4">
                    <label className="mb-1.5 block text-sm font-medium text-gray-600">
                      Complete Delivery Address
                    </label>
                    <textarea
                      value={deliveryAddress}
                      onChange={(event) =>
                        setDeliveryAddress(event.target.value)
                      }
                      required
                      rows={3}
                      placeholder="House number, street, barangay, city..."
                      className="w-full resize-y rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#244B35]"
                    />
                    <p className="mt-1 text-xs text-gray-400">
                      Delivery arrangements and any applicable fee can be
                      confirmed by the store.
                    </p>
                  </div>
                )}
              </section>

              <section className="border-t border-gray-100 pt-6">
                <label className="mb-1.5 block font-bold text-[#244B35]">
                  Order Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={3}
                  placeholder="Any special instructions for your order?"
                  className="w-full resize-y rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#244B35]"
                />
              </section>

              <div className="rounded-xl bg-[#FAF9F4] p-4">
                <p className="text-sm font-semibold text-[#244B35]">
                  Payment Information
                </p>
                <p className="mt-1 text-xs leading-relaxed text-gray-500">
                  Your order will initially be marked as unpaid. Payment
                  will be recorded by store staff when it is received.
                  This checkout does not process online payments.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting || cartItems.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#244B35] px-5 py-4 text-sm font-extrabold text-white shadow-md transition duration-200 hover:-translate-y-0.5 hover:bg-[#193926] hover:shadow-lg disabled:cursor-not-allowed disabled:bg-gray-300 disabled:shadow-none"
              >
                {submitting ? (
                  <>
                    <RefreshCw size={17} className="animate-spin" />
                    Placing Order...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={17} />
                    Place Order
                  </>
                )}
              </button>
            </form>

            <aside className="h-fit rounded-3xl border border-[#E7E4D9] bg-white p-5 shadow-sm md:sticky md:top-6 md:p-6">
              <h2 className="mb-5 font-bold text-[#244B35]">
                Order Summary
              </h2>

              <div className="max-h-80 space-y-4 overflow-y-auto">
                {cartItems.map((item) => (
                  <div
                    key={item.variant_id}
                    className="flex justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800">
                        {item.product_name}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {item.variant_name} × {item.quantity}
                      </p>
                    </div>

                    <p className="shrink-0 text-sm font-semibold text-[#244B35]">
                      {money(
                        Number(item.retail_price) *
                          Number(item.quantity)
                      )}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-5 space-y-3 border-t border-gray-100 pt-4">
                <div className="flex justify-between text-sm text-gray-500">
                  <span>Subtotal</span>
                  <span>{money(subtotal)}</span>
                </div>

                <div className="flex justify-between text-sm text-gray-500">
                  <span>Delivery Fee</span>
                  <span>To be confirmed</span>
                </div>

                <div className="flex justify-between border-t border-gray-100 pt-3 font-bold text-[#244B35]">
                  <span>Estimated Total</span>
                  <span className="text-lg">{money(subtotal)}</span>
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-gray-400">
                The final order total is calculated by the server using
                current product prices and stock.
              </p>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}