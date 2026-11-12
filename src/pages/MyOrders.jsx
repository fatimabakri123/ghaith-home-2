
import { useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/useLanguage";
import "./MyOrders.css";

const ORDERS_STORAGE_KEY = "ghaith-home-orders";

function MyOrders() {
  const { language } = useLanguage();
  const isArabic = language === "ar";

 const [orders] = useState(() => {
  try {
    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_STORAGE_KEY) || "[]"
    );

    return Array.isArray(savedOrders)
      ? savedOrders.filter(
          (order) => order.trackingToken
        )
      : [];
  } catch (error) {
    console.error("Could not load saved orders:", error);
    return [];
  }
});
  function formatDate(date) {
    if (!date) return "";

    return new Date(date).toLocaleDateString(
      isArabic ? "ar-LB" : "en-US",
      {
        year: "numeric",
        month: "long",
        day: "numeric",
      }
    );
  }

  return (
    <main
      className="my-orders-page"
      dir={isArabic ? "rtl" : "ltr"}
    >
      <div className="my-orders-container">

        <div className="my-orders-heading">
          <span className="my-orders-label">
            GHAITH HOME
          </span>

          <h1>
            {isArabic ? "طلباتي" : "My Orders"}
          </h1>

          <p>
            {isArabic
              ? "تابعي طلباتك وشاهدي آخر التحديثات."
              : "Keep track of your orders and see their latest updates."}
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="my-orders-empty">
            <span className="my-orders-empty-icon">♡</span>

            <h2>
              {isArabic
                ? "لا توجد طلبات بعد"
                : "No Orders Yet"}
            </h2>

            <p>
              {isArabic
                ? "عندما تقومين بإتمام طلب، سيظهر هنا تلقائياً."
                : "Your orders will automatically appear here after checkout."}
            </p>

            <Link to="/categories" className="my-orders-shop-button">
              {isArabic ? "ابدئي التسوق" : "Start Shopping"}
            </Link>
          </div>
        ) : (
          <div className="my-orders-list">
            {orders.map((order) => (
              <article
                className="my-order-card"
                key={order.trackingToken}
              >
                <div className="my-order-info">
                  <div>
                    <span className="my-order-label">
                      {isArabic ? "رقم الطلب" : "Order Number"}
                    </span>

                    <h2>#{order.orderId}</h2>
                  </div>

                  <span className="my-order-date">
                    {formatDate(order.createdAt)}
                  </span>
                </div>

                {order.customerName && (
                  <p className="my-order-customer">
                    {isArabic ? "الاسم:" : "Customer:"}{" "}
                    {order.customerName}
                  </p>
                )}

                <Link
                  to={`/track/${encodeURIComponent(order.trackingToken)}`}
                  className="my-order-track-button"
                >
                  {isArabic ? "عرض تفاصيل الطلب" : "View Order Details"}
                  <span>→</span>
                </Link>
              </article>
            ))}
          </div>
        )}

        <div className="my-orders-footer">
          <Link to="/home">
            {isArabic ? "العودة للرئيسية" : "Back to Home"}
          </Link>
        </div>

      </div>
    </main>
  );
}

export default MyOrders;
