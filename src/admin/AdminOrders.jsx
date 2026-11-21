
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/useLanguage";
import { supabase } from "../lib/supabase";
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

  // ==========================================
  // FETCH ORDERS
  // ==========================================

  async function getOrders() {
    const { data, error } = await supabase
      .from("orders")
      .select("id, created_at, status, total, currency, city")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data || [];
  }

  // ==========================================
  // INITIAL LOADING
  // ==========================================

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
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadOrders();

    return () => {
      cancelled = true;
    };
  }, [isArabic]);

  // ==========================================
  // REFRESH ORDERS
  // ==========================================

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

  // ==========================================
  // GET UNIQUE CITIES
  // ==========================================

  const cities = useMemo(() => {
    return [
      ...new Set(
        orders
          .map((order) => order.city?.trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b));
  }, [orders]);

  // ==========================================
  // FILTER ORDERS
  // ==========================================

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const currentStatus = order.status || "pending";

      const matchesStatus =
        statusFilter === "all" ||
        currentStatus === statusFilter;

      const matchesCity =
        cityFilter === "all" ||
        order.city?.trim() === cityFilter;

      return matchesStatus && matchesCity;
    });
  }, [orders, statusFilter, cityFilter]);

  // ==========================================
  // GROUP ORDERS BY STATUS
  // ==========================================

  const groupedOrders = useMemo(() => {
    return ORDER_STATUSES.map((status) => ({
      status,
      orders: filteredOrders.filter(
        (order) => (order.status || "pending") === status
      ),
    }));
  }, [filteredOrders]);

  // ==========================================
  // FORMAT DATE
  // ==========================================

  function formatDate(date) {
    return new Date(date).toLocaleString(
      isArabic ? "ar-LB" : "en-US",
      {
        dateStyle: "medium",
        timeStyle: "short",
      }
    );
  }

  // ==========================================
  // FORMAT PRICE
  // ==========================================

  function formatPrice(amount, currency = "USD") {
    try {
      return new Intl.NumberFormat(
        isArabic ? "ar-LB" : "en-US",
        {
          style: "currency",
          currency: currency || "USD",
        }
      ).format(Number(amount || 0));
    } catch {
      return `${Number(amount || 0).toFixed(2)} ${currency || "USD"}`;
    }
  }

  // ==========================================
  // STATUS LABELS
  // ==========================================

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

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div
        className="admin-orders-page"
        dir={isArabic ? "rtl" : "ltr"}
      >
        <p className="admin-orders-loading">
          {isArabic
            ? "جاري تحميل الطلبات..."
            : "Loading orders..."}
        </p>
      </div>
    );
  }

  // ==========================================
  // MAIN PAGE
  // ==========================================

  return (
    <div
      className="admin-orders-page"
      dir={isArabic ? "rtl" : "ltr"}
    >
      {/* PAGE HEADER */}

      <div className="admin-orders-header">
        <div>
          <h1>{isArabic ? "الطلبات" : "Orders"}</h1>

          <p>
            {isArabic
              ? "عرض وتنظيم طلبات الزبائن حسب الحالة والمنطقة"
              : "View and organize customer orders by status and city"}
          </p>
        </div>

        <button
          type="button"
          className="admin-orders-refresh"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          {refreshing
            ? isArabic
              ? "جاري التحديث..."
              : "Refreshing..."
            : isArabic
              ? "تحديث الطلبات"
              : "Refresh Orders"}
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="admin-orders-error">
          {error}
        </div>
      )}

      {/* SUMMARY */}

      <div className="admin-orders-count">
        <div>
          <span>
            {isArabic ? "كل الطلبات" : "Total Orders"}
          </span>
          <strong>{orders.length}</strong>
        </div>

        <div>
          <span>
            {isArabic ? "الطلبات المعروضة" : "Filtered Orders"}
          </span>
          <strong>{filteredOrders.length}</strong>
        </div>
      </div>

      {/* FILTERS */}

      <div className="admin-orders-filters">
        <div className="admin-orders-filter">
          <label htmlFor="orders-status-filter">
            {isArabic ? "الحالة" : "Order Status"}
          </label>

          <select
            id="orders-status-filter"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
          >
            <option value="all">
              {isArabic ? "كل الحالات" : "All Statuses"}
            </option>

            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {getStatusLabel(status)}
              </option>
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
            onChange={(event) =>
              setCityFilter(event.target.value)
            }
          >
            <option value="all">
              {isArabic ? "كل المناطق" : "All Cities"}
            </option>

            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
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

      {/* VIEW TITLE */}

      <div className="admin-orders-view-heading">
        <h2>
          {statusFilter === "all"
            ? isArabic
              ? "لوحة الطلبات"
              : "Orders Board"
            : getStatusLabel(statusFilter)}
        </h2>

        <span>
          {filteredOrders.length}{" "}
          {isArabic ? "طلب" : "Orders"}
        </span>
      </div>

      {/* ======================================
          KANBAN BOARD
          Appears when All Statuses is selected
      ====================================== */}

      {statusFilter === "all" ? (
        <div className="admin-orders-board">
          {groupedOrders.map(({ status, orders: statusOrders }) => (
            <section
              className={`admin-orders-column column-${status}`}
              key={status}
            >
              {/* COLUMN HEADER */}

              <div className="admin-orders-column-header">
                <div>
                  <h2>{getStatusLabel(status)}</h2>
                  <span>{statusOrders.length}</span>
                </div>
              </div>

              {/* COLUMN CONTENT */}

              <div className="admin-orders-column-content">
                {statusOrders.length === 0 ? (
                  <div className="admin-orders-column-empty">
                    {isArabic
                      ? "لا توجد طلبات"
                      : "No orders"}
                  </div>
                ) : (
                  statusOrders.map((order) => (
                    <div
                      className="admin-order-board-card"
                      key={order.id}
                    >
                      <div className="admin-order-board-top">
                        <strong>#{order.id}</strong>

                        <span
                          className={`admin-order-status status-${status}`}
                        >
                          {getStatusLabel(status)}
                        </span>
                      </div>

                      <div className="admin-order-board-details">
                        <p>
                          <span aria-hidden="true">📍</span>
                          {order.city ||
                            (isArabic
                              ? "غير محدد"
                              : "Not specified")}
                        </p>

                        <p>
                          <span aria-hidden="true">📅</span>
                          {formatDate(order.created_at)}
                        </p>
                      </div>

                      <div className="admin-order-board-footer">
                        <strong>
                          {formatPrice(
                            order.total,
                            order.currency
                          )}
                        </strong>

                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="admin-order-view-button"
                        >
                          {isArabic
                            ? "عرض الطلب"
                            : "View Order"}
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          ))}
        </div>
      ) : (
        /* ======================================
           FILTERED TABLE
           Appears when a specific status is selected
        ====================================== */

        <div className="admin-orders-table-wrapper">
          {filteredOrders.length === 0 ? (
            <div className="admin-orders-empty">
              <h3>
                {isArabic
                  ? "لا توجد طلبات"
                  : "No Orders Found"}
              </h3>

              <p>
                {isArabic
                  ? "لا توجد طلبات تطابق خيارات التصفية."
                  : "No orders match the selected filters."}
              </p>
            </div>
          ) : (
            <table className="admin-orders-table">
              <thead>
                <tr>
                  <th>
                    {isArabic ? "رقم الطلب" : "Order ID"}
                  </th>

                  <th>
                    {isArabic ? "المنطقة" : "City"}
                  </th>

                  <th>
                    {isArabic ? "التاريخ" : "Date"}
                  </th>

                  <th>
                    {isArabic ? "الحالة" : "Status"}
                  </th>

                  <th>
                    {isArabic ? "المجموع" : "Total"}
                  </th>

                  <th>
                    {isArabic ? "التفاصيل" : "Details"}
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>#{order.id}</strong>
                    </td>

                    <td>
                      {order.city ||
                        (isArabic ? "غير محدد" : "Not specified")}
                    </td>

                    <td>
                      {formatDate(order.created_at)}
                    </td>

                    <td>
                      <span
                        className={`admin-order-status status-${order.status || "pending"}`}
                      >
                        {getStatusLabel(order.status || "pending")}
                      </span>
                    </td>

                    <td>
                      <strong>
                        {formatPrice(
                          order.total,
                          order.currency
                        )}
                      </strong>
                    </td>

                    <td>
                      <Link
                        to={`/admin/orders/${order.id}`}
                        className="admin-order-view-button"
                      >
                        {isArabic
                          ? "عرض الطلب"
                          : "View Order"}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

export default AdminOrders;
