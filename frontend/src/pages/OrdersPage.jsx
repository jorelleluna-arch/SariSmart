import { useCallback, useEffect, useMemo, useState } from "react";
import {
  RefreshCw,
  Search,
  Eye,
  X,
  ShoppingBag,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  Package,
  Truck,
  Store,
  CreditCard,
} from "lucide-react";

import api from "../services/api";
import DashboardSidebar from "../components/DashboardSidebar";

function getRows(responseData) {
  if (Array.isArray(responseData)) return responseData;
  if (Array.isArray(responseData?.orders)) return responseData.orders;
  if (Array.isArray(responseData?.data)) return responseData.data;
  if (Array.isArray(responseData?.data?.orders)) {
    return responseData.data.orders;
  }
  return [];
}

function getOrderDetails(responseData) {
  const container = responseData?.data ?? responseData;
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

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

function formatMoney(value) {
  return `₱${Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getStatusColor(status) {
  switch (status) {
    case "PENDING":
      return "bg-amber-100 text-amber-800";
    case "CONFIRMED":
      return "bg-blue-100 text-blue-800";
    case "PREPARING":
      return "bg-purple-100 text-purple-800";
    case "READY":
      return "bg-emerald-100 text-emerald-800";
    case "COMPLETED":
      return "bg-green-100 text-green-800";
    case "CANCELLED":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

function getPaymentColor(status) {
  if (status === "PAID") return "bg-green-100 text-green-800";
  if (status === "REFUNDED") return "bg-gray-100 text-gray-700";
  return "bg-amber-100 text-amber-800";
}

function getCustomerName(order) {
  return (
    order.customer_name ||
    order.full_name ||
    order.name ||
    (order.customer_id
      ? `Customer #${order.customer_id}`
      : "Walk-in customer")
  );
}

function getNextStatus(status) {
  const transitions = {
    CONFIRMED: "PREPARING",
    PREPARING: "READY",
    READY: "COMPLETED",
  };

  return transitions[status] || null;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("CASH");

  const loadOrders = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await api.get("/orders");
      setOrders(getRows(response.data));
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to load orders. Please try again.")
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const orderNumber = String(order.order_number || "").toLowerCase();
      const customerName = getCustomerName(order).toLowerCase();
      const searchTerm = search.toLowerCase();

      const matchesSearch =
        orderNumber.includes(searchTerm) ||
        customerName.includes(searchTerm);

      const matchesStatus =
        statusFilter === "ALL" ||
        order.order_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const summary = useMemo(() => {
    return {
      total: orders.length,
      pending: orders.filter(
        (order) => order.order_status === "PENDING"
      ).length,
      processing: orders.filter((order) =>
        ["CONFIRMED", "PREPARING", "READY"].includes(order.order_status)
      ).length,
      completed: orders.filter(
        (order) => order.order_status === "COMPLETED"
      ).length,
    };
  }, [orders]);

  const openOrderDetails = async (orderId) => {
    try {
      setSelectedOrder(null);
      setDetailsLoading(true);
      setError("");

      const response = await api.get(`/orders/${orderId}`);
      setSelectedOrder(getOrderDetails(response.data));
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to load order details.")
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const refreshSelectedOrder = async (orderId) => {
    const response = await api.get(`/orders/${orderId}`);
    setSelectedOrder(getOrderDetails(response.data));
  };

  const confirmOrder = async () => {
    if (!selectedOrder) return;

    const confirmed = window.confirm(
      "Confirm this order? Stock will be deducted from inventory."
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      setError("");
      setMessage("");

      await api.patch(`/orders/${selectedOrder.id}/confirm`);

      setMessage("Order confirmed successfully.");
      await loadOrders(true);
      await refreshSelectedOrder(selectedOrder.id);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to confirm this order. Check the available stock."
        )
      );
    } finally {
      setActionLoading(false);
    }
  };

  const updateOrderStatus = async (newStatus) => {
    if (!selectedOrder) return;

    try {
      setActionLoading(true);
      setError("");
      setMessage("");

      await api.patch(`/orders/${selectedOrder.id}/status`, {
        order_status: newStatus,
      });

      setMessage(`Order status updated to ${newStatus}.`);
      await loadOrders(true);
      await refreshSelectedOrder(selectedOrder.id);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to update the order status.")
      );
    } finally {
      setActionLoading(false);
    }
  };

  const recordPayment = async () => {
    if (!selectedOrder) return;

    const confirmed = window.confirm(
      `Record this order as paid using ${paymentMethod}?`
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      setError("");
      setMessage("");

      await api.patch(`/orders/${selectedOrder.id}/payment`, {
        payment_method: paymentMethod,
      });

      setMessage("Payment recorded successfully.");
      await loadOrders(true);
      await refreshSelectedOrder(selectedOrder.id);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to record this payment.")
      );
    } finally {
      setActionLoading(false);
    }
  };

  const cancelOrder = async () => {
    if (!selectedOrder) return;

    const confirmed = window.confirm(
      "Cancel this unpaid order? Any deducted stock will be returned."
    );

    if (!confirmed) return;

    await updateOrderStatus("CANCELLED");
  };

  return (
    <div className="min-h-screen bg-[#FAF9F4] md:flex">
      <DashboardSidebar />

      <main className="min-w-0 flex-1 p-5 md:p-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="mb-1 text-sm font-medium text-[#D48A43]">
                Store Operations
              </p>
              <h1 className="text-2xl font-bold text-[#244B35] md:text-3xl">
                Orders
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                View orders and manage their fulfillment and payment.
              </p>
            </div>

            <button
              onClick={() => loadOrders(true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#244B35]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#244B35] transition hover:bg-[#244B35]/5 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {message && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
              <CheckCircle2 size={18} />
              <p>{message}</p>
              <button
                onClick={() => setMessage("")}
                className="ml-auto text-green-800 hover:opacity-70"
              >
                <X size={17} />
              </button>
            </div>
          )}

          <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              title="Total Orders"
              value={summary.total}
              icon={ShoppingBag}
            />
            <SummaryCard
              title="Pending"
              value={summary.pending}
              icon={Clock3}
            />
            <SummaryCard
              title="In Progress"
              value={summary.processing}
              icon={Package}
            />
            <SummaryCard
              title="Completed"
              value={summary.completed}
              icon={CheckCircle2}
            />
          </div>

          <section className="overflow-hidden rounded-2xl border border-[#244B35]/10 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-gray-100 p-5 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-bold text-[#244B35]">
                  Order List
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Review customer orders and walk-in sales.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search order or customer..."
                    className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#244B35] sm:w-64"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#244B35]"
                >
                  <option value="ALL">All statuses</option>
                  <option value="PENDING">Pending</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="PREPARING">Preparing</option>
                  <option value="READY">Ready</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
                <RefreshCw size={18} className="animate-spin" />
                Loading orders...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="p-12 text-center">
                <ShoppingBag
                  size={35}
                  className="mx-auto mb-3 text-gray-300"
                />
                <p className="font-semibold text-gray-600">
                  No orders found
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  Orders will appear here once customers place orders or staff
                  record walk-in sales.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-[#FAF9F4] text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-5 py-4">Order</th>
                      <th className="px-5 py-4">Customer</th>
                      <th className="px-5 py-4">Type</th>
                      <th className="px-5 py-4">Total</th>
                      <th className="px-5 py-4">Order Status</th>
                      <th className="px-5 py-4">Payment</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="transition hover:bg-[#FAF9F4]/70"
                      >
                        <td className="px-5 py-4 font-semibold text-[#244B35]">
                          {order.order_number || `#${order.id}`}
                        </td>

                        <td className="px-5 py-4 text-gray-700">
                          {getCustomerName(order)}
                        </td>

                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 text-gray-600">
                            {order.order_type === "WALK_IN" ? (
                              <Store size={15} />
                            ) : (
                              <ShoppingBag size={15} />
                            )}
                            {order.order_type || "ONLINE"}
                          </span>
                        </td>

                        <td className="px-5 py-4 font-semibold text-gray-800">
                          {formatMoney(order.total ?? order.total_amount)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusColor(
                              order.order_status
                            )}`}
                          >
                            {order.order_status || "UNKNOWN"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getPaymentColor(
                              order.payment_status
                            )}`}
                          >
                            {order.payment_status || "UNPAID"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-gray-500">
                          {formatDate(order.created_at)}
                        </td>

                        <td className="px-5 py-4">
                          <button
                            onClick={() => openOrderDetails(order.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#244B35] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#193926]"
                          >
                            <Eye size={14} />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && (
              <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
                Showing {filteredOrders.length} of {orders.length} orders
              </div>
            )}
          </section>
        </div>
      </main>

      {(detailsLoading || selectedOrder) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            {detailsLoading ? (
              <div className="flex items-center justify-center gap-3 p-16 text-sm text-gray-500">
                <RefreshCw size={18} className="animate-spin" />
                Loading order details...
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between border-b border-gray-100 p-5">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-[#D48A43]">
                      Order Details
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-[#244B35]">
                      {selectedOrder.order_number ||
                        `Order #${selectedOrder.id}`}
                    </h2>
                    <p className="mt-1 text-xs text-gray-500">
                      Placed {formatDate(selectedOrder.created_at)}
                    </p>
                  </div>

                  <button
                    onClick={() => setSelectedOrder(null)}
                    className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-5 p-5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <InfoCard
                      label="Customer"
                      value={getCustomerName(selectedOrder)}
                    />
                    <InfoCard
                      label="Order Type"
                      value={selectedOrder.order_type || "ONLINE"}
                    />
                    <InfoCard
                      label="Fulfillment"
                      value={selectedOrder.fulfillment_method || "—"}
                    />
                    <InfoCard
                      label="Phone"
                      value={selectedOrder.customer_phone || "—"}
                    />
                    <InfoCard
                      label="Order Status"
                      value={selectedOrder.order_status || "—"}
                    />
                    <InfoCard
                      label="Payment Status"
                      value={selectedOrder.payment_status || "—"}
                    />
                  </div>

                  <div>
                    <h3 className="mb-3 font-bold text-[#244B35]">
                      Items Ordered
                    </h3>

                    {selectedOrder.items.length === 0 ? (
                      <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                        No order items were returned for this order.
                      </p>
                    ) : (
                      <div className="overflow-hidden rounded-xl border border-gray-100">
                        {selectedOrder.items.map((item, index) => (
                          <div
                            key={item.id || index}
                            className="flex items-center justify-between gap-4 border-b border-gray-100 p-3 last:border-b-0"
                          >
                            <div>
                              <p className="font-semibold text-gray-800">
                                {item.product_name || "Product"}
                              </p>
                              <p className="mt-0.5 text-xs text-gray-500">
                                {item.variant_name || "Standard"} · Qty:{" "}
                                {item.quantity}
                              </p>
                            </div>

                            <p className="shrink-0 font-semibold text-gray-700">
                              {formatMoney(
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
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Subtotal</span>
                      <span>
                        {formatMoney(selectedOrder.subtotal)}
                      </span>
                    </div>

                    <div className="mt-2 flex justify-between text-sm text-gray-600">
                      <span>Delivery Fee</span>
                      <span>
                        {formatMoney(selectedOrder.delivery_fee)}
                      </span>
                    </div>

                    <div className="mt-3 flex justify-between border-t border-gray-200 pt-3 font-bold text-[#244B35]">
                      <span>Total</span>
                      <span className="text-lg">
                        {formatMoney(
                          selectedOrder.total ??
                            selectedOrder.total_amount
                        )}
                      </span>
                    </div>
                  </div>

                  {selectedOrder.notes && (
                    <div>
                      <p className="text-sm font-semibold text-gray-700">
                        Order Notes
                      </p>
                      <p className="mt-1 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
                        {selectedOrder.notes}
                      </p>
                    </div>
                  )}

                  <div className="border-t border-gray-100 pt-4">
                    <h3 className="mb-3 font-bold text-[#244B35]">
                      Order Actions
                    </h3>

                    <div className="flex flex-wrap gap-2">
                      {selectedOrder.order_status === "PENDING" && (
                        <button
                          onClick={confirmOrder}
                          disabled={actionLoading}
                          className="rounded-lg bg-[#244B35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#193926] disabled:opacity-50"
                        >
                          Confirm Order
                        </button>
                      )}

                      {getNextStatus(selectedOrder.order_status) && (
                        <button
                          onClick={() =>
                            updateOrderStatus(
                              getNextStatus(selectedOrder.order_status)
                            )
                          }
                          disabled={actionLoading}
                          className="rounded-lg bg-[#D48A43] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                        >
                          {selectedOrder.order_status === "CONFIRMED" &&
                            "Start Preparing"}
                          {selectedOrder.order_status === "PREPARING" &&
                            "Mark as Ready"}
                          {selectedOrder.order_status === "READY" &&
                            "Mark as Completed"}
                        </button>
                      )}

                      {selectedOrder.order_status === "CONFIRMED" &&
                        selectedOrder.payment_status === "UNPAID" && (
                          <button
                            onClick={cancelOrder}
                            disabled={actionLoading}
                            className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            Cancel Order
                          </button>
                        )}
                    </div>

                    {selectedOrder.payment_status === "UNPAID" &&
                      selectedOrder.order_status !== "CANCELLED" && (
                        <div className="mt-4 rounded-xl border border-gray-100 p-4">
                          <p className="mb-2 text-sm font-semibold text-gray-700">
                            Record Customer Payment
                          </p>

                          <div className="flex flex-col gap-2 sm:flex-row">
                            <select
                              value={paymentMethod}
                              onChange={(event) =>
                                setPaymentMethod(event.target.value)
                              }
                              className="flex-1 rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#244B35]"
                            >
                              <option value="CASH">Cash</option>
                              <option value="GCASH">GCash</option>
                              <option value="OTHER">Other</option>
                            </select>

                            <button
                              onClick={recordPayment}
                              disabled={actionLoading}
                              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#244B35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#193926] disabled:opacity-50"
                            >
                              <CreditCard size={16} />
                              Record Payment
                            </button>
                          </div>
                        </div>
                      )}

                    {actionLoading && (
                      <p className="mt-3 text-xs text-gray-500">
                        Processing action...
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-[#244B35]/10 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{title}</p>
        <div className="rounded-xl bg-[#244B35]/10 p-2.5 text-[#244B35]">
          <Icon size={19} />
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold text-[#244B35]">
        {value}
      </p>
    </div>
  );
}

function InfoCard({ label, value }) {
  return (
    <div className="rounded-xl bg-[#FAF9F4] p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-[#244B35]">
        {value}
      </p>
    </div>
  );
}