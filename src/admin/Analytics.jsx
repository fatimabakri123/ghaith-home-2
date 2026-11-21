
import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "../context/useLanguage";
import { supabase } from "../lib/supabase";
import "./Analytics.css";

function Analytics() {
  const { language } = useLanguage();
  const isArabic = language === "ar";

  const translations = {
    en: {
      title: "Analytics Overview",
      subtitle: "Track your store performance and sales.",
      revenue: "Total Revenue",
      orders: "Total Orders",
      pending: "Pending Orders",
      products: "Total Products",
      customers: "Total Customers",
      salesOverview: "Sales Overview",
      last7Days: "Last 7 days",
      recentOrders: "Recent Orders",
      topProducts: "Top Selling Products",
      noOrders: "No orders found.",
      noProducts: "No product sales yet.",
      customer: "Customer",
      date: "Date",
      amount: "Amount",
      status: "Status",
      product: "Product",
      quantity: "Quantity Sold",
      loading: "Loading analytics...",
      error: "Could not load analytics. Please try again.",
      retry: "Try Again",
      paid: "Paid",
      pendingStatus: "Pending",
      confirmed: "Confirmed",
      preparing: "Preparing",
      outForDelivery: "Out for delivery",
      delivered: "Delivered",
      cancelled: "Cancelled",
      sales: "Sales",
    },
    ar: {
      title: "نظرة عامة على التحليلات",
      subtitle: "تابعي أداء المتجر والمبيعات.",
      revenue: "إجمالي الإيرادات",
      orders: "إجمالي الطلبات",
      pending: "الطلبات المعلّقة",
      products: "إجمالي المنتجات",
      customers: "إجمالي العملاء",
      salesOverview: "نظرة عامة على المبيعات",
      last7Days: "آخر 7 أيام",
      recentOrders: "أحدث الطلبات",
      topProducts: "المنتجات الأكثر مبيعاً",
      noOrders: "لا توجد طلبات.",
      noProducts: "لا توجد مبيعات للمنتجات بعد.",
      customer: "العميل",
      date: "التاريخ",
      amount: "المبلغ",
      status: "الحالة",
      product: "المنتج",
      quantity: "الكمية المباعة",
      loading: "جاري تحميل التحليلات...",
      error: "تعذّر تحميل التحليلات. حاولي مرة أخرى.",
      retry: "إعادة المحاولة",
      paid: "مدفوع",
      pendingStatus: "قيد الانتظار",
      confirmed: "تم التأكيد",
      preparing: "قيد التجهيز",
      outForDelivery: "في طريق التوصيل",
      delivered: "تم التسليم",
      cancelled: "ملغي",
      sales: "المبيعات",
    },
  };

  const t = translations[language] || translations.en;

  const [analytics, setAnalytics] = useState({
    revenue: 0,
    totalOrders: 0,
    orders: [],
    pendingOrders: 0,
    products: 0,
    customers: 0,
    sales: [],
    topProducts: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

 const fetchAnalytics = useCallback(async () => {
  setError("");

  try {
    const [
      { data: orders, error: ordersError },
      { count: productCount, error: productsError },
    ] = await Promise.all([
      supabase
        .from("orders")
        .select(
          "id, customer_name, customer_phone, total, currency, status, payment_status, created_at"
        )
        .order("created_at", { ascending: false }),

      supabase
        .from("products")
        .select("id", { count: "exact", head: true }),
    ]);

    if (ordersError) throw ordersError;
    if (productsError) throw productsError;

    const allOrders = orders || [];

    const paidOrders = allOrders.filter(
      (order) => order.payment_status === "paid"
    );

    const revenue = paidOrders.reduce(
      (sum, order) => sum + Number(order.total || 0),
      0
    );

    const uniqueCustomers = new Set(
      allOrders
        .map((order) => order.customer_phone)
        .filter(Boolean)
    );

    const today = new Date();
    const salesMap = {};

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);

      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      salesMap[key] = {
        date: key,
        revenue: 0,
      };
    }

    paidOrders.forEach((order) => {
      if (!order.created_at) return;

      const orderDate = new Date(order.created_at);

      const key = [
        orderDate.getFullYear(),
        String(orderDate.getMonth() + 1).padStart(2, "0"),
        String(orderDate.getDate()).padStart(2, "0"),
      ].join("-");

      if (salesMap[key]) {
        salesMap[key].revenue += Number(order.total || 0);
      }
    });

    let topProducts = [];

    const paidOrderIds = paidOrders.map((order) => order.id);

    if (paidOrderIds.length > 0) {
      const { data: orderItems, error: itemsError } =
        await supabase
          .from("order_items")
          .select("order_id, product_name, quantity")
          .in("order_id", paidOrderIds);

      if (itemsError) throw itemsError;

      const productSales = {};

      (orderItems || []).forEach((item) => {
        const name = item.product_name || "Unknown Product";

        productSales[name] =
          (productSales[name] || 0) + Number(item.quantity || 0);
      });

      topProducts = Object.entries(productSales)
        .map(([name, quantity]) => ({ name, quantity }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5);
    }

    setAnalytics({
      revenue,
      totalOrders: allOrders.length,
      orders: allOrders.slice(0, 5),
      pendingOrders: allOrders.filter(
        (order) => order.status === "pending"
      ).length,
      products: productCount || 0,
      customers: uniqueCustomers.size,
      sales: Object.values(salesMap),
      topProducts,
    });
  } catch (err) {
    console.error("Analytics loading error:", err);
    setError(t.error);
  }
}, [t.error]);

useEffect(() => {
  let cancelled = false;

  async function loadAnalytics() {
    setLoading(true);
    setError("");

    try {
      await fetchAnalytics();
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  }

  loadAnalytics();

  return () => {
    cancelled = true;
  };
}, [fetchAnalytics]);

 

  function formatCurrency(value) {
    return new Intl.NumberFormat(
      isArabic ? "ar-LB" : "en-US",
      {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
      }
    ).format(value || 0);
  }

  function formatDate(date) {
    if (!date) return "-";

    return new Date(date).toLocaleDateString(
      isArabic ? "ar-LB" : "en-US",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
      }
    );
  }

  function getStatusLabel(status) {
    const statusLabels = {
      pending: t.pendingStatus,
      confirmed: t.confirmed,
      preparing: t.preparing,
      out_for_delivery: t.outForDelivery,
      delivered: t.delivered,
      cancelled: t.cancelled,
    };

    return statusLabels[status] || status;
  }

  const maxRevenue = Math.max(
    ...analytics.sales.map((item) => item.revenue),
    1
  );

  if (loading) {
    return (
      <div
        className="analytics-loading"
        dir={isArabic ? "rtl" : "ltr"}
      >
        <div className="analytics-spinner" />
        <p>{t.loading}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="analytics-error"
        dir={isArabic ? "rtl" : "ltr"}
      >
        <p>{error}</p>

        <button type="button" onClick={fetchAnalytics}>
          {t.retry}
        </button>
      </div>
    );
  }

  const statisticCards = [
    {
      title: t.revenue,
      value: formatCurrency(analytics.revenue),
      icon: "💰",
      className: "revenue",
    },
    {
      title: t.orders,
      value: analytics.totalOrders,
      icon: "📦",
      className: "orders",
    },
    {
      title: t.pending,
      value: analytics.pendingOrders,
      icon: "⏳",
      className: "pending",
    },
    {
      title: t.products,
      value: analytics.products,
      icon: "🛍️",
      className: "products",
    },
    {
      title: t.customers,
      value: analytics.customers,
      icon: "👥",
      className: "customers",
    },
  ];

  return (
    <div
      className="analytics-page"
      dir={isArabic ? "rtl" : "ltr"}
    >
      <div className="analytics-heading">
        <div>
          <h2>{t.title}</h2>
          <p>{t.subtitle}</p>
        </div>
      </div>

      {/* STATISTICS */}
      <div className="analytics-statistics">
        {statisticCards.map((card) => (
          <div
            className={`analytics-stat-card ${card.className}`}
            key={card.className}
          >
            <div className="analytics-stat-top">
              <span>{card.title}</span>
              <div className="analytics-stat-icon">
                {card.icon}
              </div>
            </div>

            <strong>{card.value}</strong>
          </div>
        ))}
      </div>

      {/* SALES CHART */}
      <section className="analytics-section analytics-sales-section">
        <div className="analytics-section-heading">
          <div>
            <h3>{t.salesOverview}</h3>
            <p>{t.last7Days}</p>
          </div>
        </div>

        <div className="analytics-chart">
          {analytics.sales.map((item) => {
            const height =
              item.revenue === 0
                ? 4
                : Math.max(
                    (item.revenue / maxRevenue) * 100,
                    8
                  );

            const [year, month, day] = item.date
              .split("-")
              .map(Number);

            const date = new Date(year, month - 1, day);

            const dayLabel = date.toLocaleDateString(
              isArabic ? "ar-LB" : "en-US",
              { weekday: "short" }
            );

            return (
              <div
                className="analytics-chart-column"
                key={item.date}
              >
                <div className="analytics-chart-value">
                  {item.revenue > 0
                    ? formatCurrency(item.revenue)
                    : ""}
                </div>

                <div className="analytics-chart-bar-area">
                  <div
                    className="analytics-chart-bar"
                    style={{ height: `${height}%` }}
                    title={formatCurrency(item.revenue)}
                  />
                </div>

                <span className="analytics-chart-day">
                  {dayLabel}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* RECENT ORDERS */}
      <section className="analytics-section">
        <div className="analytics-section-heading">
          <h3>{t.recentOrders}</h3>
        </div>

        {analytics.orders.length === 0 ? (
          <div className="analytics-empty">
            {t.noOrders}
          </div>
        ) : (
          <div className="analytics-table-wrapper">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t.customer}</th>
                  <th>{t.date}</th>
                  <th>{t.amount}</th>
                  <th>{t.status}</th>
                </tr>
              </thead>

              <tbody>
                {analytics.orders.map((order) => (
                  <tr key={order.id}>
                    <td>#{order.id}</td>
                    <td>{order.customer_name || "-"}</td>
                    <td>{formatDate(order.created_at)}</td>
                    <td>{formatCurrency(order.total)}</td>
                    <td>
                      <span
                        className={`analytics-status status-${order.status}`}
                      >
                        {getStatusLabel(order.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* TOP SELLING PRODUCTS */}
      <section className="analytics-section">
        <div className="analytics-section-heading">
          <h3>{t.topProducts}</h3>
        </div>

        {analytics.topProducts.length === 0 ? (
          <div className="analytics-empty">
            {t.noProducts}
          </div>
        ) : (
          <div className="analytics-top-products">
            {analytics.topProducts.map((product, index) => (
              <div
                className="analytics-product-row"
                key={product.name}
              >
                <div className="analytics-product-rank">
                  {index + 1}
                </div>

                <div className="analytics-product-name">
                  <strong>{product.name}</strong>
                </div>

                <span className="analytics-product-quantity">
                  {product.quantity} {t.quantity}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Analytics;
