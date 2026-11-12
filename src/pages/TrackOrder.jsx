
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useLanguage } from "../context/useLanguage";
import { supabase } from "../lib/supabase";
import "./TrackOrder.css";

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
];

const STATUS_LABELS = {
  pending: { en: "Order Received", ar: "تم استلام الطلب" },
  confirmed: { en: "Order Confirmed", ar: "تم تأكيد الطلب" },
  preparing: { en: "Preparing Your Order", ar: "يتم تجهيز طلبك" },
  out_for_delivery: { en: "Out for Delivery", ar: "الطلب في طريقه إليك" },
  delivered: { en: "Delivered", ar: "تم التوصيل" },
  cancelled: { en: "Cancelled", ar: "تم إلغاء الطلب" },
};

function formatDate(value, language) {
  if (!value) return language === "ar" ? "غير محدد بعد" : "Not specified yet";

  return new Date(value).toLocaleDateString(
    language === "ar" ? "ar-LB" : "en-US",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
    }
  );
}

function formatDateTime(value, language) {
  return new Date(value).toLocaleString(
    language === "ar" ? "ar-LB" : "en-US",
    {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}

function TrackOrder() {
  const { token } = useParams();
  const { language } = useLanguage();
  const isArabic = language === "ar";

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function fetchTracking() {
      setLoading(true);
      setError("");

      const { data, error: trackingError } = await supabase.rpc(
        "get_order_tracking",
        {
          p_tracking_token: token,
        }
      );

      if (!isMounted) return;

      if (trackingError) {
        console.error("Tracking error:", trackingError);
        setError(
          isArabic
            ? "حدث خطأ أثناء تحميل معلومات الطلب. حاول مرة أخرى."
            : "Something went wrong while loading your order. Please try again."
        );
        setLoading(false);
        return;
      }

      if (!data) {
        setError(
          isArabic
            ? "لم يتم العثور على الطلب. تأكد من رابط التتبع."
            : "Order not found. Please check your tracking link."
        );
        setLoading(false);
        return;
      }

      setOrder(data);
      setLoading(false);
    }

    fetchTracking();

    return () => {
      isMounted = false;
    };
  }, [token, isArabic]);

  const t = {
    title: isArabic ? "تتبع طلبك" : "Track Your Order",
    subtitle: isArabic
      ? "تابع حالة طلبك وتحديثاته"
      : "Follow your order status and updates",
    orderNumber: isArabic ? "رقم الطلب" : "Order Number",
    orderDate: isArabic ? "تاريخ الطلب" : "Order Date",
    estimated: isArabic ? "موعد التوصيل المتوقع" : "Estimated Delivery",
    currentStatus: isArabic ? "الحالة الحالية" : "Current Status",
    timeline: isArabic ? "تحديثات الطلب" : "Order Updates",
    message: isArabic ? "رسالة من المتجر" : "Message from the Store",
    items: isArabic ? "تفاصيل الطلب" : "Order Details",
    total: isArabic ? "المجموع" : "Total",
    quantity: isArabic ? "الكمية" : "Quantity",
    back: isArabic ? "العودة إلى المتجر" : "Back to Store",
    loading: isArabic ? "جاري تحميل طلبك..." : "Loading your order...",
    noMessage: isArabic
      ? "لا توجد رسالة حالياً."
      : "No message at the moment.",
    cancelled: isArabic
      ? "تم إلغاء هذا الطلب."
      : "This order has been cancelled.",
  };

  const isCancelled = order?.status === "cancelled";
  const currentStatusIndex = ORDER_STATUSES.indexOf(order?.status);

  if (loading) {
    return (
      <div className="tracking-page" dir={isArabic ? "rtl" : "ltr"}>
        <div className="tracking-state">
          <div className="tracking-spinner" />
          <p>{t.loading}</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="tracking-page" dir={isArabic ? "rtl" : "ltr"}>
        <div className="tracking-state">
          <div className="tracking-error-icon">!</div>
          <h2>{error}</h2>
          <Link to="/home" className="tracking-back-button">
            {t.back}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className="tracking-page" dir={isArabic ? "rtl" : "ltr"}>
      <div className="tracking-container">
        <header className="tracking-header">
          <Link to="/home" className="tracking-logo">
            GHAITH HOME
          </Link>

          <p>{t.subtitle}</p>
          <h1>{t.title}</h1>
        </header>

        <section className="tracking-summary">
          <div>
            <span>{t.orderNumber}</span>
            <strong>#{order.id}</strong>
          </div>

          <div>
            <span>{t.orderDate}</span>
            <strong>{formatDate(order.created_at, language)}</strong>
          </div>

          <div>
            <span>{t.estimated}</span>
            <strong>
              {formatDate(order.estimated_delivery_date, language)}
            </strong>
          </div>
        </section>

        <section className="tracking-card">
          <h2>{t.currentStatus}</h2>

          <div className={`tracking-current-status ${isCancelled ? "cancelled" : ""}`}>
            {STATUS_LABELS[order.status]?.[language] || order.status}
          </div>

          {isCancelled ? (
            <p className="tracking-cancelled-message">{t.cancelled}</p>
          ) : (
            <div className="tracking-timeline">
              {ORDER_STATUSES.map((status, index) => {
                const historyEntry = [...(order.history || [])]
                  .reverse()
                  .find((entry) => entry.status === status);

                const isCompleted =
                  currentStatusIndex >= 0 && index <= currentStatusIndex;

                const isCurrent = order.status === status;

                return (
                  <div
                    key={status}
                    className={`tracking-step ${
                      isCompleted ? "completed" : ""
                    } ${isCurrent ? "current" : ""}`}
                  >
                    <div className="tracking-step-marker">
                      {isCompleted ? "✓" : index + 1}
                    </div>

                    <div className="tracking-step-content">
                      <strong>
                        {STATUS_LABELS[status]?.[language] || status}
                      </strong>

                      {historyEntry && (
                        <span>
                          {formatDateTime(historyEntry.created_at, language)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="tracking-card">
          <h2>{t.message}</h2>

          {order.customer_message ? (
            <div className="tracking-store-message">
              {order.customer_message}
            </div>
          ) : (
            <p className="tracking-muted">{t.noMessage}</p>
          )}
        </section>

        <section className="tracking-card">
          <h2>{t.timeline}</h2>

          {order.history?.length ? (
            <div className="tracking-history">
              {[...order.history].reverse().map((entry, index) => (
                <div className="tracking-history-item" key={`${entry.created_at}-${index}`}>
                  <div className="tracking-history-dot" />

                  <div>
                    <strong>
                      {STATUS_LABELS[entry.status]?.[language] || entry.status}
                    </strong>

                    <span>{formatDateTime(entry.created_at, language)}</span>

                    {entry.customer_message && (
                      <p>{entry.customer_message}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="tracking-muted">—</p>
          )}
        </section>

        <section className="tracking-card">
          <h2>{t.items}</h2>

          <div className="tracking-items">
            {(order.items || []).map((item, index) => (
              <article className="tracking-item" key={`${item.product_name}-${index}`}>
                {item.product_image && (
                  <img
                    src={item.product_image}
                    alt={item.product_name}
                  />
                )}

                <div className="tracking-item-info">
                  <strong>{item.product_name}</strong>

                  {item.variant_options?.length > 0 && (
                    <div className="tracking-variant-options">
                      {item.variant_options.map((option, optionIndex) => (
                        <span key={optionIndex}>
                          {isArabic
                            ? option.attribute_name_ar || option.attribute_name_en
                            : option.attribute_name_en}
                          :{" "}
                          {isArabic
                            ? option.value_ar || option.value_en
                            : option.value_en}
                        </span>
                      ))}
                    </div>
                  )}

                  {item.variant_sku && (
                    <small>SKU: {item.variant_sku}</small>
                  )}

                  <span>
                    {t.quantity}: {item.quantity}
                  </span>
                </div>

                <strong>
                  {Number(item.price * item.quantity).toFixed(2)}{" "}
                  {order.currency || "USD"}
                </strong>
              </article>
            ))}
          </div>

          <div className="tracking-total">
            <span>{t.total}</span>
            <strong>
              {Number(order.total).toFixed(2)} {order.currency || "USD"}
            </strong>
          </div>
        </section>

        <footer className="tracking-footer">
          <Link to="/home" className="tracking-back-button">
            {t.back}
          </Link>
          <p>GHAITH HOME</p>
        </footer>
      </div>
    </main>
  );
}

export default TrackOrder;
