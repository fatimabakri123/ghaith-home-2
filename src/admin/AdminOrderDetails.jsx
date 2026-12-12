
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useLanguage } from "../context/useLanguage";
import { supabase } from "../lib/supabase";
import "./AdminOrderDetails.css";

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

async function getOrder(orderId) {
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
    .eq("id", orderId)
    .single();

  if (error) throw error;
  return data;
}

function AdminOrderDetails({ selectedOrderId }) {
  const { orderId: routeOrderId } = useParams();
  const orderId = selectedOrderId || routeOrderId;
  const { language } = useLanguage();
  const isArabic = language === "ar";

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savingField, setSavingField] = useState("");
  const [savingTracking, setSavingTracking] = useState(false);

  const [trackingDraft, setTrackingDraft] = useState({
    estimated_delivery_date: "",
    customer_message: "",
  });

  useEffect(() => {
    let cancelled = false;

    async function loadOrder() {
      setLoading(true);
      setError("");

      try {
        const data = await getOrder(orderId);

        if (cancelled) return;

        setOrder(data);
        setTrackingDraft({
          estimated_delivery_date:
            data.estimated_delivery_date || "",
          customer_message: data.customer_message || "",
        });
      } catch (err) {
        console.error("FETCH ORDER ERROR:", err);

        if (!cancelled) {
          setError(
            isArabic
              ? "ØªØ¹Ø°Ù‘Ø± ØªØ­Ù…ÙŠÙ„ ØªÙØ§ØµÙŠÙ„ Ø§Ù„Ø·Ù„Ø¨."
              : "Could not load order details."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadOrder();

    return () => {
      cancelled = true;
    };
  }, [orderId, isArabic]);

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

  function getStatusLabel(status) {
    const labels = {
      pending: isArabic ? "Ù‚ÙŠØ¯ Ø§Ù„Ø§Ù†ØªØ¸Ø§Ø±" : "Pending",
      confirmed: isArabic ? "ØªÙ… Ø§Ù„ØªØ£ÙƒÙŠØ¯" : "Confirmed",
      preparing: isArabic ? "Ù‚ÙŠØ¯ Ø§Ù„ØªØ¬Ù‡ÙŠØ²" : "Preparing",
      out_for_delivery: isArabic
        ? "ÙÙŠ Ø·Ø±ÙŠÙ‚Ù‡ Ù„Ù„ØªÙˆØµÙŠÙ„"
        : "Out for delivery",
      delivered: isArabic ? "ØªÙ… Ø§Ù„ØªÙˆØµÙŠÙ„" : "Delivered",
      cancelled: isArabic ? "Ù…Ù„ØºÙŠ" : "Cancelled",
    };

    return labels[status] || status || "-";
  }

  function getPaymentStatusLabel(status) {
    const labels = {
      awaiting_receipt: isArabic
        ? "Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ø§Ù„Ø¥ÙŠØµØ§Ù„"
        : "Awaiting receipt",
      receipt_submitted: isArabic
        ? "ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø¥ÙŠØµØ§Ù„"
        : "Receipt submitted",
      under_review: isArabic
        ? "Ù‚ÙŠØ¯ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©"
        : "Under review",
      paid: isArabic ? "Ù…Ø¯ÙÙˆØ¹" : "Paid",
      rejected: isArabic ? "Ù…Ø±ÙÙˆØ¶" : "Rejected",
      unpaid: isArabic ? "ØºÙŠØ± Ù…Ø¯ÙÙˆØ¹" : "Unpaid",
      pending: isArabic ? "Ù‚ÙŠØ¯ Ø§Ù„Ø§Ù†ØªØ¸Ø§Ø±" : "Pending",
    };

    return labels[status] || status || "-";
  }

  function getPaymentMethod(method) {
    if (method === "whish") return "Whish";

    if (method === "cod") {
      return isArabic ? "Ø§Ù„Ø¯ÙØ¹ Ø¹Ù†Ø¯ Ø§Ù„Ø§Ø³ØªÙ„Ø§Ù…" : "Cash on Delivery";
    }

    return method || "-";
  }

  async function updateOrderField(field, value) {
    if (!order || !["status", "payment_status"].includes(field)) {
      return;
    }

    setSavingField(field);
    setError("");
    setNotice("");

    try {
      const { error } = await supabase
        .from("orders")
        .update({ [field]: value })
        .eq("id", order.id);

      if (error) throw error;

      setOrder((current) => ({
        ...current,
        [field]: value,
      }));

      setNotice(
        isArabic
          ? "ØªÙ… ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø·Ù„Ø¨ Ø¨Ù†Ø¬Ø§Ø­."
          : "Order updated successfully."
      );
    } catch (err) {
      console.error("UPDATE ORDER ERROR:", err);

      setError(
        isArabic
          ? "ÙØ´Ù„ ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø­Ø§Ù„Ø©. ØªØ£ÙƒØ¯ÙŠ Ù…Ù† ØµÙ„Ø§Ø­ÙŠØ§Øª Ø§Ù„Ø£Ø¯Ù…Ù†."
          : "Could not update the status. Check admin permissions."
      );
    } finally {
      setSavingField("");
    }
  }

  async function saveTrackingInfo() {
    if (!order) return;

    setSavingTracking(true);
    setError("");
    setNotice("");

    const updatedTracking = {
      estimated_delivery_date:
        trackingDraft.estimated_delivery_date || null,
      customer_message:
        trackingDraft.customer_message.trim() || null,
    };

    try {
      const { error } = await supabase
        .from("orders")
        .update(updatedTracking)
        .eq("id", order.id);

      if (error) throw error;

      setOrder((current) => ({
        ...current,
        ...updatedTracking,
      }));

      setNotice(
        isArabic
          ? "ØªÙ… Ø­ÙØ¸ Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„ØªÙˆØµÙŠÙ„ Ø¨Ù†Ø¬Ø§Ø­."
          : "Delivery information saved successfully."
      );
    } catch (err) {
      console.error("SAVE TRACKING ERROR:", err);

      setError(
        isArabic
          ? "ØªØ¹Ø°Ù‘Ø± Ø­ÙØ¸ Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„ØªÙˆØµÙŠÙ„."
          : "Could not save delivery information."
      );
    } finally {
      setSavingTracking(false);
    }
  }

  async function openReceipt() {
    if (!order?.receipt_path) return;

    try {
      const { data, error } = await supabase.storage
        .from("whish-receipts")
        .createSignedUrl(order.receipt_path, 60);

      if (error) throw error;

      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      console.error("RECEIPT ERROR:", err);

      alert(
        isArabic
          ? "ØªØ¹Ø°Ù‘Ø± ÙØªØ­ Ø§Ù„Ø¥ÙŠØµØ§Ù„."
          : "Could not open receipt."
      );
    }
  }

  function renderVariantOptions(item) {
    const options = Array.isArray(item.variant_options)
      ? item.variant_options
      : [];

    return (
      <div className="admin-order-variant-options">
        {options.map((option, index) => {
          const attributeName = isArabic
            ? option.attribute_name_ar || option.attribute_name_en
            : option.attribute_name_en || option.attribute_name_ar;

          const value = isArabic
            ? option.value_ar || option.value_en
            : option.value_en || option.value_ar;

          if (!attributeName && !value) return null;

          return (
            <p key={`${attributeName}-${index}`}>
              <strong>{attributeName}:</strong> {value}
            </p>
          );
        })}

        {item.variant_sku && (
          <p className="admin-order-variant-sku">
            <strong>SKU:</strong> {item.variant_sku}
          </p>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="admin-orders-page">
        <p>
          {isArabic
            ? "Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ ØªÙØ§ØµÙŠÙ„ Ø§Ù„Ø·Ù„Ø¨..."
            : "Loading order details..."}
        </p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="admin-orders-page">
        <Link to="/admin/orders" className="admin-order-back">
          â† {isArabic ? "Ø§Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ Ø§Ù„Ø·Ù„Ø¨Ø§Øª" : "Back to Orders"}
        </Link>

        <div className="admin-orders-error">
          {error ||
            (isArabic ? "Ø§Ù„Ø·Ù„Ø¨ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯." : "Order not found.")}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-orders-page">
      <Link to="/admin/orders" className="admin-order-back">
        â† {isArabic ? "Ø§Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ Ø§Ù„Ø·Ù„Ø¨Ø§Øª" : "Back to Orders"}
      </Link>

      <div className="admin-orders-header">
        <div>
          <h1>
            {isArabic ? "Ø·Ù„Ø¨ Ø±Ù‚Ù…" : "Order"} #{order.id}
          </h1>
          <p>{formatDate(order.created_at)}</p>
        </div>

        <span
          className={`admin-order-status status-${order.status || "pending"}`}
        >
          {getStatusLabel(order.status)}
        </span>
      </div>

      {error && (
        <div className="admin-orders-error">{error}</div>
      )}

      {notice && (
        <div className="admin-orders-success">{notice}</div>
      )}

      {/* ORDER STATUS */}
      <div className="admin-order-section">
        <h4>
          {isArabic ? "Ø­Ø§Ù„Ø© Ø§Ù„Ø·Ù„Ø¨" : "Order Status"}
        </h4>

        <div className="admin-order-status-control">
          <label htmlFor="order-status">
            {isArabic ? "ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø­Ø§Ù„Ø©:" : "Update Status:"}
          </label>

          <select
            id="order-status"
            value={order.status || "pending"}
            disabled={savingField === "status"}
            onChange={(event) =>
              updateOrderField("status", event.target.value)
            }
          >
            {!ORDER_STATUSES.includes(order.status) &&
              order.status && (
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

          {savingField === "status" && (
            <small>{isArabic ? "Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸..." : "Saving..."}</small>
          )}
        </div>
      </div>

      {/* CUSTOMER INFORMATION */}
      <div className="admin-order-section">
        <h4>
          {isArabic ? "Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø²Ø¨ÙˆÙ†" : "Customer Information"}
        </h4>

        <p>
          <strong>{isArabic ? "Ø§Ù„Ø§Ø³Ù…:" : "Name:"}</strong>{" "}
          {order.customer_name}
        </p>

        <p>
          <strong>{isArabic ? "Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ:" : "Phone:"}</strong>{" "}
          {order.customer_phone}
        </p>

        <p>
          <strong>{isArabic ? "Ø§Ù„Ù…Ø¯ÙŠÙ†Ø©:" : "City:"}</strong>{" "}
          {order.city || "-"}
        </p>

        <p>
          <strong>{isArabic ? "Ø§Ù„Ø¹Ù†ÙˆØ§Ù†:" : "Address:"}</strong>{" "}
          {order.delivery_address || "-"}
        </p>

        {order.customer_notes && (
          <p>
            <strong>{isArabic ? "Ù…Ù„Ø§Ø­Ø¸Ø§Øª:" : "Notes:"}</strong>{" "}
            {order.customer_notes}
          </p>
        )}
      </div>

      {/* ORDER ITEMS */}
      <div className="admin-order-section">
        <h4>
          {isArabic ? "Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø©" : "Ordered Products"}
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
                  {isArabic ? "Ù„Ø§ ØªÙˆØ¬Ø¯ ØµÙˆØ±Ø©" : "No Image"}
                </div>
              )}

              <div className="admin-order-item-info">
                <h5>{item.product_name}</h5>

                <p>{formatPrice(item.price, order.currency)}</p>

                <span>
                  {isArabic ? "Ø§Ù„ÙƒÙ…ÙŠØ©:" : "Quantity:"}{" "}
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

      {/* PAYMENT */}
      <div className="admin-order-section">
        <h4>
          {isArabic ? "Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø¯ÙØ¹" : "Payment Information"}
        </h4>

        <p>
          <strong>
            {isArabic ? "Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø¯ÙØ¹:" : "Payment Method:"}
          </strong>{" "}
          {getPaymentMethod(order.payment_method)}
        </p>

        <div className="admin-order-status-control">
          <label htmlFor="payment-status">
            {isArabic ? "Ø­Ø§Ù„Ø© Ø§Ù„Ø¯ÙØ¹:" : "Payment Status:"}
          </label>

          <select
            id="payment-status"
            value={order.payment_status || "unpaid"}
            disabled={savingField === "payment_status"}
            onChange={(event) =>
              updateOrderField("payment_status", event.target.value)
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

          {savingField === "payment_status" && (
            <small>{isArabic ? "Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸..." : "Saving..."}</small>
          )}
        </div>

        {order.payment_method === "whish" && (
          <div className="admin-order-receipt">
            {order.receipt_path ? (
              <button type="button" onClick={openReceipt}>
                {isArabic ? "Ø¹Ø±Ø¶ Ø¥ÙŠØµØ§Ù„ Whish" : "View Whish Receipt"}
              </button>
            ) : (
              <span>
                {isArabic
                  ? "Ù„Ù… ÙŠØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø¥ÙŠØµØ§Ù„ Ø¨Ø¹Ø¯"
                  : "Receipt not submitted yet"}
              </span>
            )}
          </div>
        )}
      </div>

      {/* DELIVERY & TRACKING */}
      <div className="admin-order-section">
        <div className="admin-order-tracking">
          <h4>
            {isArabic
              ? "Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„ØªÙˆØµÙŠÙ„ ÙˆØ§Ù„ØªØªØ¨Ù‘Ø¹"
              : "Delivery & Tracking Information"}
          </h4>

          <div className="admin-order-tracking-field">
            <label htmlFor="delivery-date">
              {isArabic
                ? "Ù…ÙˆØ¹Ø¯ Ø§Ù„ØªÙˆØµÙŠÙ„ Ø§Ù„Ù…ØªÙˆÙ‚Ø¹:"
                : "Estimated Delivery Date:"}
            </label>

            <input
              id="delivery-date"
              type="date"
              value={trackingDraft.estimated_delivery_date}
              onChange={(event) =>
                setTrackingDraft((previous) => ({
                  ...previous,
                  estimated_delivery_date: event.target.value,
                }))
              }
            />
          </div>

          <div className="admin-order-tracking-field">
            <label htmlFor="customer-message">
              {isArabic ? "Ø±Ø³Ø§Ù„Ø© Ù„Ù„Ø²Ø¨ÙˆÙ†:" : "Message for Customer:"}
            </label>

            <textarea
              id="customer-message"
              rows={3}
              value={trackingDraft.customer_message}
              onChange={(event) =>
                setTrackingDraft((previous) => ({
                  ...previous,
                  customer_message: event.target.value,
                }))
              }
              placeholder={
                isArabic
                  ? "Ù…Ø«Ù„Ø§Ù‹: Ø·Ù„Ø¨Ùƒ Ù‚ÙŠØ¯ Ø§Ù„ØªØ¬Ù‡ÙŠØ²ØŒ ÙˆØ³ÙŠØªÙ… ØªÙˆØµÙŠÙ„Ù‡ Ù‚Ø±ÙŠØ¨Ø§Ù‹."
                  : "Example: Your order is being prepared."
              }
            />
          </div>

          <button
            type="button"
            className="admin-order-tracking-save"
            onClick={saveTrackingInfo}
            disabled={savingTracking}
          >
            {savingTracking
              ? isArabic
                ? "Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸..."
                : "Saving..."
              : isArabic
                ? "Ø­ÙØ¸ Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„ØªØªØ¨Ù‘Ø¹"
                : "Save Tracking Information"}
          </button>

          {order.tracking_token && (
            <p className="admin-order-tracking-available">
              {isArabic
                ? "Ø±Ø§Ø¨Ø· Ø§Ù„ØªØªØ¨Ù‘Ø¹ Ø§Ù„Ø®Ø§Øµ Ø¨Ù‡Ø°Ø§ Ø§Ù„Ø·Ù„Ø¨ Ø¬Ø§Ù‡Ø²."
                : "A tracking link is available for this order."}
            </p>
          )}
        </div>
      </div>

      {/* TOTAL */}
      <div className="admin-order-total">
        <span>{isArabic ? "Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹" : "Total"}</span>
        <strong>
          {formatPrice(order.total, order.currency)}
        </strong>
      </div>
    </div>
  );
}

export default AdminOrderDetails;

