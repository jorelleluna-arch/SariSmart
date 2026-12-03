import { useCallback, useEffect, useMemo, useState } from "react";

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
  Award,
} from "lucide-react";

import api from "../services/api";
import DashboardSidebar from "../components/DashboardSidebar";


// Get a local YYYY-MM-DD date string with an optional day offset.
function getLocalDate(offsetDays = 0) {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}


// Generate every YYYY-MM-DD date between startStr and endStr (inclusive).
function buildDateRange(startStr, endStr) {
  if (!startStr || !endStr) return [];

  const [sy, sm, sd] = startStr.split("-").map(Number);
  const [ey, em, ed] = endStr.split("-").map(Number);

  const current = new Date(sy, sm - 1, sd);
  const end = new Date(ey, em - 1, ed);
  const dates = [];

  while (current <= end && dates.length < 366) {
    const y = current.getFullYear();
    const m = String(current.getMonth() + 1).padStart(2, "0");
    const d = String(current.getDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${d}`);
    current.setDate(current.getDate() + 1);
  }

  return dates;
}


// Format currency.
function money(value) {
  return `₱${Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}


// Compact currency for chart Y-axis labels.
function compactMoney(value) {
  const num = Number(value || 0);
  if (num >= 1_000_000) return `₱${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `₱${(num / 1_000).toFixed(1)}k`;
  return `₱${num.toFixed(0)}`;
}


// Format date.
function formatDate(value, short = false) {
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

  return date.toLocaleDateString(
    "en-PH",
    short
      ? { month: "short", day: "numeric" }
      : { year: "numeric", month: "short", day: "numeric" }
  );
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


// Sales Over Time SVG Chart.
function SalesTrendChart({ data, metric }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const width = 820;
  const height = 250;
  const padLeft = 64;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 38;

  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const values = data.map((item) =>
    metric === "orders"
      ? Number(item.paid_orders || 0)
      : Number(item.total_revenue || 0)
  );

  const rawMax = Math.max(...values, 0);
  const maxVal = rawMax > 0 ? rawMax * 1.15 : 100;

  const points = data.map((item, idx) => {
    const val =
      metric === "orders"
        ? Number(item.paid_orders || 0)
        : Number(item.total_revenue || 0);

    const x =
      data.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + (idx / (data.length - 1)) * plotWidth;

    const y = padTop + plotHeight - (val / maxVal) * plotHeight;

    return { x, y, val, item };
  });

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} Z`
      : "";

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const labelStep = Math.max(1, Math.ceil(data.length / 7));

  const activePoint =
    hoveredIndex !== null && points[hoveredIndex]
      ? points[hoveredIndex]
      : points[points.length - 1];

  return (
    <div>
      {/* INTERACTIVE POINT DETAIL BAR */}
      {activePoint && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#244B35]/10 bg-[#FAF9F4] px-4 py-2.5 text-xs">
          <span className="font-bold text-[#244B35]">
            {formatDate(activePoint.item.date)}
          </span>

          <div className="flex flex-wrap items-center gap-4 text-gray-600">
            <span>
              Revenue:{" "}
              <strong className="text-[#244B35]">
                {money(activePoint.item.total_revenue)}
              </strong>
            </span>

            <span>
              Paid Orders:{" "}
              <strong className="text-[#244B35]">
                {Number(activePoint.item.paid_orders || 0).toLocaleString("en-PH")}
              </strong>
            </span>

            <span>
              Items Sold:{" "}
              <strong className="text-[#B76D32]">
                {Number(activePoint.item.items_sold || 0).toLocaleString("en-PH")}
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* RESPONSIVE SVG GRAPH */}
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-64 w-full select-none"
          role="img"
          aria-label="Sales performance over time"
        >
          <defs>
            <linearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={metric === "orders" ? "#D48A43" : "#244B35"}
                stopOpacity="0.24"
              />
              <stop
                offset="100%"
                stopColor={metric === "orders" ? "#D48A43" : "#244B35"}
                stopOpacity="0.01"
              />
            </linearGradient>
          </defs>

          {/* HORIZONTAL GRIDLINES & Y-AXIS LABELS */}
          {yTicks.map((ratio) => {
            const tickVal = maxVal * ratio;
            const y = padTop + plotHeight - ratio * plotHeight;

            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E5E7EB"
                  strokeDasharray={ratio === 0 ? undefined : "4 4"}
                  strokeWidth="1"
                />

                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-gray-400 text-[11px]"
                >
                  {metric === "orders"
                    ? Math.round(tickVal).toLocaleString("en-PH")
                    : compactMoney(tickVal)}
                </text>
              </g>
            );
          })}

          {/* AREA FILL */}
          {areaPath && (
            <path
              d={areaPath}
              fill="url(#salesAreaGrad)"
            />
          )}

          {/* SINGLE-DAY BAR FALLBACK */}
          {points.length === 1 && (
            <rect
              x={points[0].x - 28}
              y={points[0].y}
              width="56"
              height={Math.max(padTop + plotHeight - points[0].y, 4)}
              rx="8"
              fill={metric === "orders" ? "#D48A43" : "#244B35"}
              opacity="0.85"
            />
          )}

          {/* TREND LINE */}
          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke={metric === "orders" ? "#D48A43" : "#244B35"}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* DATA POINTS, X-AXIS LABELS & HOVER ZONES */}
          {points.map((pt, idx) => {
            const isHovered = hoveredIndex === idx;
            const showXLabel =
              idx === 0 ||
              idx === points.length - 1 ||
              idx % labelStep === 0;

            const sliceWidth =
              points.length === 1
                ? plotWidth
                : plotWidth / (points.length - 1);

            return (
              <g key={pt.item.date}>
                {/* VERTICAL GUIDE ON HOVER */}
                {isHovered && (
                  <line
                    x1={pt.x}
                    y1={padTop}
                    x2={pt.x}
                    y2={padTop + plotHeight}
                    stroke="#9CA3AF"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                )}

                {/* X-AXIS DATE LABEL */}
                {showXLabel && (
                  <text
                    x={pt.x}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-gray-500 text-[11px]"
                  >
                    {formatDate(pt.item.date, true)}
                  </text>
                )}

                {/* DATA NODE */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6 : data.length <= 15 ? 4 : 2.5}
                  fill="#FFFFFF"
                  stroke={metric === "orders" ? "#D48A43" : "#244B35"}
                  strokeWidth={isHovered ? 3 : 2.5}
                />

                {/* INVISIBLE HOVER TARGET */}
                <rect
                  x={pt.x - sliceWidth / 2}
                  y={padTop}
                  width={sliceWidth}
                  height={plotHeight + padBottom}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}


export default function ReportsPage() {
  const today = getLocalDate();
  const sevenDaysAgo = getLocalDate(-6);

  const [dailyDate, setDailyDate] = useState(today);
  const [startDate, setStartDate] = useState(sevenDaysAgo);
  const [endDate, setEndDate] = useState(today);
  const [chartMetric, setChartMetric] = useState("revenue");

  const [dailySales, setDailySales] = useState(null);
  const [salesTrend, setSalesTrend] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [currentOutOfStock, setCurrentOutOfStock] = useState([]);
  const [outOfStockLogs, setOutOfStockLogs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);


  // Fetch daily sales trend across [startDate, endDate] with graceful fallback.
  const fetchSalesTrend = useCallback(async (start, end) => {
    const allDates = buildDateRange(start, end);
    if (allDates.length === 0) return [];

    let rawRows = [];

    try {
      const trendRes = await api.get("/reports/sales-trend", {
        params: {
          start_date: start,
          end_date: end,
        },
      });
      rawRows = getArray(trendRes.data);
    } catch (err) {
      // Fallback: query existing /reports/daily-sales per day if /sales-trend is not yet added.
      if (err.response?.status === 404) {
        const cappedDates = allDates.slice(-31);
        const dailyResults = await Promise.all(
          cappedDates.map((d) =>
            api
              .get("/reports/daily-sales", { params: { date: d } })
              .then((res) => ({
                date: d,
                total_revenue: Number(res.data?.total_revenue || 0),
                paid_orders: Number(res.data?.paid_orders || 0),
                items_sold: Number(res.data?.items_sold || 0),
              }))
              .catch(() => ({
                date: d,
                total_revenue: 0,
                paid_orders: 0,
                items_sold: 0,
              }))
          )
        );
        rawRows = dailyResults;
      } else {
        throw err;
      }
    }

    // Map by YYYY-MM-DD and zero-fill missing days so the chart timeline is continuous.
    const byDate = new Map();
    rawRows.forEach((row) => {
      const key = String(row.date || row.sale_date || "").slice(0, 10);
      if (key) {
        byDate.set(key, {
          date: key,
          total_revenue: Number(row.total_revenue || 0),
          paid_orders: Number(row.paid_orders || 0),
          items_sold: Number(row.items_sold || 0),
        });
      }
    });

    return allDates.map(
      (d) =>
        byDate.get(d) || {
          date: d,
          total_revenue: 0,
          paid_orders: 0,
          items_sold: 0,
        }
    );
  }, []);


  // Load reports from the backend endpoints.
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
        trendData,
        topResponse,
        currentStockResponse,
        stockResponse,
      ] = await Promise.all([
        api.get("/reports/daily-sales", {
          params: {
            date: dailyDate,
          },
        }),

        fetchSalesTrend(startDate, endDate),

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
      setSalesTrend(trendData);
      setTopProducts(getArray(topResponse.data));
      setCurrentOutOfStock(getArray(currentStockResponse.data));
      setOutOfStockLogs(getArray(stockResponse.data));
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
  }, [dailyDate, startDate, endDate, fetchSalesTrend]);


  useEffect(() => {
    loadReports();
  }, [loadReports]);


  // Compute period sales KPIs for the Sales Performance Graph.
  const salesStats = useMemo(() => {
    const totalRevenue = salesTrend.reduce(
      (sum, row) => sum + Number(row.total_revenue || 0),
      0
    );

    const totalPaidOrders = salesTrend.reduce(
      (sum, row) => sum + Number(row.paid_orders || 0),
      0
    );

    const avgDailyRevenue =
      salesTrend.length > 0 ? totalRevenue / salesTrend.length : 0;

    let peakDay = null;
    salesTrend.forEach((row) => {
      if (
        !peakDay ||
        Number(row.total_revenue || 0) > Number(peakDay.total_revenue || 0)
      ) {
        peakDay = row;
      }
    });

    return {
      totalRevenue,
      totalPaidOrders,
      avgDailyRevenue,
      peakDay,
    };
  }, [salesTrend]);


  // Determine the best-selling product.
  const bestProduct =
    topProducts.length > 0
      ? topProducts[0]
      : null;


  // Apply quick date presets for the sales range.
  function applyDatePreset(daysBack) {
    const end = getLocalDate();
    const start = getLocalDate(-daysBack);
    setStartDate(start);
    setEndDate(end);
  }


  // Download report as CSV.
  function downloadSalesReport() {
    const rows = [
      ["SARISMART SALES REPORT"],
      ["Generated At", new Date().toLocaleString("en-PH")],
      ["Daily Report Date", dailyDate],
      ["Sales Range", `${startDate} to ${endDate}`],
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

      [`SALES PERFORMANCE (${startDate} to ${endDate})`],
      ["Date", "Paid Orders", "Items Sold", "Revenue"],
      ...salesTrend.map((day) => [
        day.date,
        day.paid_orders,
        day.items_sold,
        Number(day.total_revenue || 0).toFixed(2),
      ]),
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

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `SariSmart_Sales_Report_${dailyDate}.csv`;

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

          

          {/* SALES PERFORMANCE GRAPH (DATE RANGE) */}
          <section className="report-card mb-8 overflow-hidden rounded-2xl border border-[#244B35]/10 bg-white shadow-sm">
            <SectionHeader
              icon={BarChart3}
              title="Sales Performance Graph"
              description="Daily sales revenue and paid order trends across the selected date range."
            >
              {/* METRIC TOGGLE */}
              <div className="no-print inline-flex rounded-xl border border-gray-200 bg-[#FAF9F4] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setChartMetric("revenue")}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    chartMetric === "revenue"
                      ? "bg-[#244B35] text-white shadow-sm"
                      : "text-gray-600 hover:text-[#244B35]"
                  }`}
                >
                  Revenue (₱)
                </button>

                <button
                  type="button"
                  onClick={() => setChartMetric("orders")}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    chartMetric === "orders"
                      ? "bg-[#D48A43] text-white shadow-sm"
                      : "text-gray-600 hover:text-[#9B602D]"
                  }`}
                >
                  Paid Orders
                </button>
              </div>
            </SectionHeader>

            {/* DATE RANGE FILTER + PRESETS */}
            <div className="no-print border-b border-gray-100 bg-[#FAF9F4] p-5">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-gray-500">
                  Quick Range:
                </span>

                {[
                  { label: "Today", days: 0 },
                  { label: "Last 7 Days", days: 6 },
                  { label: "Last 14 Days", days: 13 },
                  { label: "Last 30 Days", days: 29 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyDatePreset(preset.days)}
                    className="rounded-lg border border-[#244B35]/15 bg-white px-2.5 py-1 text-xs font-semibold text-[#244B35] transition hover:bg-[#244B35]/5"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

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

            {/* PERIOD SALES KPI STRIP */}
            <div className="grid gap-4 border-b border-gray-100 bg-white p-5 sm:grid-cols-3">
              <div className="rounded-xl border border-[#244B35]/10 bg-[#FAF9F4] p-3.5">
                <p className="text-xs font-medium text-gray-500">
                  Total Period Revenue
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#244B35]">
                  {money(salesStats.totalRevenue)}
                </p>
                <p className="mt-0.5 text-[11px] text-gray-400">
                  {salesStats.totalPaidOrders.toLocaleString("en-PH")} paid order(s)
                </p>
              </div>

              <div className="rounded-xl border border-[#244B35]/10 bg-[#FAF9F4] p-3.5">
                <p className="text-xs font-medium text-gray-500">
                  Daily Average Sales
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#244B35]">
                  {money(salesStats.avgDailyRevenue)}
                </p>
                <p className="mt-0.5 text-[11px] text-gray-400">
                  Across {salesTrend.length} day(s)
                </p>
              </div>

              <div className="rounded-xl border border-[#D48A43]/20 bg-[#FFF9F1] p-3.5">
                <p className="text-xs font-medium text-[#9B602D]">
                  Highest Sales Day
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#244B35]">
                  {salesStats.peakDay && Number(salesStats.peakDay.total_revenue) > 0
                    ? money(salesStats.peakDay.total_revenue)
                    : "₱0.00"}
                </p>
                <p className="mt-0.5 text-[11px] text-gray-500">
                  {salesStats.peakDay && Number(salesStats.peakDay.total_revenue) > 0
                    ? formatDate(salesStats.peakDay.date)
                    : "No paid sales in range"}
                </p>
              </div>
            </div>

            {/* GRAPH BODY */}
            <div className="p-5">
              <p className="mb-4 text-xs text-gray-500">
                Showing daily{" "}
                <strong>
                  {chartMetric === "orders" ? "paid orders" : "sales revenue"}
                </strong>{" "}
                from <strong>{formatDate(startDate)}</strong> to{" "}
                <strong>{formatDate(endDate)}</strong>.
              </p>

              {loading && salesTrend.length === 0 ? (
                <LoadingMessage />
              ) : salesTrend.length === 0 ? (
                <EmptyMessage
                  icon={BarChart3}
                  title="No sales trend data available"
                  description="Paid transactions within the selected date range will appear here."
                />
              ) : (
                <SalesTrendChart
                  data={salesTrend}
                  metric={chartMetric}
                />
              )}
            </div>
          </section>

          {/* TOP-SELLING PRODUCTS TABLE */}
          <section className="report-card mb-8 overflow-hidden rounded-2xl border border-[#244B35]/10 bg-white shadow-sm">
            <SectionHeader
              icon={TrendingUp}
              title="Top-Selling Products"
              description={`Best-performing product variants from ${formatDate(startDate)} to ${formatDate(endDate)}.`}
            />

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
                      units sold ({money(bestProduct.total_revenue)})
                    </p>
                  </div>
                </div>
              </div>
            )}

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