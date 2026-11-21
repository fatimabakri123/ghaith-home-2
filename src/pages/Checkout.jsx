
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "../context/useLanguage";
import { useCart } from "../context/useCart";
import { supabase } from "../lib/supabase";

const ORDERS_STORAGE_KEY = "ghaith-home-orders";

// Save the order on the customer's current device.
function saveOrderForDevice(order) {
  try {
    const existingOrders = JSON.parse(
      localStorage.getItem(ORDERS_STORAGE_KEY) || "[]"
    );

    const orders = Array.isArray(existingOrders)
      ? existingOrders
      : [];

    const alreadySaved = orders.some(
      (item) => item.trackingToken === order.trackingToken
    );

    if (alreadySaved) return;

    orders.unshift(order);

    localStorage.setItem(
      ORDERS_STORAGE_KEY,
      JSON.stringify(orders)
    );
  } catch (error) {
    console.error("Could not save order locally:", error);
  }
}

function Checkout() {
  const location = useLocation();

  const { language } = useLanguage();
  const { cartItems, cartTotal, clearCart } = useCart();

  const isArabic = language === "ar";

  // Direct purchase item sent from ProductDetails using Buy Now.
  const buyNowItem = location.state?.buyNowItem || null;

  // If Buy Now was used, checkout only that product.
  // Otherwise, checkout the normal cart.
  const checkoutItems = buyNowItem
    ? [buyNowItem]
    : cartItems;

  // Calculate the direct purchase total separately.
  const checkoutTotal = buyNowItem
    ? Number(
        buyNowItem.selectedVariant?.price ??
        buyNowItem.price ??
        0
      ) * (buyNowItem.quantity || 1)
    : cartTotal;

  const [formData, setFormData] = useState({
    customerName: "",
    customerPhone: "",
    deliveryAddress: "",
    city: "",
    notes: "",
    paymentMethod: "whish",
  });

  const [receiptFile, setReceiptFile] = useState(null);
  const [pendingReceipt, setPendingReceipt] = useState(null);
  const [trackingToken, setTrackingToken] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const text = {
    title: isArabic ? "إتمام الطلب" : "Checkout",
    name: isArabic ? "الاسم الكامل" : "Full Name",
    phone: isArabic ? "رقم الهاتف" : "Phone Number",
    address: isArabic ? "عنوان التوصيل" : "Delivery Address",
    city: isArabic ? "المدينة" : "City",
    notes: isArabic
      ? "ملاحظات إضافية (اختياري)"
      : "Additional Notes (Optional)",
    payment: isArabic ? "طريقة الدفع" : "Payment Method",
    whish: isArabic ? "تحويل Whish" : "Whish Transfer",
    cod: isArabic ? "الدفع عند الاستلام" : "Cash on Delivery",
    receipt: isArabic ? "إرفاق إيصال التحويل" : "Upload Payment Receipt",
    total: isArabic ? "المجموع" : "Total",
    submit: isArabic ? "تأكيد الطلب" : "Place Order",
    uploading: isArabic ? "جاري إرسال الطلب..." : "Submitting Order...",
    empty: isArabic ? "السلة فارغة" : "Your cart is empty",
    back: isArabic ? "العودة إلى السلة" : "Back to Cart",
    receiptHelp: isArabic
      ? "الصيغ المقبولة: JPG, PNG, WEBP, PDF — الحد الأقصى 5MB"
      : "Accepted: JPG, PNG, WEBP, PDF — Maximum 5MB",
    orderCreated: isArabic
      ? "تم إنشاء طلبك، لكن لم يتم إرسال الإيصال بعد. يمكنك المحاولة مجدداً."
      : "Your order was created, but the receipt was not submitted. You can retry.",
    success: isArabic
      ? "تم تأكيد طلبك بنجاح!"
      : "Your order was placed successfully!",
    receiptSuccess: isArabic
      ? "تم إرسال الطلب والإيصال بنجاح!"
      : "Your order and receipt were submitted successfully!",
    retry: isArabic ? "إعادة إرسال الإيصال" : "Retry Receipt Upload",
    trackOrder: isArabic ? "تتبّع طلبك" : "Track My Order",
    trackHelp: isArabic
      ? "يمكنك متابعة حالة طلبك وتفاصيل التوصيل من هنا."
      : "You can follow your order status and delivery updates here.",
    home: isArabic ? "العودة للرئيسية" : "Back to Home",
  };

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];

    setError("");
    setReceiptFile(null);

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError(
        isArabic
          ? "نوع الملف غير مقبول. اختاري صورة أو PDF."
          : "Invalid file type. Please select an image or PDF."
      );

      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError(
        isArabic
          ? "حجم الملف يجب ألا يتجاوز 5MB."
          : "File size must not exceed 5MB."
      );

      event.target.value = "";
      return;
    }

    setReceiptFile(file);
  }

  function getFileExtension(file) {
    const extension = file.name.split(".").pop()?.toLowerCase();

    const allowedExtensions = ["jpg", "jpeg", "png", "webp", "pdf"];

    if (!allowedExtensions.includes(extension)) {
      throw new Error("Invalid receipt file extension.");
    }

    return extension;
  }

  async function uploadReceipt(
    orderId,
    token,
    file,
    existingPath = null
  ) {
    let filePath = existingPath;

    if (!filePath) {
      const extension = getFileExtension(file);

      filePath = `${orderId}/${token}/receipt.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("whish-receipts")
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      setPendingReceipt((previous) => ({
        ...previous,
        uploadedPath: filePath,
      }));
    }

    const { data, error: receiptError } = await supabase.rpc(
      "submit_order_receipt",
      {
        p_order_id: orderId,
        p_token: token,
        p_file_path: filePath,
      }
    );

    if (receiptError) {
      throw receiptError;
    }

    if (data !== true) {
      throw new Error("Receipt submission was not confirmed.");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (checkoutItems.length === 0) {
      setError(text.empty);
      return;
    }

    if (formData.paymentMethod === "whish" && !receiptFile) {
      setError(
        isArabic
          ? "يرجى إرفاق إيصال التحويل."
          : "Please upload your payment receipt."
      );
      return;
    }

    setIsSubmitting(true);

    let orderWasCreated = false;

    try {
      const items = checkoutItems.map((item) => {
        const orderItem = {
          product_id: item.id,
          quantity: item.quantity || 1,
        };

        if (item.variant_id != null) {
          orderItem.variant_id = item.variant_id;
        }

        return orderItem;
      });

      const { data, error: orderError } = await supabase.rpc(
        "create_guest_order_with_tracking",
        {
          p_customer_name: formData.customerName.trim(),
          p_customer_phone: formData.customerPhone.trim(),
          p_delivery_address: formData.deliveryAddress.trim(),
          p_city: formData.city.trim(),
          p_notes: formData.notes.trim(),
          p_payment_method: formData.paymentMethod,
          p_items: items,
        }
      );

      if (orderError) {
        throw orderError;
      }

      if (!data?.order_id) {
        throw new Error("Order ID was not returned.");
      }

      orderWasCreated = true;

      if (!data?.tracking_token) {
        throw new Error("Tracking token was not returned.");
      }

      saveOrderForDevice({
        orderId: data.order_id,
        trackingToken: data.tracking_token,
        customerName: formData.customerName.trim(),
        createdAt: new Date().toISOString(),
      });

      setTrackingToken(data.tracking_token);

      // Cash on Delivery.
      if (formData.paymentMethod === "cod") {
        // Do not clear the cart when using Buy Now.
        if (!buyNowItem) {
          clearCart();
        }

        setSuccess(text.success);
        return;
      }

      if (!data.receipt_upload_token) {
        throw new Error("Receipt upload token was not returned.");
      }

      const receiptInfo = {
        orderId: data.order_id,
        token: data.receipt_upload_token,
        trackingToken: data.tracking_token,
        uploadedPath: null,
      };

      setPendingReceipt(receiptInfo);

      await uploadReceipt(
        receiptInfo.orderId,
        receiptInfo.token,
        receiptFile
      );

      // Keep the existing cart untouched for direct purchases.
      if (!buyNowItem) {
        clearCart();
      }

      setPendingReceipt(null);
      setReceiptFile(null);
      setSuccess(text.receiptSuccess);
    } catch (err) {
      console.error("Checkout error:", err);

      if (orderWasCreated) {
        setError(text.orderCreated);
      } else {
        setError(
          err.message ||
            (isArabic
              ? "حدث خطأ أثناء إنشاء الطلب."
              : "Something went wrong while placing your order.")
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleReceiptRetry() {
    if (!pendingReceipt || !receiptFile) {
      setError(
        isArabic
          ? "اختاري ملف الإيصال أولاً."
          : "Please select your receipt file first."
      );
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      await uploadReceipt(
        pendingReceipt.orderId,
        pendingReceipt.token,
        receiptFile,
        pendingReceipt.uploadedPath
      );

      setTrackingToken(pendingReceipt.trackingToken);

      if (!buyNowItem) {
        clearCart();
      }

      setPendingReceipt(null);
      setReceiptFile(null);
      setSuccess(text.receiptSuccess);
    } catch (err) {
      console.error("Receipt retry error:", err);

      setError(
        err.message ||
          (isArabic
            ? "تعذّر إرسال الإيصال. حاولي مجدداً."
            : "Could not submit the receipt. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="checkout-page">
        <div className="checkout-success">
          <h2>{success}</h2>

          <p>
            {isArabic
              ? "شكراً لثقتك بغيث هوم."
              : "Thank you for shopping with Ghaith Home."}
          </p>

          {trackingToken && (
            <div className="checkout-tracking">
              <p>{text.trackHelp}</p>

              <Link
                to={`/track/${trackingToken}`}
                className="checkout-track-button"
              >
                {text.trackOrder}
              </Link>
            </div>
          )}

          <Link to="/home" className="checkout-home-button">
            {text.home}
          </Link>
        </div>
      </div>
    );
  }

  if (checkoutItems.length === 0 && !pendingReceipt) {
    return (
      <div className="checkout-page">
        <div className="checkout-success">
          <h2>{text.empty}</h2>

          <Link to="/categories" className="checkout-home-button">
            {text.back}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <div className="checkout-container">
        <h1>{text.title}</h1>

        {error && <div className="checkout-error">{error}</div>}

        {pendingReceipt ? (
          <div className="checkout-retry">
            <h2>{text.orderCreated}</h2>

            <label htmlFor="retry-receipt">
              {text.receipt}
            </label>

            <input
              id="retry-receipt"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              onChange={handleFileChange}
            />

            <p>{text.receiptHelp}</p>

            <button
              type="button"
              className="checkout-submit"
              onClick={handleReceiptRetry}
              disabled={isSubmitting || !receiptFile}
            >
              {isSubmitting ? text.uploading : text.retry}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="checkout-form">
            <div className="checkout-fields">
              <label>
                {text.name}

                <input
                  type="text"
                  name="customerName"
                  value={formData.customerName}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                {text.phone}

                <input
                  type="tel"
                  name="customerPhone"
                  value={formData.customerPhone}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                {text.city}

                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                {text.address}

                <textarea
                  name="deliveryAddress"
                  value={formData.deliveryAddress}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                {text.notes}

                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                />
              </label>
            </div>

            <div className="checkout-payment">
              <h2>{text.payment}</h2>

              <label className="payment-option">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="whish"
                  checked={formData.paymentMethod === "whish"}
                  onChange={handleChange}
                />

                {text.whish}
              </label>

              <label className="payment-option">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={formData.paymentMethod === "cod"}
                  onChange={handleChange}
                />

                {text.cod}
              </label>

              {formData.paymentMethod === "whish" && (
                <div className="checkout-receipt">
                  <label htmlFor="receipt-file">
                    {text.receipt}
                  </label>

                  <input
                    id="receipt-file"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    onChange={handleFileChange}
                    required
                  />

                  <p>{text.receiptHelp}</p>
                </div>
              )}
            </div>

            <div className="checkout-summary">
              <span>{text.total}</span>

              <strong>
                {new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: "USD",
                }).format(checkoutTotal)}
              </strong>
            </div>

            <button
              type="submit"
              className="checkout-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? text.uploading : text.submit}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default Checkout;
