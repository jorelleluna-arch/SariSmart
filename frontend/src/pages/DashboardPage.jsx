
import { useEffect, useState } from "react";

import {
  Wallet,
  ShoppingBag,
  Clock,
  Package,
  AlertTriangle,
  TrendingUp,
  RefreshCw,
  ArrowUpRight,
  Boxes,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import DashboardSidebar from "../components/DashboardSidebar";
import api from "../services/api";


// Format Philippine peso
function formatMoney(amount) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(amount || 0));
}


// Format transaction date
function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}


// Order status styling
function getStatusStyle(status) {
  const styles = {
    PENDING: "bg-amber-100 text-amber-700",
    CONFIRMED: "bg-blue-100 text-blue-700",
    PREPARING: "bg-indigo-100 text-indigo-700",
    READY: "bg-green-100 text-green-700",
    COMPLETED: "bg-emerald-100 text-emerald-700",
    CANCELLED: "bg-red-100 text-red-700",
  };

  return styles[status] || "bg-gray-100 text-gray-600";
}


// Reusable summary card
function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
}) {
  return (
    <div className="rounded-2xl border border-[#E7E4D9] bg-white p-5 shadow-sm">

      <div className="flex items-center justify-between">

        <div>
          <p className="text-sm font-medium text-gray-500">
            {title}
          </p>

          <h3 className="mt-3 text-2xl font-extrabold text-[#24372D]">
            {value}
          </h3>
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


export default function DashboardPage() {
  const { user } = useAuth();

  const [dashboard, setDashboard] = useState({
    daily: null,
    inventory: null,
    orders: [],
    lowStock: [],
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Load actual dashboard data from the backend
  async function loadDashboard() {
    setError("");
    setRefreshing(true);

    try {
      const [
        dailyResponse,
        inventoryResponse,
        ordersResponse,
        lowStockResponse,
      ] = await Promise.all([
        api.get("/reports/daily-sales"),
        api.get("/inventory/summary"),
        api.get("/orders"),
        api.get("/inventory/low-stock"),
      ]);

      setDashboard({
        daily: dailyResponse.data,
        inventory: inventoryResponse.data,
        orders: ordersResponse.data,
        lowStock: lowStockResponse.data,
      });

    } catch (err) {
      console.error("Dashboard loading error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load dashboard information. Please check your connection."
      );

    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const daily = dashboard.daily || {};
  const inventory = dashboard.inventory || {};

  const recentOrders = dashboard.orders.slice(0, 5);

  const today = new Date().toLocaleDateString("en-PH", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="min-h-screen bg-[#FAF9F4] md:flex">

      {/* Sidebar */}
      <DashboardSidebar />

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-5 py-7 md:px-9 md:py-9">

        {/* Page Heading */}
        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#D48A43]">
              Store Overview
            </p>

            <h1 className="mt-2 text-2xl font-extrabold text-[#24372D] md:text-3xl">
              Good day, {user?.full_name}!
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Here's what's happening in your store today.
            </p>

            <p className="mt-2 text-xs text-gray-400">
              {today}
            </p>
          </div>

          <button
            onClick={loadDashboard}
            disabled={refreshing}
            className="flex items-center gap-2 rounded-xl border border-[#E7E4D9] bg-white px-4 py-3 text-sm font-semibold text-[#244B35] transition hover:bg-[#E8EFE8] disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />

            Refresh
          </button>

        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-7 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}

            <button
              onClick={loadDashboard}
              className="ml-2 font-bold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Summary Cards */}
        <section className="mt-9">

          <div className="mb-5">
            <h2 className="text-lg font-bold text-[#24372D]">
              Daily Summary
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Your store's latest recorded activity.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

            <SummaryCard
              title="Today's Revenue"
              value={loading ? "..." : formatMoney(daily.total_revenue)}
              description="Paid, non-cancelled orders recorded today"
              icon={Wallet}
            />

            <SummaryCard
              title="Total Orders Today"
              value={loading ? "..." : daily.total_orders ?? 0}
              description="All recorded orders today"
              icon={ShoppingBag}
            />

            <SummaryCard
              title="Pending Orders"
              value={loading ? "..." : daily.pending_orders ?? 0}
              description="Orders waiting for confirmation"
              icon={Clock}
            />

            <SummaryCard
              title="Total Variants"
              value={loading ? "..." : inventory.total_variants ?? 0}
              description="Active product variants"
              icon={Package}
            />

            <SummaryCard
              title="Low Stock Items"
              value={loading ? "..." : inventory.low_stock ?? 0}
              description="Variants approaching depletion"
              icon={AlertTriangle}
            />

            <SummaryCard
              title="Out of Stock"
              value={loading ? "..." : inventory.out_of_stock ?? 0}
              description="Variants with zero available stock"
              icon={Boxes}
            />

          </div>

        </section>

        {/* Recent Orders and Low Stock */}
        <section className="mt-10 grid gap-6 xl:grid-cols-[1.5fr_1fr]">

          {/* Recent Orders */}
          <div className="overflow-hidden rounded-2xl border border-[#E7E4D9] bg-white shadow-sm">

            <div className="flex items-center justify-between border-b border-[#E7E4D9] p-5">

              <div>
                <h2 className="font-bold text-[#24372D]">
                  Recent Transactions
                </h2>

                <p className="mt-1 text-xs text-gray-400">
                  Latest recorded store orders
                </p>
              </div>

              <TrendingUp size={21} className="text-[#244B35]" />

            </div>

            {loading ? (
              <p className="p-6 text-sm text-gray-500">
                Loading transactions...
              </p>
            ) : recentOrders.length === 0 ? (
              <div className="p-8 text-center">

                <ShoppingBag
                  size={34}
                  className="mx-auto text-gray-300"
                />

                <p className="mt-3 font-semibold text-gray-600">
                  No transactions yet.
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  Recorded orders will appear here.
                </p>

              </div>
            ) : (

              <div className="overflow-x-auto">

                <table className="w-full text-left text-sm">

                  <thead className="bg-[#FAF9F4] text-xs text-gray-500">
                    <tr>
                      <th className="px-5 py-4">Order</th>
                      <th className="px-5 py-4">Customer</th>
                      <th className="px-5 py-4">Total</th>
                      <th className="px-5 py-4">Status</th>
                    </tr>
                  </thead>

                  <tbody>

                    {recentOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="border-t border-[#E7E4D9]"
                      >

                        <td className="px-5 py-4">

                          <p className="font-semibold text-[#24372D]">
                            {order.order_number}
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            {formatDate(order.created_at)}
                          </p>

                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {order.customer_name || "Customer"}
                        </td>

                        <td className="px-5 py-4 font-semibold text-[#24372D]">
                          {formatMoney(order.total_amount)}
                        </td>

                        <td className="px-5 py-4">
                          <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(order.order_status)}`}>
                            {order.order_status}
                          </span>
                        </td>

                      </tr>
                    ))}

                  </tbody>

                </table>

              </div>
            )}

          </div>


          {/* Low Stock Monitoring */}
          <div className="rounded-2xl border border-[#E7E4D9] bg-white shadow-sm">

            <div className="flex items-center gap-3 border-b border-[#E7E4D9] p-5">

              <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
                <AlertTriangle size={21} />
              </div>

              <div>
                <h2 className="font-bold text-[#24372D]">
                  Low Stock Alerts
                </h2>

                <p className="mt-1 text-xs text-gray-400">
                  Items that need restocking
                </p>
              </div>

            </div>

            <div className="p-5">

              {loading ? (
                <p className="text-sm text-gray-500">
                  Loading inventory...
                </p>
              ) : dashboard.lowStock.length === 0 ? (
                <div className="py-6 text-center">

                  <Package
                    size={34}
                    className="mx-auto text-gray-300"
                  />

                  <p className="mt-3 text-sm font-semibold text-gray-600">
                    No low-stock items.
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    Your active products are above their stock thresholds.
                  </p>

                </div>
              ) : (

                <div className="space-y-4">

                  {dashboard.lowStock.slice(0, 5).map((item) => (

                    <div
                      key={item.variant_id}
                      className="flex items-center justify-between gap-3 border-b border-[#F0EEE8] pb-4 last:border-0 last:pb-0"
                    >

                      <div className="min-w-0">

                        <p className="truncate text-sm font-semibold text-[#24372D]">
                          {item.product_name}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          {item.variant_name}
                        </p>

                      </div>

                      <div className="shrink-0 text-right">

                        <p className="text-sm font-bold text-amber-600">
                          {item.stock_quantity} left
                        </p>

                        <p className="text-xs text-gray-400">
                          Threshold: {item.low_stock_threshold}
                        </p>

                      </div>

                    </div>

                  ))}

                </div>
              )}

            </div>

          </div>

        </section>

        {/* Footer */}
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E4D9] pt-6 text-xs text-gray-400">

          <p>
            © {new Date().getFullYear()} SariSmart
          </p>

          <p className="flex items-center gap-2">
            <ArrowUpRight size={14} />
            Store Management Dashboard
          </p>

        </footer>

      </main>

    </div>
  );
}
