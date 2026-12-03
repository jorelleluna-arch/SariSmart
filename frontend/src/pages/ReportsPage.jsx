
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
  Download,
  Printer,
  FileSpreadsheet,
  Award,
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


// Format currency.
function money(value) {
  return `₱${Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}


// Format date.
function formatDate(value) {
  if (!value) return "—";

  // Parse YYYY-MM-DD as a local date to avoid timezone shifts.
  const dateString = String(value).slice(0, 10);
  const parts = dateString.split("-");

  const date =
    parts.length === 3 &&
    parts.every((part) => /^\d+$/.test(part))
      ? new Date(
          Number(parts[0]),
          Number(parts[1]) - 1,
          Number(parts[2])
        )
      : new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}


// Format date and time.
function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}


// Safely retrieve arrays from API responses.
function getArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}


// Escape CSV values and protect against spreadsheet formulas.
function escapeCsv(value) {
  let text = String(value ?? "");

  if (/^[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}


// Reusable summary card.
function SummaryCard({
  title,
  value,
  icon: Icon,
  description,
  accent = "green",
}) {
  const iconStyle =
    accent === "orange"
      ? "bg-[#FFF1E2] text-[#B76D32]"
      : accent === "red"
        ? "bg-red-50 text-red-600"
        : "bg-[#E8EFE8] text-[#244B35]";

  return (
    <div className="report-card rounded-2xl border border-[#244B35]/10 bg-white p-5 shadow-sm">

      <div className="flex items-center justify-between gap-2">

        <p className="text-sm font-medium text-gray-500">
          {title}
        </p>

        <div className={`rounded-xl p-2.5 ${iconStyle}`}>
          <Icon size={19} />
        </div>

      </div>

      <p className="mt-3 break-words text-2xl font-extrabold text-[#244B35]">
        {value}
      </p>

      <p className="mt-1 text-xs leading-5 text-gray-400">
        {description}
      </p>

    </div>
  );
}


// Reusable section header.
function SectionHeader({
  title,
  description,
  icon: Icon,
  children,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-5">

      <div className="flex items-center gap-3">

        <div className="rounded-xl bg-[#244B35]/10 p-2.5 text-[#244B35]">
          <Icon size={21} />
        </div>

        <div>
          <h2 className="font-bold text-[#244B35]">
            {title}
          </h2>

          <p className="mt-1 text-xs text-gray-500">
            {description}
          </p>
        </div>

      </div>

      {children}

    </div>
  );
}


// Loading state.
function LoadingMessage() {
  return (
    <div className="flex items-center justify-center gap-3 p-10 text-sm text-gray-500">
      <RefreshCw size={18} className="animate-spin" />
      Loading report...
    </div>
  );
}


// Empty state.
function EmptyMessage({ icon: Icon, title, description }) {
  return (
    <div className="p-10 text-center">

      <Icon
        size={38}
        className="mx-auto mb-3 text-gray-300"
      />

      <p className="font-semibold text-gray-600">
        {title}
      </p>

      <p className="mx-auto mt-1 max-w-md text-sm text-gray-400">
        {description}
      </p>

    </div>
  );
}


export default function ReportsPage() {
  const today = getLocalDate();

  const [dailyDate, setDailyDate] = useState(today);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  const [dailySales, setDailySales] = useState(null);
  const [topProducts, setTopProducts] = useState([]);
  const [currentOutOfStock, setCurrentOutOfStock] = useState([]);
  const [outOfStockLogs, setOutOfStockLogs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);


  // Load reports from the existing backend endpoints.
  const loadReports = useCallback(async () => {
    if (!dailyDate || !startDate || !endDate) {
      setError("Please select all report dates.");
      return;
    }

    if (startDate > endDate) {
      setError("Start date cannot be later than end date.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const [
        dailyResponse,
        topResponse,
        currentStockResponse,
        stockResponse,
      ] = await Promise.all([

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

        // Current stock status, same endpoint as Inventory Management.
        api.get("/inventory/out-of-stock"),

        // Historical out-of-stock events.
        api.get("/reports/out-of-stock-logs", {
          params: {
            date: dailyDate,
          },
        }),

      ]);

      setDailySales(dailyResponse.data || {});

      setTopProducts(
        getArray(topResponse.data)
      );

      setCurrentOutOfStock(
        getArray(currentStockResponse.data)
      );

      setOutOfStockLogs(
        getArray(stockResponse.data)
      );

      setLastUpdated(new Date());

    } catch (err) {
      console.error("Sales report loading error:", err);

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


  // Determine the highest quantity for graph scaling.
  const maximumQuantity = Math.max(
    ...topProducts.map((product) =>
      Number(product.quantity_sold || 0)
    ),
    1
  );


  // Determine the best-selling product.
  const bestProduct =
    topProducts.length > 0
      ? topProducts[0]
      : null;


  // Download report as CSV.
  function downloadSalesReport() {
    const rows = [

      ["SARISMART SALES REPORT"],

      ["Generated At", new Date().toLocaleString("en-PH")],

      ["Daily Report Date", dailyDate],

      ["Top-Selling Date Range", `${startDate} to ${endDate}`],

      [],

      ["DAILY SALES SUMMARY"],

      ["Metric", "Value"],

      ["Total Orders", dailySales?.total_orders ?? 0],

      ["Pending Orders", dailySales?.pending_orders ?? 0],

      ["Paid Orders", dailySales?.paid_orders ?? 0],

      [
        "Total Revenue",
        Number(dailySales?.total_revenue || 0).toFixed(2),
      ],

      ["Items Sold", dailySales?.items_sold ?? 0],

      [],

      ["TOP-SELLING PRODUCTS - TOP 10"],

      [
        "Rank",
        "Product",
        "Variant",
        "Unit",
        "Quantity Sold",
        "Revenue",
      ],

      ...topProducts.map((product, index) => [
        index + 1,
        product.product_name,
        product.variant_name,
        product.unit_label,
        product.quantity_sold,
        Number(product.total_revenue || 0).toFixed(2),
      ]),

      [],

      ["CURRENTLY OUT-OF-STOCK PRODUCTS"],

      [
        "Product",
        "Variant",
        "Unit",
        "Current Stock",
      ],

      ...currentOutOfStock.map((item) => [
        item.product_name,
        item.variant_name,
        item.unit_label,
        item.stock_quantity,
      ]),

      [],

      [`OUT-OF-STOCK HISTORY - ${dailyDate}`],

      [
        "Product",
        "Variant",
        "Stock Before",
        "Quantity Sold",
        "Stock After",
        "Order Number",
        "Recorded At",
      ],

      ...outOfStockLogs.map((log) => [
        log.product_name,
        log.variant_name,
        log.stock_before,
        Math.abs(Number(log.quantity_change || 0)),
        log.stock_after,
        log.order_number || "",
        formatDateTime(log.created_at),
      ]),

    ];


    const csv =
      "\uFEFF" +
      rows
        .map((row) =>
          row.map(escapeCsv).join(",")
        )
        .join("\r\n");


    const blob = new Blob(
      [csv],
      {
        type: "text/csv;charset=utf-8;",
      }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
      `SariSmart_Sales_Report_${dailyDate}.csv`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }


  // Print report or save it as PDF.
  function printSalesReport() {
    window.print();
  }


  return (
    <div className="min-h-screen bg-[#FAF9F4] md:flex">


      {/* PRINT STYLES */}
      <style>{`
        @media print {
          @page {
            size: landscape;
            margin: 12mm;
          }

          body {
            background: white !important;
          }

          .no-print {
            display: none !important;
          }

          .report-main {
            padding: 0 !important;
            width: 100% !important;
          }

          .report-card {
            box-shadow: none !important;
            break-inside: avoid;
          }

          .report-main .overflow-x-auto {
            overflow: visible !important;
          }

          .report-main table {
            width: 100% !important;
            min-width: 0 !important;
            font-size: 9pt !important;
          }

          .report-main th,
          .report-main td {
            padding: 7px !important;
          }

          .report-main button {
            display: none !important;
          }
        }
      `}</style>


      {/* SIDEBAR */}
      <div className="no-print">
        <DashboardSidebar />
      </div>


      <main className="report-main min-w-0 flex-1 p-5 md:p-8">

        <div className="mx-auto max-w-7xl">


          {/* PAGE HEADER */}
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

            <div>

              <p className="mb-1 text-sm font-semibold text-[#D48A43]">
                Business Insights
              </p>

              <h1 className="text-2xl font-extrabold text-[#244B35] md:text-3xl">
                Sales Reports
              </h1>

              <p className="mt-1 text-sm text-gray-500">
                Monitor sales performance, popular products, and inventory activity.
              </p>

            </div>


            {/* REPORT ACTIONS */}
            <div className="no-print flex flex-wrap gap-2">

              <button
                onClick={downloadSalesReport}
                disabled={loading || !dailySales}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#244B35] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193A28] disabled:opacity-50"
              >
                <Download size={16} />
                Download CSV
              </button>


              <button
                onClick={printSalesReport}
                disabled={loading || !dailySales}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D48A43]/40 bg-white px-4 py-2.5 text-sm font-semibold text-[#9B602D] transition hover:bg-[#FFF4E8] disabled:opacity-50"
              >
                <Printer size={16} />
                Save as PDF
              </button>


              <button
                onClick={loadReports}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#244B35]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#244B35] transition hover:bg-[#244B35]/5 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>

            </div>

          </div>


          {/* ERROR MESSAGE */}
          {error && (
            <div className="no-print mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">

              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0"
              />

              <p>{error}</p>

            </div>
          )}


          {/* DAILY DATE FILTER */}
          <section className="report-card mb-6 rounded-2xl border border-[#244B35]/10 bg-white p-5 shadow-sm">

            <div className="mb-4 flex items-center gap-2">

              <CalendarDays
                size={20}
                className="text-[#D48A43]"
              />

              <div>

                <h2 className="font-bold text-[#244B35]">
                  Daily Sales and Inventory Activity
                </h2>

                <p className="mt-0.5 text-xs text-gray-500">
                  Select a date for daily sales and out-of-stock activity.
                </p>

              </div>

            </div>


            <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-end">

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
                onClick={loadReports}
                disabled={loading || !dailyDate}
                className="rounded-xl bg-[#244B35] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193926] disabled:opacity-50"
              >
                Generate Daily Report
              </button>

            </div>


            <p className="hidden text-sm font-semibold text-[#244B35] print:block">
              Report Date: {formatDate(dailyDate)}
            </p>

          </section>


          {/* DAILY SALES SUMMARY */}
          <section className="report-section mb-8">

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
                  value={Number(
                    dailySales?.total_orders || 0
                  ).toLocaleString("en-PH")}
                  icon={ShoppingBag}
                  description="Orders created on selected date"
                />


                <SummaryCard
                  title="Pending Orders"
                  value={Number(
                    dailySales?.pending_orders || 0
                  ).toLocaleString("en-PH")}
                  icon={ClipboardList}
                  description="Orders awaiting confirmation"
                  accent="orange"
                />


                <SummaryCard
                  title="Paid Orders"
                  value={Number(
                    dailySales?.paid_orders || 0
                  ).toLocaleString("en-PH")}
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
                  value={Number(
                    dailySales?.items_sold || 0
                  ).toLocaleString("en-PH")}
                  icon={Package}
                  description="Units from paid orders"
                  accent="orange"
                />

              </div>

            )}

          </section>


          {/* REPORT EXPLANATION */}
          <section className="report-card mb-8 rounded-2xl border border-[#244B35]/10 bg-[#E8EFE8]/60 p-5">

            <h3 className="font-bold text-[#244B35]">
              Understanding Your Sales Report
            </h3>

            <div className="mt-3 grid gap-4 text-xs leading-6 text-gray-600 sm:grid-cols-3">

              <div>
                <p className="font-bold text-[#244B35]">
                  Total Orders
                </p>

                Counts orders created on the selected report date.
              </div>


              <div>
                <p className="font-bold text-[#244B35]">
                  Paid Orders and Revenue
                </p>

                Counts payments received on the selected date. Unpaid orders are not included in revenue.
              </div>


              <div>
                <p className="font-bold text-[#244B35]">
                  Items Sold
                </p>

                Counts the total units from paid, non-cancelled orders.
              </div>

            </div>

          </section>


          {/* TOP-SELLING PRODUCTS AND GRAPH */}
          <section className="report-card mb-8 overflow-hidden rounded-2xl border border-[#244B35]/10 bg-white shadow-sm">

            <SectionHeader
              icon={TrendingUp}
              title="Top-Selling Products"
              description="Best-performing product variants based on paid orders."
            />


            {/* DATE RANGE FILTER */}
            <div className="no-print border-b border-gray-100 bg-[#FAF9F4] p-5">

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
                  onClick={loadReports}
                  disabled={loading || !startDate || !endDate}
                  className="rounded-xl bg-[#244B35] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193926] disabled:opacity-50"
                >
                  Apply Date Range
                </button>

              </div>

            </div>


            <div className="border-b border-gray-100 p-5">

              <p className="text-xs text-gray-500">
                Showing paid product sales from{" "}
                <strong>{formatDate(startDate)}</strong> to{" "}
                <strong>{formatDate(endDate)}</strong>.
              </p>

              <p className="mt-1 text-xs text-gray-400">
                The graph compares the number of units sold, not revenue.
              </p>

            </div>


            {/* BEST SELLER HIGHLIGHT */}
            {bestProduct && (

              <div className="border-b border-gray-100 bg-[#FFF9F1] p-5">

                <div className="flex items-center gap-3">

                  <div className="rounded-xl bg-[#D48A43]/15 p-3 text-[#B76D32]">
                    <Award size={23} />
                  </div>

                  <div className="min-w-0">

                    <p className="text-xs font-bold uppercase tracking-wider text-[#B76D32]">
                      Best-Selling Product
                    </p>

                    <p className="mt-1 truncate font-bold text-[#244B35]">
                      {bestProduct.product_name}
                    </p>

                    <p className="text-xs text-gray-500">
                      {bestProduct.variant_name} ·{" "}
                      {Number(
                        bestProduct.quantity_sold || 0
                      ).toLocaleString("en-PH")}{" "}
                      units sold
                    </p>

                  </div>

                </div>

              </div>

            )}


            {/* BAR GRAPH */}
            <div className="border-b border-gray-100 p-5">

              <div className="mb-5 flex items-center justify-between gap-2">

                <div>
                  <h3 className="font-bold text-[#244B35]">
                    Product Sales Graph
                  </h3>

                  <p className="mt-1 text-xs text-gray-400">
                    Quantity sold per product variant
                  </p>
                </div>

                <div className="rounded-lg bg-[#E8EFE8] p-2 text-[#244B35]">
                  <BarChart3 size={19} />
                </div>

              </div>


              {loading && topProducts.length === 0 ? (

                <LoadingMessage />

              ) : topProducts.length === 0 ? (

                <EmptyMessage
                  icon={BarChart3}
                  title="No graph data available"
                  description="Paid product sales will appear here when transactions are recorded."
                />

              ) : (

                <div className="space-y-5">

                  {topProducts.map((product, index) => {

                    const quantity = Number(
                      product.quantity_sold || 0
                    );

                    const percentage =
                      (quantity / maximumQuantity) * 100;

                    return (

                      <div
                        key={`${product.variant_id}-${index}`}
                        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2"
                      >

                        <div className="min-w-0">

                          <p className="truncate text-sm font-semibold text-[#244B35]">
                            {index + 1}. {product.product_name}
                          </p>

                          <p className="mt-0.5 truncate text-xs text-gray-400">
                            {product.variant_name} · {product.unit_label}
                          </p>

                        </div>


                        <p className="text-sm font-bold text-[#244B35]">
                          {quantity.toLocaleString("en-PH")} sold
                        </p>


                        <div className="col-span-2 h-3 overflow-hidden rounded-full bg-[#F0F1EC]">

                          <div
                            className="h-full rounded-full bg-[#6D9877] transition-all duration-500"
                            style={{
                              width: `${percentage}%`,
                            }}
                          />

                        </div>

                      </div>

                    );

                  })}

                </div>

              )}

            </div>


            {/* TOP SELLING TABLE */}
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


                        <td className="px-5 py-4 font-semibold text-gray-700">
                          {quantityLabel(product.quantity_sold)}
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


          {/* CURRENT OUT OF STOCK */}
          <section className="report-card mb-8 overflow-hidden rounded-2xl border border-[#244B35]/10 bg-white shadow-sm">

            <SectionHeader
              icon={PackageX}
              title="Currently Out of Stock"
              description="Active product variants with zero current stock."
            >

              <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
                {currentOutOfStock.length} variant(s)
              </span>

            </SectionHeader>


            {loading && currentOutOfStock.length === 0 ? (

              <LoadingMessage />

            ) : currentOutOfStock.length === 0 ? (

              <EmptyMessage
                icon={Package}
                title="No products out of stock"
                description="All active product variants currently have available stock."
              />

            ) : (

              <div className="overflow-x-auto">

                <table className="w-full min-w-[600px] text-left text-sm">

                  <thead className="bg-[#FAF9F4] text-xs uppercase tracking-wide text-gray-500">

                    <tr>
                      <th className="px-5 py-4">Product</th>
                      <th className="px-5 py-4">Variant</th>
                      <th className="px-5 py-4">Unit</th>
                      <th className="px-5 py-4">Current Stock</th>
                      <th className="px-5 py-4">Status</th>
                    </tr>

                  </thead>


                  <tbody className="divide-y divide-gray-100">

                    {currentOutOfStock.map((item) => (

                      <tr
                        key={item.variant_id}
                        className="hover:bg-[#FAF9F4]/70"
                      >

                        <td className="px-5 py-4 font-semibold text-[#244B35]">
                          {item.product_name}
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {item.variant_name}
                        </td>

                        <td className="px-5 py-4 text-gray-500">
                          {item.unit_label}
                        </td>

                        <td className="px-5 py-4 font-bold text-red-600">
                          {item.stock_quantity}
                        </td>

                        <td className="px-5 py-4">

                          <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">
                            Out of Stock
                          </span>

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}

          </section>


          {/* HISTORICAL OUT OF STOCK LOGS */}
          <section className="report-card mb-8 overflow-hidden rounded-2xl border border-[#244B35]/10 bg-white shadow-sm">

            <SectionHeader
              icon={ClipboardList}
              title="Out-of-Stock History"
              description="Past sales movements that reduced stock to zero. Restocking does not erase historical records."
            />


            <div className="no-print border-b border-gray-100 bg-[#FAF9F4] p-5">

              <div className="max-w-xs">

                <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                  Historical Event Date
                </label>

                <input
                  type="date"
                  value={dailyDate}
                  max={today}
                  onChange={(event) =>
                    setDailyDate(event.target.value)
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#244B35]"
                />

              </div>

            </div>


            {loading && outOfStockLogs.length === 0 ? (

              <LoadingMessage />

            ) : outOfStockLogs.length === 0 ? (

              <EmptyMessage
                icon={ClipboardList}
                title="No out-of-stock events for this date"
                description={`No sale movement reduced stock to zero on ${formatDate(dailyDate)}.`}
              />

            ) : (

              <div className="overflow-x-auto">

                <table className="w-full min-w-[750px] text-left text-sm">

                  <thead className="bg-[#FAF9F4] text-xs uppercase tracking-wide text-gray-500">

                    <tr>
                      <th className="px-5 py-4">Product</th>
                      <th className="px-5 py-4">Variant</th>
                      <th className="px-5 py-4">Stock Before</th>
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
                          {Math.abs(
                            Number(log.quantity_change || 0)
                          )}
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
                {outOfStockLogs.length} historical event(s) recorded.
              </div>

            )}

          </section>


          {/* LAST UPDATED */}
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


// Helper for displaying product quantity.
function quantityLabel(value) {
  return Number(value || 0).toLocaleString("en-PH");
}
