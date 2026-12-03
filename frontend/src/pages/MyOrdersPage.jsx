
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  Clock3,
  CheckCircle2,
  Package,
  Truck,
  Store,
  RefreshCw,
  Eye,
  X,
  AlertCircle,
} from "lucide-react";

import api from "../services/api";

function getRows(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.orders)) return data.orders;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.orders)) return data.data.orders;
  return [];
}

function getDetails(data) {
  const container = data?.data ?? data;
  const order = container?.order ?? container;

  return {
    ...order,
    items:
      container?.items ??
      order?.items ??
      order?.order_items ??
      [],
  };
}

function money(value) {
  return `₱${Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function dateText(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-PH", {
        dateStyle: "medium",
        timeStyle: "short",
      });
}

function statusColor(status) {
  const colors = {
    PENDING: "bg-amber-100 text-amber-800",
    CONFIRMED: "bg-blue-100 text-blue-800",
    PREPARING: "bg-purple-100 text-purple-800",
    READY: "bg-emerald-100 text-emerald-800",
    COMPLETED: "bg-green-100 text-green-800",
    CANCELLED: "bg-red-100 text-red-800",
  };

  return (
    colors[String(status || "").toUpperCase()] ||
    "bg-gray-100 text-gray-700"
  );
}

function paymentColor(status) {
  const value = String(status || "").toUpperCase();

  if (value === "PAID") return "bg-green-100 text-green-800";
  if (value === "REFUNDED") return "bg-gray-100 text-gray-700";

  return "bg-amber-100 text-amber-800";
}

function Info({ label, value }) {
  return (
    <div className="rounded-xl border border-[#E7E4D9] bg-[#FAF9F4] p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-bold text-[#244B35]">
        {value || "—"}
      </p>
    </div>
  );
}

export default function MyOrdersPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [successMessage, setSuccessMessage] = useState(
    location.state?.successMessage || ""
  );

  const [newOrderNumber] = useState(
    location.state?.orderNumber || ""
  );

  // Load customer order history
  const loadOrders = async (refresh = false) => {
    try {
      if (refresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      const response = await api.get("/orders/my-orders");
      setOrders(getRows(response.data));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your order history."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  // Load individual order details
  const openDetails = async (orderId) => {
    try {
      setDetailsLoading(true);
      setSelectedOrder(null);
      setError("");

      const response = await api.get(`/orders/my-orders/${orderId}`);
      setSelectedOrder(getDetails(response.data));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load the selected order."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // Order summaries
  const activeOrders = orders.filter((order) => {
    const status = String(order.order_status || "").toUpperCase();
    return !["COMPLETED", "CANCELLED"].includes(status);
  }).length;

  const completedOrders = orders.filter(
    (order) =>
      String(order.order_status || "").toUpperCase() === "COMPLETED"
  ).length;

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#24372D]">

      {/* Animations */}
      <style>{`
        @keyframes ordersFadeUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes ordersScale {
          from {
            opacity: 0;
            transform: scale(0.96);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .orders-fade {
          animation: ordersFadeUp 400ms ease-out both;
        }

        .orders-card {
          animation: ordersFadeUp 450ms ease-out both;
        }

        .orders-modal {
          animation: ordersScale 200ms ease-out both;
        }

        @media (prefers-reduced-motion: reduce) {
          .orders-fade,
          .orders-card,
          .orders-modal {
            animation: none !important;
          }
        }
      `}</style>

      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#244B35]/10 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">

          <button
            onClick={() => navigate("/store")}
            className="flex items-center gap-2.5"
          >
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-[#244B35] transition-transform duration-200 hover:rotate-3 hover:scale-105">
              <img
                src="/sarismart-logo.png"
                alt="SariSmart"
                className="h-full w-full object-contain"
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
            <span>Back to Store</span>
          </button>

        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

        {/* Welcome Header */}
        <section className="orders-fade mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-[#244B35]/10 bg-[#E8EFE8] px-5 py-5 sm:flex-row sm:items-center sm:px-7">

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#D48A43]">
              Your shopping activity
            </p>

            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#244B35] sm:text-3xl">
              My Orders
            </h1>

            <p className="mt-1 text-xs text-gray-600 sm:text-sm">
              Your purchases, all in one place.
            </p>
          </div>

          <button
            onClick={() => loadOrders(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#244B35]/20 bg-white px-4 py-2.5 text-xs font-bold text-[#244B35] transition-all hover:-translate-y-0.5 hover:bg-[#244B35]/5 hover:shadow-sm active:scale-95 disabled:opacity-50 sm:self-center sm:text-sm"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh Orders
          </button>

        </section>

        {/* Success Message */}
        {successMessage && (
          <div className="orders-fade mb-5 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0" />

            <div className="min-w-0 flex-1">
              <p className="font-bold">{successMessage}</p>

              {newOrderNumber && (
                <p className="mt-1 text-xs">
                  Order reference: {newOrderNumber}
                </p>
              )}

              <button
                onClick={() => setSuccessMessage("")}
                className="mt-2 text-xs font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="orders-fade mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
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

        {/* Order Summary */}
        {!loading && orders.length > 0 && (
          <section className="orders-fade mb-6 grid grid-cols-3 gap-2 sm:gap-4">

            <div className="rounded-2xl border border-[#E7E4D9] bg-white p-3 shadow-sm sm:p-4">
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[#E8EFE8] text-[#244B35] sm:h-9 sm:w-9">
                <ShoppingBag size={17} />
              </div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-gray-400 sm:text-[10px]">
                All Orders
              </p>
              <p className="mt-1 text-xl font-extrabold text-[#244B35] sm:text-2xl">
                {orders.length}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E7E4D9] bg-white p-3 shadow-sm sm:p-4">
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700 sm:h-9 sm:w-9">
                <Clock3 size={17} />
              </div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-gray-400 sm:text-[10px]">
                In Progress
              </p>
              <p className="mt-1 text-xl font-extrabold text-[#244B35] sm:text-2xl">
                {activeOrders}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E7E4D9] bg-white p-3 shadow-sm sm:p-4">
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-green-50 text-green-700 sm:h-9 sm:w-9">
                <CheckCircle2 size={17} />
              </div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-gray-400 sm:text-[10px]">
                Completed
              </p>
              <p className="mt-1 text-xl font-extrabold text-[#244B35] sm:text-2xl">
                {completedOrders}
              </p>
            </div>

          </section>
        )}

        {/* Orders Heading */}
        <div className="orders-fade mb-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#D48A43]">
              Purchase history
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-[#244B35] sm:text-xl">
              Your recent orders
            </h2>
          </div>

          {!loading && orders.length > 0 && (
            <span className="rounded-full bg-[#E8EFE8] px-3 py-1.5 text-[10px] font-bold text-[#244B35]">
              {orders.length} total
            </span>
          )}
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex min-h-52 items-center justify-center gap-3 rounded-2xl border border-gray-100 bg-white p-12 text-sm text-gray-500">
            <RefreshCw size={19} className="animate-spin text-[#244B35]" />
            Loading your orders...
          </div>
        ) : orders.length === 0 ? (

          /* Empty Orders */
          <div className="orders-fade rounded-2xl border border-[#E7E4D9] bg-white px-5 py-14 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8EFE8] text-[#244B35]">
              <ShoppingBag size={30} strokeWidth={1.5} />
            </div>

            <h2 className="mt-5 text-lg font-extrabold text-[#244B35]">
              No orders yet ♡
            </h2>

            <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-gray-500 sm:text-sm">
              Your purchases will appear here after you place an order.
              Let's find something you need!
            </p>

            <button
              onClick={() => navigate("/store")}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#244B35] px-5 py-3 text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-[#193926] hover:shadow-md active:scale-95"
            >
              Start Shopping
              <ArrowRight size={17} />
            </button>
          </div>

        ) : (

          /* Order Cards */
          <div className="space-y-3">

            {orders.map((order, index) => (
              <article
                key={order.id}
                style={{
                  animationDelay: `${Math.min(index, 8) * 55}ms`,
                }}
                className="orders-card group overflow-hidden rounded-2xl border border-[#E7E4D9] bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#244B35]/20 hover:shadow-md"
              >

                <div className="h-1 bg-gradient-to-r from-[#244B35] via-[#D48A43] to-[#244B35]" />

                <div className="p-4 sm:p-5">

                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                    {/* Order Information */}
                    <div className="min-w-0 flex-1">

                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-extrabold text-[#244B35] sm:text-base">
                          {order.order_number || `Order #${order.id}`}
                        </h3>

                        <span
                          className={`rounded-full px-2.5 py-1 text-[9px] font-bold sm:text-[10px] ${statusColor(
                            order.order_status
                          )}`}
                        >
                          {order.order_status || "PENDING"}
                        </span>
                      </div>

                      <p className="mt-2 flex items-center gap-1.5 text-[10px] text-gray-500 sm:text-xs">
                        <Clock3 size={13} />
                        Placed on {dateText(order.created_at)}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">

                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF9F4] px-2.5 py-1.5 text-[9px] font-semibold text-gray-600 sm:text-[10px]">
                          {order.fulfillment_method === "DELIVERY" ? (
                            <Truck size={13} />
                          ) : (
                            <Store size={13} />
                          )}
                          {order.fulfillment_method || "—"}
                        </span>

                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF9F4] px-2.5 py-1.5 text-[9px] font-semibold text-gray-600 sm:text-[10px]">
                          <ShoppingBag size={13} />
                          {order.order_type || "ONLINE"}
                        </span>

                        <span
                          className={`rounded-lg px-2.5 py-1.5 text-[9px] font-bold sm:text-[10px] ${paymentColor(
                            order.payment_status
                          )}`}
                        >
                          {order.payment_status || "UNPAID"}
                        </span>

                      </div>
                    </div>

                    {/* Total and Details */}
                    <div className="flex items-center justify-between gap-4 border-t border-gray-100 pt-3 sm:justify-end sm:border-t-0 sm:pt-0">

                      <div>
                        <p className="text-[9px] font-semibold uppercase tracking-wider text-gray-400 sm:text-[10px]">
                          Order Total
                        </p>
                        <p className="mt-1 text-lg font-extrabold text-[#244B35] sm:text-xl">
                          {money(order.total ?? order.total_amount)}
                        </p>
                      </div>

                      <button
                        onClick={() => openDetails(order.id)}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#244B35] px-3.5 py-2.5 text-xs font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#193926] hover:shadow-md active:scale-95 sm:px-4 sm:text-sm"
                      >
                        <Eye size={15} />
                        Details
                        <ArrowRight size={14} />
                      </button>

                    </div>

                  </div>
                </div>
              </article>
            ))}

          </div>
        )}

        {/* Footer */}
        <footer className="mt-10 border-t border-[#244B35]/10 py-6 text-center">
          <p className="font-extrabold text-[#244B35]">
            Sari<span className="text-[#D48A43]">Smart</span>
          </p>
          <p className="mt-1 text-[10px] text-gray-500">
            Your neighborhood store, just a click away.
          </p>
        </footer>

      </main>

      {/* ORDER DETAILS MODAL */}
      {(detailsLoading || selectedOrder) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#24372D]/50 p-3 backdrop-blur-sm sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget && !detailsLoading) {
              setSelectedOrder(null);
            }
          }}
        >
          <div className="orders-modal max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/50 bg-[#FAF9F4] shadow-2xl">

            {detailsLoading ? (
              <div className="flex min-h-64 items-center justify-center gap-3 p-12 text-sm text-gray-500">
                <RefreshCw size={20} className="animate-spin text-[#244B35]" />
                Loading order details...
              </div>
            ) : (
              <>
                {/* Modal Header */}
                <div className="sticky top-0 z-10 flex items-start justify-between border-b border-[#E7E4D9] bg-white p-5">

                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#D48A43]">
                      Your purchase
                    </p>

                    <h2 className="mt-1 truncate text-lg font-extrabold text-[#244B35] sm:text-xl">
                      {selectedOrder.order_number ||
                        `Order #${selectedOrder.id}`}
                    </h2>

                    <p className="mt-1 text-[10px] text-gray-500">
                      {dateText(selectedOrder.created_at)}
                    </p>
                  </div>

                  <button
                    onClick={() => setSelectedOrder(null)}
                    aria-label="Close order details"
                    className="shrink-0 rounded-xl p-2 text-gray-500 transition hover:bg-gray-100 hover:text-[#244B35] active:scale-95"
                  >
                    <X size={20} />
                  </button>

                </div>

                <div className="space-y-5 p-4 sm:p-5">

                  {/* Order Status */}
                  <div className="rounded-xl border border-[#E7E4D9] bg-white p-4">

                    <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Order Overview
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-[10px] text-gray-400">
                          Order Status
                        </p>
                        <span
                          className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${statusColor(
                            selectedOrder.order_status
                          )}`}
                        >
                          {selectedOrder.order_status || "—"}
                        </span>
                      </div>

                      <div>
                        <p className="text-[10px] text-gray-400">
                          Payment Status
                        </p>
                        <span
                          className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${paymentColor(
                            selectedOrder.payment_status
                          )}`}
                        >
                          {selectedOrder.payment_status || "UNPAID"}
                        </span>
                      </div>
                    </div>

                  </div>

                  {/* Information */}
                  <div>
                    <h3 className="mb-3 text-sm font-extrabold text-[#244B35]">
                      Order Information
                    </h3>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <Info
                        label="Fulfillment"
                        value={selectedOrder.fulfillment_method}
                      />
                      <Info
                        label="Payment Method"
                        value={
                          selectedOrder.payment_method ||
                          "Not yet recorded"
                        }
                      />
                      <Info
                        label="Contact Number"
                        value={selectedOrder.customer_phone || "—"}
                      />
                      <Info
                        label="Order Date"
                        value={dateText(selectedOrder.created_at)}
                      />
                    </div>
                  </div>

                  {/* Delivery Address */}
                  {selectedOrder.delivery_address && (
                    <div className="rounded-xl border border-[#E7E4D9] bg-white p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Delivery Address
                      </p>

                      <p className="mt-1 text-sm font-semibold text-[#244B35]">
                        {selectedOrder.delivery_address}
                      </p>
                    </div>
                  )}

                  {/* Order Items */}
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-extrabold text-[#244B35]">
                        Order Items
                      </h3>

                      <span className="rounded-full bg-[#E8EFE8] px-2.5 py-1 text-[10px] font-bold text-[#244B35]">
                        {selectedOrder.items.length} item(s)
                      </span>
                    </div>

                    {selectedOrder.items.length === 0 ? (
                      <p className="rounded-xl border border-[#E7E4D9] bg-white p-4 text-sm text-gray-500">
                        No item details were returned.
                      </p>
                    ) : (
                      <div className="space-y-2">

                        {selectedOrder.items.map((item, index) => (
                          <div
                            key={item.id || index}
                            className="flex items-center justify-between gap-3 rounded-xl border border-[#E7E4D9] bg-white p-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">

                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8EFE8] text-[#244B35]">
                                <Package size={17} />
                              </div>

                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-[#244B35]">
                                  {item.product_name}
                                </p>

                                <p className="mt-0.5 text-[10px] text-gray-500">
                                  {item.variant_name} × {item.quantity}
                                </p>
                              </div>
                            </div>

                            <p className="shrink-0 text-xs font-extrabold text-[#244B35]">
                              {money(
                                item.line_total ??
                                  Number(item.unit_price || 0) *
                                    Number(item.quantity || 0)
                              )}
                            </p>

                          </div>
                        ))}

                      </div>
                    )}
                  </div>

                  {/* Order Total */}
                  <div className="rounded-xl border border-[#E7E4D9] bg-white p-4">

                    <div className="flex justify-between text-xs text-gray-500">
                      <span>Subtotal</span>
                      <span>{money(selectedOrder.subtotal)}</span>
                    </div>

                    <div className="mt-2 flex justify-between text-xs text-gray-500">
                      <span>Delivery Fee</span>
                      <span>{money(selectedOrder.delivery_fee)}</span>
                    </div>

                    <div className="mt-3 flex justify-between border-t border-gray-100 pt-3 font-extrabold text-[#244B35]">
                      <span className="text-sm">Total Amount</span>
                      <span className="text-lg">
                        {money(
                          selectedOrder.total ??
                            selectedOrder.total_amount
                        )}
                      </span>
                    </div>

                  </div>

                  {/* Notes */}
                  {selectedOrder.notes && (
                    <div className="rounded-xl border border-[#E7E4D9] bg-white p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Order Notes
                      </p>

                      <p className="mt-1 text-sm text-gray-600">
                        {selectedOrder.notes}
                      </p>
                    </div>
                  )}

                  <button
                    onClick={() => setSelectedOrder(null)}
                    className="w-full rounded-xl border border-[#244B35]/20 bg-white py-3 text-xs font-bold text-[#244B35] transition hover:bg-[#E8EFE8] active:scale-[0.98]"
                  >
                    Close Details
                  </button>

                </div>
              </>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
