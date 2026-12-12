import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "../context/useLanguage";
import { supabase } from "../lib/supabase";
import AdminOrderDetails from "./AdminOrderDetails";
import "./AdminOrders.css";

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

function AdminOrders() {
  const { language } = useLanguage();
  const isArabic = language === "ar";

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  async function getOrders() {
    const { data, error } = await supabase
      .from("orders")
      .select("id, created_at, status, total, currency, city")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  }

  useEffect(() => {
    let cancelled = false;

    async function loadOrders() {
      try {
        const data = await getOrders();
        if (!cancelled) {
          setOrders(data);
          setError("");
        }
      } catch (err) {
        console.error("FETCH ORDERS ERROR:", err);
        if (!cancelled) {
          setError(
            isArabic
              ? "حدث خطأ أثناء تحميل الطلبات."
              : "Something went wrong while loading orders."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadOrders();
    return () => {
      cancelled = true;
    };
  }, [isArabic]);

  async function handleRefresh() {
    setRefreshing(true);
    setError("");

    try {
      const data = await getOrders();
      setOrders(data);
    } catch (err) {
      console.error("REFRESH ORDERS ERROR:", err);
      setError(
        isArabic
          ? "تعذّر تحديث الطلبات."
          : "Could not refresh orders."
      );
    } finally {
      setRefreshing(false);
    }
  }

  const cities = useMemo(
    () =>
      [
        ...new Set(
          orders
            .map((order) => order.city?.trim())
            .filter(Boolean)
        ),
      ].sort((a, b) => a.localeCompare(b)),
    [orders]
  );

  const filteredOrders = useMemo(
    () =>
      orders.filter((order) => {
        const currentStatus = order.status || "pending";
        const matchesStatus =
          statusFilter === "all" || currentStatus === statusFilter;
        const matchesCity =
          cityFilter === "all" || order.city?.trim() === cityFilter;

        return matchesStatus && matchesCity;
      }),
    [orders, statusFilter, cityFilter]
  );

  const groupedOrders = useMemo(
    () =>
      ORDER_STATUSES.map((status) => ({
        status,
        orders: filteredOrders.filter(
          (order) => (order.status || "pending") === status
        ),
      })).filter((group) => group.orders.length > 0),
    [filteredOrders]
  );

  function formatDate(date) {
    return new Date(date).toLocaleString(
      isArabic ? "ar-LB" : "en-US",
      { dateStyle: "medium", timeStyle: "short" }
    );
  }

  function formatPrice(amount, currency = "USD") {
    try {
      return new Intl.NumberFormat(isArabic ? "ar-LB" : "en-US", {
        style: "currency",
        currency: currency || "USD",
      }).format(Number(amount || 0));
    } catch {
      return `${Number(amount || 0).toFixed(2)} ${currency || "USD"}`;
    }
  }

  function getStatusLabel(status) {
    const labels = {
      pending: isArabic ? "قيد الانتظار" : "Pending",
      confirmed: isArabic ? "تم التأكيد" : "Confirmed",
      preparing: isArabic ? "قيد التجهيز" : "Preparing",
      out_for_delivery: isArabic
        ? "في طريقه للتوصيل"
        : "Out for Delivery",
      delivered: isArabic ? "تم التوصيل" : "Delivered",
      cancelled: isArabic ? "ملغي" : "Cancelled",
    };

    return labels[status] || status || "-";
  }

  if (loading) {
    return (
      <div className="admin-orders-page" dir={isArabic ? "rtl" : "ltr"}>
        <div className="admin-orders-loading">
          {isArabic ? "جاري تحميل الطلبات..." : "Loading orders..."}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-orders-page" dir={isArabic ? "rtl" : "ltr"}>
      <div className="admin-orders-header">
        <div>
          <span className="admin-orders-eyebrow">
            {isArabic ? "إدارة المتجر" : "STORE MANAGEMENT"}
          </span>
          <h1>{isArabic ? "الطلبات" : "Orders"}</h1>
          <p>
            {isArabic
              ? "تابعي الطلبات وحالاتها من مكان واحد."
              : "Manage customer orders and track every stage."}
          </p>
        </div>

        <button
          type="button"
          className="admin-orders-refresh"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <span aria-hidden="true">↻</span>
          {refreshing
            ? isArabic ? "جاري التحديث..." : "Refreshing..."
            : isArabic ? "تحديث الطلبات" : "Refresh Orders"}
        </button>
      </div>

      {error && <div className="admin-orders-error">{error}</div>}

      <div className="admin-orders-count">
        <div className="admin-orders-stat">
          <span>{isArabic ? "كل الطلبات" : "Total Orders"}</span>
          <strong>{orders.length}</strong>
        </div>
        <div className="admin-orders-stat">
          <span>{isArabic ? "قيد الانتظار" : "Pending Orders"}</span>
          <strong>
            {orders.filter((order) => (order.status || "pending") === "pending").length}
          </strong>
        </div>
        <div className="admin-orders-stat">
          <span>{isArabic ? "الطلبات المعروضة" : "Showing"}</span>
          <strong>{filteredOrders.length}</strong>
        </div>
      </div>

      <div className="admin-orders-filters">
        <div className="admin-orders-filter">
          <label htmlFor="orders-status-filter">
            {isArabic ? "حالة الطلب" : "Order Status"}
          </label>
          <select
            id="orders-status-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">{isArabic ? "كل الحالات" : "All Statuses"}</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>{getStatusLabel(status)}</option>
            ))}
          </select>
        </div>

        <div className="admin-orders-filter">
          <label htmlFor="orders-city-filter">
            {isArabic ? "المنطقة" : "City"}
          </label>
          <select
            id="orders-city-filter"
            value={cityFilter}
            onChange={(event) => setCityFilter(event.target.value)}
          >
            <option value="all">{isArabic ? "كل المناطق" : "All Cities"}</option>
            {cities.map((city) => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="admin-orders-clear-filters"
          onClick={() => {
            setStatusFilter("all");
            setCityFilter("all");
          }}
        >
          {isArabic ? "إزالة الفلاتر" : "Clear Filters"}
        </button>
      </div>

      <div className="admin-orders-view-heading">
        <div>
          <h2>{isArabic ? "قائمة الطلبات" : "Orders Overview"}</h2>
          <p>
            {isArabic
              ? "اضغطي على أي طلب لعرض تفاصيله."
              : "Select an order to view its full details."}
          </p>
        </div>
        <span className="admin-orders-result-count">
          {filteredOrders.length} {isArabic ? "طلب" : "Orders"}
        </span>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="admin-orders-empty">
          <div className="admin-orders-empty-icon">⌕</div>
          <h3>{isArabic ? "لا توجد طلبات" : "No Orders Found"}</h3>
          <p>
            {isArabic
              ? "لا توجد طلبات تطابق خيارات التصفية."
              : "No orders match the selected filters."}
          </p>
        </div>
      ) : (
        <div className="admin-orders-groups">
          {groupedOrders.map(({ status, orders: statusOrders }) => (
            <section
              className={`admin-orders-group group-${status}`}
              key={status}
            >
              <div className="admin-orders-group-heading">
                <div className="admin-orders-group-title">
                  <span className={`admin-orders-status-dot dot-${status}`} />
                  <h3>{getStatusLabel(status)}</h3>
                  <span className="admin-orders-group-count">{statusOrders.length}</span>
                </div>
                {status === "pending" && (
                  <span className="admin-orders-attention">
                    {isArabic ? "بحاجة للمتابعة" : "Needs attention"}
                  </span>
                )}
              </div>

              <div className="admin-orders-card-grid">
                {statusOrders.map((order) => (
                  <article className="admin-order-card" key={order.id}>
                    <div className="admin-order-card-top">
                      <div>
                        <span className="admin-order-number-label">
                          {isArabic ? "رقم الطلب" : "ORDER"}
                        </span>
                        <strong className="admin-order-number">#{order.id}</strong>
                      </div>
                      <span className={`admin-order-status status-${status}`}>
                        {getStatusLabel(status)}
                      </span>
                    </div>

                    <div className="admin-order-card-info">
                      <p>
                        <span aria-hidden="true">⌖</span>
                        {order.city || (isArabic ? "غير محدد" : "City not specified")}
                      </p>
                      <p>
                        <span aria-hidden="true">◷</span>
                        {formatDate(order.created_at)}
                      </p>
                    </div>

                    <div className="admin-order-card-bottom">
                      <div>
                        <span>{isArabic ? "المجموع" : "Order Total"}</span>
                        <strong>{formatPrice(order.total, order.currency)}</strong>
                      </div>
                      <button
                        type="button"
                        className="admin-order-view-button"
                        onClick={() => setSelectedOrderId(order.id)}
                      >
                        {isArabic ? "عرض التفاصيل" : "View Details"}
                        <span aria-hidden="true">{isArabic ? "←" : "→"}</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {selectedOrderId && (
        <div
          className="admin-order-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedOrderId(null);
              handleRefresh();
            }
          }}
        >
          <div
            className="admin-order-modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={isArabic ? "تفاصيل الطلب" : "Order details"}
            dir={isArabic ? "rtl" : "ltr"}
          >
            <div className="admin-order-modal-topbar">
              <div>
                <strong>{isArabic ? "تفاصيل الطلب" : "Order Details"}</strong>
                <span>{isArabic ? "مراجعة وتحديث الطلب" : "Review and update this order"}</span>
              </div>
              <button
                type="button"
                className="admin-order-modal-close"
                aria-label={isArabic ? "إغلاق" : "Close"}
                onClick={() => {
                  setSelectedOrderId(null);
                  handleRefresh();
                }}
              >
                ×
              </button>
            </div>
            <div className="admin-order-modal-scroll">
              <AdminOrderDetails selectedOrderId={selectedOrderId} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminOrders;
