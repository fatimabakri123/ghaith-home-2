
import { useEffect, useState } from "react";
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

const PAYMENT_STATUSES = [
  "unpaid",
  "awaiting_receipt",
  "receipt_submitted",
  "under_review",
  "paid",
  "rejected",
];

async function getOrders() {
  const { data, error } = await supabase
    .from("orders")
    .select(`
      id,
      customer_name,
      customer_phone,
      customer_notes,
      total,
      status,
      created_at,
      delivery_address,
      city,
      payment_method,
      payment_status,
      currency,
      receipt_path,
      estimated_delivery_date,
      customer_message,
      tracking_token,
      order_items (
        id,
        product_id,
        product_name,
        price,
        quantity,
        product_image,
        variant_id,
        variant_options,
        variant_sku
      )
    `)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

function AdminOrders() {
  const { language } = useLanguage();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savingField, setSavingField] = useState("");
  const [savingTracking, setSavingTracking] = useState("");

  // Temporary tracking information while editing.
  const [trackingDrafts, setTrackingDrafts] = useState({});

  const isArabic = language === "ar";

  function formatPrice(amount, currency = "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 2,
    }).format(Number(amount || 0));
  }

  function formatDate(date) {
    return new Date(date).toLocaleString(
      isArabic ? "ar-LB" : "en-US",
      {
        dateStyle: "medium",
        timeStyle: "short",
      }
    );
  }

  function getVariantOptions(options) {
    if (!Array.isArray(options)) return [];

    return options.filter(
      (option) =>
        option &&
        (option.attribute_name_en ||
          option.attribute_name_ar ||
          option.value_en ||
          option.value_ar)
    );
  }

  function renderVariantOptions(item) {
    const options = getVariantOptions(item.variant_options);

    if (options.length === 0 && !item.variant_sku) {
      return null;
    }

    return (
      <div className="admin-order-variant-options">
        {options.length > 0 && (
          <div className="admin-order-variant-list">
            {options.map((option, index) => {
              const attributeName = isArabic
                ? option.attribute_name_ar || option.attribute_name_en
                : option.attribute_name_en || option.attribute_name_ar;

              const value = isArabic
                ? option.value_ar || option.value_en
                : option.value_en || option.value_ar;

              return (
                <p key={`${attributeName}-${index}`}>
                  <strong>{attributeName}:</strong> {value}
                </p>
              );
            })}
          </div>
        )}

        {item.variant_sku && (
          <p className="admin-order-variant-sku">
            <strong>SKU:</strong> {item.variant_sku}
          </p>
        )}
      </div>
    );
  }

  // Load orders when the page opens.
  useEffect(() => {
    let cancelled = false;

    async function loadOrders() {
      try {
        const data = await getOrders();

        if (cancelled) return;

        setOrders(data);
        setError("");
      } catch (err) {
        if (cancelled) return;

        console.error("FETCH ORDERS ERROR:", err);

        setError(
          isArabic
            ? "حدث خطأ أثناء تحميل الطلبات."
            : "Something went wrong while loading orders."
        );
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
    setNotice("");

    try {
      const data = await getOrders();

      setOrders(data);
      setTrackingDrafts({});
      setError("");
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

  // Update order status or payment status.
  async function updateOrderField(orderId, field, value) {
    if (!["status", "payment_status"].includes(field)) return;

    const savingKey = `${orderId}-${field}`;

    setSavingField(savingKey);
    setError("");
    setNotice("");

    try {
      const { error } = await supabase
        .from("orders")
        .update({ [field]: value })
        .eq("id", orderId);

      if (error) throw error;

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === orderId
            ? { ...order, [field]: value }
            : order
        )
      );

      setNotice(
        isArabic
          ? "تم تحديث حالة الطلب بنجاح."
          : "Order status updated successfully."
      );
    } catch (err) {
      console.error("UPDATE ORDER ERROR:", err);

      setError(
        isArabic
          ? "فشل تحديث الحالة. تأكدي من صلاحيات الأدمن وحاولي مجدداً."
          : "Could not update the status. Check admin permissions and try again."
      );
    } finally {
      setSavingField("");
    }
  }

  // Get the current values being edited for an order.
  function getTrackingDraft(order) {
    return (
      trackingDrafts[order.id] || {
        estimated_delivery_date: order.estimated_delivery_date || "",
        customer_message: order.customer_message || "",
      }
    );
  }

  function handleTrackingChange(orderId, field, value) {
    setTrackingDrafts((previous) => ({
      ...previous,
      [orderId]: {
        ...(previous[orderId] || {}),
        [field]: value,
      },
    }));
  }

  // Save estimated delivery date and customer message.
 
async function saveTrackingInfo(order) {
  const draft = getTrackingDraft(order);

  const savingKey = String(order.id);

  setSavingTracking(savingKey);
  setError("");
  setNotice("");

  try {
    const updatedTracking = {
      estimated_delivery_date:
        draft.estimated_delivery_date || null,

      customer_message:
        (draft.customer_message ?? order.customer_message ?? "").trim() || null,
    };

    const { error } = await supabase
      .from("orders")
      .update(updatedTracking)
      .eq("id", order.id);

    if (error) throw error;

    setOrders((currentOrders) =>
      currentOrders.map((currentOrder) =>
        currentOrder.id === order.id
          ? {
              ...currentOrder,
              ...updatedTracking,
            }
          : currentOrder
      )
    );

    setTrackingDrafts((previous) => {
      const updated = { ...previous };
      delete updated[order.id];
      return updated;
    });

    setNotice(
      isArabic
        ? "تم حفظ معلومات التوصيل ورسالة الزبون بنجاح."
        : "Delivery information and customer message saved successfully."
    );
  } catch (err) {
    console.error("SAVE TRACKING INFO ERROR:", err);

    setError(
      isArabic
        ? "تعذّر حفظ معلومات التوصيل. حاولي مجدداً."
        : "Could not save tracking information. Please try again."
    );
  } finally {
    setSavingTracking("");
  }
}


  async function openReceipt(receiptPath) {
    if (!receiptPath) return;

    try {
      const { data, error } = await supabase.storage
        .from("whish-receipts")
        .createSignedUrl(receiptPath, 60);

      if (error) throw error;

      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      console.error("RECEIPT ERROR:", err);

      alert(
        isArabic
          ? "تعذّر فتح الإيصال."
          : "Could not open receipt."
      );
    }
  }

  function getStatusLabel(status) {
    const labels = {
      pending: isArabic ? "قيد الانتظار" : "Pending",
      confirmed: isArabic ? "تم التأكيد" : "Confirmed",
      preparing: isArabic ? "قيد التجهيز" : "Preparing",
      out_for_delivery: isArabic
        ? "في طريقه للتوصيل"
        : "Out for delivery",
      delivered: isArabic ? "تم التوصيل" : "Delivered",
      cancelled: isArabic ? "ملغي" : "Cancelled",
    };

    return labels[status] || status || "-";
  }

  function getPaymentStatusLabel(status) {
    const labels = {
      awaiting_receipt: isArabic
        ? "بانتظار الإيصال"
        : "Awaiting receipt",
      receipt_submitted: isArabic
        ? "تم إرسال الإيصال"
        : "Receipt submitted",
      under_review: isArabic
        ? "قيد المراجعة"
        : "Under review",
      paid: isArabic ? "مدفوع" : "Paid",
      rejected: isArabic ? "مرفوض" : "Rejected",
      unpaid: isArabic ? "غير مدفوع" : "Unpaid",
      pending: isArabic ? "قيد الانتظار" : "Pending",
    };

    return labels[status] || status || "-";
  }

  function getPaymentMethod(method) {
    if (method === "whish") return "Whish";

    if (method === "cod") {
      return isArabic ? "الدفع عند الاستلام" : "Cash on Delivery";
    }

    return method || "-";
  }

  function renderOrderStatusControl(order) {
    const saving = savingField === `${order.id}-status`;

    return (
      <div className="admin-order-status-control">
        <label htmlFor={`order-status-${order.id}`}>
          {isArabic ? "حالة الطلب:" : "Order Status:"}
        </label>

        <select
          id={`order-status-${order.id}`}
          value={order.status || "pending"}
          disabled={saving}
          onChange={(event) =>
            updateOrderField(order.id, "status", event.target.value)
          }
        >
          {!ORDER_STATUSES.includes(order.status) && order.status && (
            <option value={order.status}>
              {getStatusLabel(order.status)}
            </option>
          )}

          {ORDER_STATUSES.map((status) => (
            <option value={status} key={status}>
              {getStatusLabel(status)}
            </option>
          ))}
        </select>

        {saving && (
          <small>
            {isArabic ? "جاري الحفظ..." : "Saving..."}
          </small>
        )}
      </div>
    );
  }

  function renderPaymentStatusControl(order) {
    const saving = savingField === `${order.id}-payment_status`;

    return (
      <div className="admin-order-status-control">
        <label htmlFor={`payment-status-${order.id}`}>
          {isArabic ? "حالة الدفع:" : "Payment Status:"}
        </label>

        <select
          id={`payment-status-${order.id}`}
          value={order.payment_status || "unpaid"}
          disabled={saving}
          onChange={(event) =>
            updateOrderField(
              order.id,
              "payment_status",
              event.target.value
            )
          }
        >
          {!PAYMENT_STATUSES.includes(order.payment_status) &&
            order.payment_status && (
              <option value={order.payment_status}>
                {getPaymentStatusLabel(order.payment_status)}
              </option>
            )}

          {PAYMENT_STATUSES.map((status) => (
            <option value={status} key={status}>
              {getPaymentStatusLabel(status)}
            </option>
          ))}
        </select>

        {saving && (
          <small>
            {isArabic ? "جاري الحفظ..." : "Saving..."}
          </small>
        )}
      </div>
    );
  }

  function renderTrackingControls(order) {
    const draft = getTrackingDraft(order);
    const saving = savingTracking === String(order.id);

    return (
      <div className="admin-order-tracking">
        <h4>
          {isArabic
            ? "معلومات التوصيل والتتبّع"
            : "Delivery & Tracking Information"}
        </h4>

        <div className="admin-order-tracking-field">
          <label htmlFor={`delivery-date-${order.id}`}>
            {isArabic
              ? "موعد التوصيل المتوقع:"
              : "Estimated Delivery Date:"}
          </label>

          <input
            id={`delivery-date-${order.id}`}
            type="date"
            value={draft.estimated_delivery_date}
            onChange={(event) =>
              handleTrackingChange(
                order.id,
                "estimated_delivery_date",
                event.target.value
              )
            }
          />
        </div>

        <div className="admin-order-tracking-field">
          <label htmlFor={`customer-message-${order.id}`}>
            {isArabic
              ? "رسالة للزبون:"
              : "Message for Customer:"}
          </label>

          <textarea
            id={`customer-message-${order.id}`}
            rows={3}
            value={draft.customer_message}
            onChange={(event) =>
              handleTrackingChange(
                order.id,
                "customer_message",
                event.target.value
              )
            }
            placeholder={
              isArabic
                ? "مثلاً: طلبك قيد التجهيز، وسيتم توصيله قريباً."
                : "Example: Your order is being prepared and will be delivered soon."
            }
          />
        </div>

        <button
          type="button"
          className="admin-order-tracking-save"
          onClick={() => saveTrackingInfo(order)}
          disabled={saving}
        >
          {saving
            ? isArabic
              ? "جاري الحفظ..."
              : "Saving..."
            : isArabic
              ? "حفظ معلومات التتبّع"
              : "Save Tracking Information"}
        </button>

        {order.tracking_token && (
          <p className="admin-order-tracking-available">
            {isArabic
              ? "رابط التتبّع الخاص بهذا الطلب جاهز."
              : "A tracking link is available for this order."}
          </p>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="admin-orders-page">
        <p>
          {isArabic ? "جاري تحميل الطلبات..." : "Loading orders..."}
        </p>
      </div>
    );
  }

  return (
    <div className="admin-orders-page">
      <div className="admin-orders-header">
        <div>
          <h1>{isArabic ? "الطلبات" : "Orders"}</h1>

          <p>
            {isArabic
              ? "إدارة ومتابعة طلبات الزبائن"
              : "Manage and track customer orders"}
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

      {error && (
        <div className="admin-orders-error">{error}</div>
      )}

      {notice && (
        <div className="admin-orders-success">{notice}</div>
      )}

      <div className="admin-orders-count">
        {isArabic
          ? `عدد الطلبات: ${orders.length}`
          : `Total Orders: ${orders.length}`}
      </div>

      {orders.length === 0 ? (
        <div className="admin-orders-empty">
          <h3>
            {isArabic ? "لا توجد طلبات بعد" : "No Orders Yet"}
          </h3>

          <p>
            {isArabic
              ? "ستظهر طلبات الزبائن هنا."
              : "Customer orders will appear here."}
          </p>
        </div>
      ) : (
        <div className="admin-orders-list">
          {orders.map((order) => (
            <div className="admin-order-card" key={order.id}>
              {/* ORDER HEADER */}
              <div className="admin-order-top">
                <div>
                  <h3>
                    {isArabic ? "طلب رقم" : "Order"} #{order.id}
                  </h3>

                  <span>{formatDate(order.created_at)}</span>
                </div>

                <span
                  className={`admin-order-status status-${order.status || "pending"}`}
                >
                  {getStatusLabel(order.status)}
                </span>
              </div>

              {/* ORDER STATUS CONTROL */}
              <div className="admin-order-section">
                <h4>
                  {isArabic
                    ? "تحديث حالة الطلب"
                    : "Update Order Status"}
                </h4>

                {renderOrderStatusControl(order)}
              </div>

              {/* TRACKING INFORMATION */}
              <div className="admin-order-section">
                {renderTrackingControls(order)}
              </div>

              {/* CUSTOMER INFORMATION */}
              <div className="admin-order-section">
                <h4>
                  {isArabic ? "معلومات الزبون" : "Customer Information"}
                </h4>

                <p>
                  <strong>{isArabic ? "الاسم:" : "Name:"}</strong>{" "}
                  {order.customer_name}
                </p>

                <p>
                  <strong>{isArabic ? "رقم الهاتف:" : "Phone:"}</strong>{" "}
                  {order.customer_phone}
                </p>

                <p>
                  <strong>{isArabic ? "المدينة:" : "City:"}</strong>{" "}
                  {order.city || "-"}
                </p>

                <p>
                  <strong>{isArabic ? "العنوان:" : "Address:"}</strong>{" "}
                  {order.delivery_address || "-"}
                </p>

                {order.customer_notes && (
                  <p>
                    <strong>{isArabic ? "ملاحظات:" : "Notes:"}</strong>{" "}
                    {order.customer_notes}
                  </p>
                )}
              </div>

              {/* ORDER ITEMS */}
              <div className="admin-order-section">
                <h4>
                  {isArabic ? "المنتجات المطلوبة" : "Ordered Products"}
                </h4>

                <div className="admin-order-items">
                  {(order.order_items || []).map((item) => (
                    <div className="admin-order-item" key={item.id}>
                      {item.product_image ? (
                        <img
                          src={item.product_image}
                          alt={item.product_name}
                        />
                      ) : (
                        <div className="admin-order-no-image">
                          {isArabic ? "لا توجد صورة" : "No Image"}
                        </div>
                      )}

                      <div className="admin-order-item-info">
                        <h5>{item.product_name}</h5>

                        <p>
                          {formatPrice(item.price, order.currency)}
                        </p>

                        <span>
                          {isArabic ? "الكمية:" : "Quantity:"}{" "}
                          {item.quantity}
                        </span>

                        {renderVariantOptions(item)}
                      </div>

                      <strong>
                        {formatPrice(
                          Number(item.price) * Number(item.quantity),
                          order.currency
                        )}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* PAYMENT INFORMATION */}
              <div className="admin-order-section">
                <h4>
                  {isArabic ? "معلومات الدفع" : "Payment Information"}
                </h4>

                <p>
                  <strong>
                    {isArabic ? "طريقة الدفع:" : "Payment Method:"}
                  </strong>{" "}
                  {getPaymentMethod(order.payment_method)}
                </p>

                {renderPaymentStatusControl(order)}

                {order.payment_method === "whish" && (
                  <div className="admin-order-receipt">
                    {order.receipt_path ? (
                      <button
                        type="button"
                        onClick={() => openReceipt(order.receipt_path)}
                      >
                        {isArabic
                          ? "عرض إيصال Whish"
                          : "View Whish Receipt"}
                      </button>
                    ) : (
                      <span>
                        {isArabic
                          ? "لم يتم إرسال الإيصال بعد"
                          : "Receipt not submitted yet"}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* TOTAL */}
              <div className="admin-order-total">
                <span>{isArabic ? "المجموع" : "Total"}</span>

                <strong>
                  {formatPrice(order.total, order.currency)}
                </strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminOrders;
