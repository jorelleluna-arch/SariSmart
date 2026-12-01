import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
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

  return colors[status] || "bg-gray-100 text-gray-700";
}

function paymentColor(status) {
  if (status === "PAID") return "bg-green-100 text-green-800";
  if (status === "REFUNDED") return "bg-gray-100 text-gray-700";
  return "bg-amber-100 text-amber-800";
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

  return (
    <div className="min-h-screen bg-[#FAF9F4] px-4 py-10 md:px-8 md:py-12">
      <div className="mx-auto max-w-6xl">
        <button
          onClick={() => navigate("/store")}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#244B35] hover:underline"
        >
          <ArrowLeft size={17} />
          Back to Store
        </button>

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-[#D48A43]">
              Your Purchases
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#244B35] md:text-4xl">
              My Orders
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Track your orders and review your previous purchases.
            </p>
          </div>

          <button
            onClick={() => loadOrders(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#244B35]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#244B35] hover:bg-[#244B35]/5 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh Orders
          </button>
        </div>

        {successMessage && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 size={18} />
              {successMessage}
            </div>

            {newOrderNumber && (
              <p className="mt-1 pl-6">
                Order reference: {newOrderNumber}
              </p>
            )}

            <button
              onClick={() => setSuccessMessage("")}
              className="mt-2 pl-6 text-xs underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 rounded-2xl border border-gray-100 bg-white p-16 text-sm text-gray-500">
            <RefreshCw size={19} className="animate-spin" />
            Loading your orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-14 text-center">
            <ShoppingBag
              size={42}
              className="mx-auto mb-3 text-gray-300"
            />
            <h2 className="font-bold text-gray-700">
              No orders yet
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Your purchases will appear here after you place an order.
            </p>
            <button
              onClick={() => navigate("/store")}
              className="mt-5 rounded-xl bg-[#244B35] px-5 py-3 text-sm font-semibold text-white"
            >
              Start Shopping
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <article
                key={order.id}
                className="group relative overflow-hidden rounded-2xl border border-[#E7E4D9] border-l-4 border-l-[#D48A43] bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md md:p-6"
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-extrabold tracking-tight text-[#244B35]">
                        {order.order_number || `Order #${order.id}`}
                      </h2>

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusColor(
                          order.order_status
                        )}`}
                      >
                        {order.order_status}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-gray-500">
                      Placed on {dateText(order.created_at)}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-500">
                      <span className="inline-flex items-center gap-1.5">
                        {order.fulfillment_method === "DELIVERY" ? (
                          <Truck size={14} />
                        ) : (
                          <Store size={14} />
                        )}
                        {order.fulfillment_method || "—"}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <ShoppingBag size={14} />
                        {order.order_type || "ONLINE"}
                      </span>

                      <span
                        className={`rounded-full px-2 py-1 font-semibold ${paymentColor(
                          order.payment_status
                        )}`}
                      >
                        {order.payment_status || "UNPAID"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-5 md:justify-end">
                    <div>
                      <p className="text-xs text-gray-500">
                        Order Total
                      </p>
                      <p className="text-xl font-bold text-[#244B35]">
                        {money(order.total ?? order.total_amount)}
                      </p>
                    </div>

                    <button
                      onClick={() => openDetails(order.id)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#244B35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#193926]"
                    >
                      <Eye size={16} />
                      Details
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {(detailsLoading || selectedOrder) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            {detailsLoading ? (
              <div className="flex items-center justify-center gap-3 p-16 text-sm text-gray-500">
                <RefreshCw size={19} className="animate-spin" />
                Loading order details...
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between border-b border-gray-100 p-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#D48A43]">
                      Order Details
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-[#244B35]">
                      {selectedOrder.order_number ||
                        `Order #${selectedOrder.id}`}
                    </h2>
                  </div>

                  <button
                    onClick={() => setSelectedOrder(null)}
                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-5 p-5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Info
                      label="Order Status"
                      value={selectedOrder.order_status}
                    />
                    <Info
                      label="Payment Status"
                      value={selectedOrder.payment_status}
                    />
                    <Info
                      label="Fulfillment"
                      value={selectedOrder.fulfillment_method}
                    />
                    <Info
                      label="Payment Method"
                      value={selectedOrder.payment_method || "Not yet recorded"}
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

                  {selectedOrder.delivery_address && (
                    <div className="rounded-xl bg-[#FAF9F4] p-3">
                      <p className="text-xs text-gray-500">
                        Delivery Address
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#244B35]">
                        {selectedOrder.delivery_address}
                      </p>
                    </div>
                  )}

                  <div>
                    <h3 className="mb-3 font-bold text-[#244B35]">
                      Items
                    </h3>

                    {selectedOrder.items.length === 0 ? (
                      <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                        No item details were returned.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {selectedOrder.items.map((item, index) => (
                          <div
                            key={item.id || index}
                            className="flex justify-between gap-4 border-b border-gray-100 pb-3 last:border-b-0"
                          >
                            <div>
                              <p className="text-sm font-semibold text-gray-800">
                                {item.product_name}
                              </p>
                              <p className="mt-0.5 text-xs text-gray-500">
                                {item.variant_name} × {item.quantity}
                              </p>
                            </div>

                            <p className="text-sm font-semibold text-[#244B35]">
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

                  <div className="rounded-xl bg-[#FAF9F4] p-4">
                    <div className="flex justify-between text-sm text-gray-500">
                      <span>Subtotal</span>
                      <span>{money(selectedOrder.subtotal)}</span>
                    </div>

                    <div className="mt-2 flex justify-between text-sm text-gray-500">
                      <span>Delivery Fee</span>
                      <span>{money(selectedOrder.delivery_fee)}</span>
                    </div>

                    <div className="mt-3 flex justify-between border-t border-gray-200 pt-3 font-bold text-[#244B35]">
                      <span>Total</span>
                      <span className="text-lg">
                        {money(
                          selectedOrder.total ??
                            selectedOrder.total_amount
                        )}
                      </span>
                    </div>
                  </div>

                  {selectedOrder.notes && (
                    <div>
                      <p className="text-sm font-semibold text-gray-700">
                        Notes
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {selectedOrder.notes}
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-xl bg-[#FAF9F4] p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-[#244B35]">
        {value || "—"}
      </p>
    </div>
  );
}