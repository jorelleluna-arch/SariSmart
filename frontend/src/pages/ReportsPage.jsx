import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  TrendingUp,
  ShoppingBag,
  PhilippinePeso,
  Package,
  PackageX,
  RefreshCw,
  AlertCircle,
  ClipboardList,
  Boxes,
} from "lucide-react";

import api from "../services/api";
import DashboardSidebar from "../components/DashboardSidebar";

// Get today's date using the computer's local timezone.
function getLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function money(value) {
  return `₱${Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export default function ReportsPage() {
  const today = getLocalDate();

  const [dailyDate, setDailyDate] = useState(today);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  const [dailySales, setDailySales] = useState(null);
  const [topProducts, setTopProducts] = useState([]);
  const [outOfStockLogs, setOutOfStockLogs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadReports = useCallback(async (showLoading = true) => {
    if (startDate > endDate) {
      setError("Start date cannot be later than end date.");
      return;
    }

    try {
      if (showLoading) {
        setLoading(true);
      }

      setError("");

      const [dailyResponse, topResponse, stockResponse] =
        await Promise.all([
          api.get("/reports/daily-sales", {
            params: {
              date: dailyDate,
            },
          }),

          api.get("/reports/top-selling", {
            params: {
              start_date: startDate,
              end_date: endDate,
            },
          }),

          api.get("/reports/out-of-stock-logs", {
            params: {
              date: dailyDate,
            },
          }),
        ]);

      setDailySales(dailyResponse.data || {});

      setTopProducts(getArray(topResponse.data));

      setOutOfStockLogs(getArray(stockResponse.data));

      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to retrieve sales reports. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [dailyDate, startDate, endDate]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const maximumQuantity = Math.max(
    ...topProducts.map((product) => Number(product.quantity_sold || 0)),
    1
  );

  return (
    <div className="min-h-screen bg-[#FAF9F4] md:flex">
      <DashboardSidebar />

      <main className="min-w-0 flex-1 p-5 md:p-8">
        <div className="mx-auto max-w-7xl">

          {/* Page Header */}
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="mb-1 text-sm font-semibold text-[#D48A43]">
                Business Insights
              </p>

              <h1 className="text-2xl font-bold text-[#244B35] md:text-3xl">
                Sales Reports
              </h1>

              <p className="mt-1 text-sm text-gray-500">
                Monitor sales performance, popular products, and inventory
                activity.
              </p>
            </div>

            <button
              onClick={() => loadReports()}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#244B35]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#244B35] transition hover:bg-[#244B35]/5 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh Reports
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {/* Daily Report Filter */}
          <section className="mb-6 rounded-2xl border border-[#244B35]/10 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <CalendarDays size={20} className="text-[#D48A43]" />
              <div>
                <h2 className="font-bold text-[#244B35]">
                  Daily Sales and Inventory Activity
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  Select a date for daily sales and out-of-stock activity.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="mb-1.5 block text-sm font-semibold text-gray-600">
                  Report Date
                </label>

                <input
                  type="date"
                  value={dailyDate}
                  max={today}
                  onChange={(event) =>
                    setDailyDate(event.target.value)
                  }
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#244B35]"
                />
              </div>

              <button
                onClick={() => loadReports()}
                disabled={loading || !dailyDate}
                className="rounded-xl bg-[#244B35] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193926] disabled:opacity-50"
              >
                Generate Daily Report
              </button>
            </div>
          </section>

          {/* Daily Sales Summary */}
          <section className="mb-8">
            <div className="mb-4">
              <h2 className="text-lg font-bold text-[#244B35]">
                Daily Sales Summary
              </h2>

              <p className="text-xs text-gray-500">
                Sales and payment activity for {formatDate(dailyDate)}.
              </p>
            </div>

            {loading && !dailySales ? (
              <LoadingMessage />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <SummaryCard
                  title="Total Orders"
                  value={dailySales?.total_orders ?? 0}
                  icon={ShoppingBag}
                  description="Orders created on selected date"
                />

                <SummaryCard
                  title="Pending Orders"
                  value={dailySales?.pending_orders ?? 0}
                  icon={ClipboardList}
                  description="Orders awaiting confirmation"
                />

                <SummaryCard
                  title="Paid Orders"
                  value={dailySales?.paid_orders ?? 0}
                  icon={Boxes}
                  description="Payments received on selected date"
                />

                <SummaryCard
                  title="Total Revenue"
                  value={money(dailySales?.total_revenue)}
                  icon={PhilippinePeso}
                  description="Revenue from paid orders"
                />

                <SummaryCard
                  title="Items Sold"
                  value={dailySales?.items_sold ?? 0}
                  icon={Package}
                  description="Units from paid orders"
                />
              </div>
            )}
          </section>

          {/* Top Selling Products */}
          <section className="mb-8 overflow-hidden rounded-2xl border border-[#244B35]/10 bg-white shadow-sm">
            <div className="border-b border-gray-100 p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#244B35]/10 p-2.5 text-[#244B35]">
                  <TrendingUp size={21} />
                </div>

                <div>
                  <h2 className="font-bold text-[#244B35]">
                    Top-Selling Products
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    Best-performing product variants based on paid orders.
                  </p>
                </div>
              </div>
            </div>

            <div className="border-b border-gray-100 bg-[#FAF9F4] p-5">
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                    Start Date
                  </label>

                  <input
                    type="date"
                    value={startDate}
                    max={today}
                    onChange={(event) =>
                      setStartDate(event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#244B35]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                    End Date
                  </label>

                  <input
                    type="date"
                    value={endDate}
                    max={today}
                    min={startDate}
                    onChange={(event) =>
                      setEndDate(event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#244B35]"
                  />
                </div>

                <button
                  onClick={() => loadReports()}
                  disabled={loading || !startDate || !endDate}
                  className="rounded-xl bg-[#244B35] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193926] disabled:opacity-50"
                >
                  Apply Date Range
                </button>
              </div>
            </div>

            {loading && topProducts.length === 0 ? (
              <LoadingMessage />
            ) : topProducts.length === 0 ? (
              <EmptyMessage
                icon={Package}
                title="No sales data found"
                description="Paid product sales within the selected date range will appear here."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-[#FAF9F4] text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-5 py-4">Rank</th>
                      <th className="px-5 py-4">Product</th>
                      <th className="px-5 py-4">Variant</th>
                      <th className="px-5 py-4">Quantity Sold</th>
                      <th className="px-5 py-4">Revenue</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {topProducts.map((product, index) => (
                      <tr
                        key={`${product.variant_id}-${index}`}
                        className="hover:bg-[#FAF9F4]/70"
                      >
                        <td className="px-5 py-4">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#244B35]/10 text-xs font-bold text-[#244B35]">
                            {index + 1}
                          </span>
                        </td>

                        <td className="px-5 py-4 font-semibold text-[#244B35]">
                          {product.product_name}
                        </td>

                        <td className="px-5 py-4 text-gray-500">
                          {product.variant_name}
                          <p className="mt-0.5 text-xs text-gray-400">
                            {product.unit_label}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <div className="min-w-32">
                            <p className="font-semibold text-gray-700">
                              {Number(
                                product.quantity_sold || 0
                              ).toLocaleString("en-PH")}
                            </p>

                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-100">
                              <div
                                className="h-full rounded-full bg-[#244B35]"
                                style={{
                                  width: `${
                                    Number(product.quantity_sold || 0) /
                                    maximumQuantity *
                                    100
                                  }%`,
                                }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 font-semibold text-[#244B35]">
                          {money(product.total_revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
              Showing up to 10 top-selling product variants.
            </div>
          </section>

          {/* Out of Stock Logs */}
          <section className="overflow-hidden rounded-2xl border border-[#244B35]/10 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-gray-100 p-5">
              <div className="rounded-xl bg-red-50 p-2.5 text-red-600">
                <PackageX size={21} />
              </div>

              <div>
                <h2 className="font-bold text-[#244B35]">
                  Out-of-Stock Logs
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Sales transactions that reduced product stock to zero.
                </p>
              </div>
            </div>

            {loading && outOfStockLogs.length === 0 ? (
              <LoadingMessage />
            ) : outOfStockLogs.length === 0 ? (
              <EmptyMessage
                icon={PackageX}
                title="No out-of-stock logs"
                description={`No sale movements reduced inventory to zero on ${formatDate(dailyDate)}.`}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left text-sm">
                  <thead className="bg-[#FAF9F4] text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-5 py-4">Product</th>
                      <th className="px-5 py-4">Variant</th>
                      <th className="px-5 py-4">Previous Stock</th>
                      <th className="px-5 py-4">Sold</th>
                      <th className="px-5 py-4">Remaining</th>
                      <th className="px-5 py-4">Order</th>
                      <th className="px-5 py-4">Recorded At</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {outOfStockLogs.map((log) => (
                      <tr
                        key={log.movement_id}
                        className="hover:bg-[#FAF9F4]/70"
                      >
                        <td className="px-5 py-4 font-semibold text-[#244B35]">
                          {log.product_name}
                        </td>

                        <td className="px-5 py-4 text-gray-500">
                          {log.variant_name}
                          <p className="mt-0.5 text-xs text-gray-400">
                            {log.unit_label}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {log.stock_before}
                        </td>

                        <td className="px-5 py-4 font-semibold text-red-600">
                          {Math.abs(Number(log.quantity_change || 0))}
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">
                            {log.stock_after}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {log.order_number || "—"}
                        </td>

                        <td className="px-5 py-4 text-xs text-gray-500">
                          {formatDateTime(log.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && outOfStockLogs.length > 0 && (
              <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
                {outOfStockLogs.length} out-of-stock event(s) recorded.
              </div>
            )}
          </section>

          {lastUpdated && (
            <p className="mt-5 text-right text-xs text-gray-400">
              Last updated: {lastUpdated.toLocaleString("en-PH")}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}


// Reusable summary card
function SummaryCard({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-2xl border border-[#244B35]/10 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-gray-500">
          {title}
        </p>

        <div className="rounded-xl bg-[#244B35]/10 p-2.5 text-[#244B35]">
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-3 break-words text-2xl font-bold text-[#244B35]">
        {value}
      </p>

      <p className="mt-1 text-xs text-gray-400">
        {description}
      </p>
    </div>
  );
}


// Loading state
function LoadingMessage() {
  return (
    <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
      <RefreshCw size={18} className="animate-spin" />
      Loading report...
    </div>
  );
}


// Empty state
function EmptyMessage({ icon: Icon, title, description }) {
  return (
    <div className="p-12 text-center">
      <Icon size={38} className="mx-auto mb-3 text-gray-300" />

      <p className="font-semibold text-gray-600">
        {title}
      </p>

      <p className="mx-auto mt-1 max-w-md text-sm text-gray-400">
        {description}
      </p>
    </div>
  );
}