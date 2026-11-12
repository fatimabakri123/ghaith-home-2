
import { Link } from "react-router-dom";
import { useLanguage } from "../context/useLanguage";
import { useCart } from "../context/useCart";

function Cart() {
  const { language } = useLanguage();

  const {
    cart,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    cartTotal,
  } = useCart();

  const isArabic = language === "ar";
  const hasUnavailableVariants = cart.some(
  (item) =>
    item.variant_id &&
    Number(item.stock ?? 0) < Number(item.quantity)
);

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(Number(price) || 0);

  return (
    <main className="cart-page">
      <div className="cart-header">
        <h1>
          {isArabic ? "سلة التسوق" : "Shopping Cart"}
        </h1>

        <p>
          {isArabic
            ? "راجعي المنتجات التي أضفتِها إلى سلتك."
            : "Review the products you added to your cart."}
        </p>
      </div>

      {cart.length === 0 ? (
        <div className="empty-cart">
          <span>🛒</span>

          <h2>
            {isArabic ? "سلتك فارغة" : "Your cart is empty"}
          </h2>

          <p>
            {isArabic
              ? "ابدئي بإضافة المنتجات التي تحتاجينها."
              : "Start adding products you need for your home."}
          </p>

          <Link to="/categories" className="continue-shopping">
            {isArabic ? "تصفحي الأقسام" : "Explore Categories"}
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="cart-items">
            {cart.map((item) => {
              const itemKey =
                item.cartItemId ||
                `${item.id}::${item.variant_id || "default"}`;

              const options = item.variant_options || [];

              const isAtStockLimit =
                item.stock !== null &&
                item.stock !== undefined &&
                item.quantity >= Number(item.stock);

              return (
                <div className="cart-item" key={itemKey}>
                  <img
                    src={item.image_url}
                    alt={
                      isArabic ? item.name_ar : item.name_en
                    }
                  />

                  <div className="cart-item-info">
                    <h3>
                      {isArabic ? item.name_ar : item.name_en}
                    </h3>

                    <p>{formatPrice(item.price)}</p>

                    {/* SELECTED VARIANT OPTIONS */}
                    {options.length > 0 && (
                      <div className="cart-item-variants">
                        {options.map((option, index) => (
                          <p key={`${itemKey}-${index}`}>
                            <strong>
                              {isArabic
                                ? option.attribute_name_ar
                                : option.attribute_name_en}
                              :
                            </strong>{" "}
                            {isArabic
                              ? option.value_ar
                              : option.value_en}
                          </p>
                        ))}
                      </div>
                    )}

                    {/* SKU */}
                    {item.variant_sku && (
                      <p className="cart-item-sku">
                        SKU: {item.variant_sku}
                      </p>
                    )}

                    {/* QUANTITY */}
                    <div className="cart-quantity">
                      <button
                        type="button"
                        onClick={() =>
                          decreaseQuantity(itemKey)
                        }
                        disabled={item.quantity <= 1}
                        aria-label={
                          isArabic
                            ? "تقليل الكمية"
                            : "Decrease quantity"
                        }
                      >
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        onClick={() =>
                          increaseQuantity(itemKey)
                        }
                        disabled={isAtStockLimit}
                        aria-label={
                          isArabic
                            ? "زيادة الكمية"
                            : "Increase quantity"
                        }
                      >
                        +
                      </button>
                    </div>

                    {/* STOCK INFORMATION */}
                    {item.variant_id &&
                      item.stock !== null &&
                      item.stock !== undefined && (
                        <p className="cart-item-stock">
                          {isArabic
                            ? `المتوفر: ${item.stock} قطعة`
                            : `${item.stock} available in stock`}
                        </p>
                      )}

                    {isAtStockLimit && (
                      <p className="cart-stock-warning">
                        {isArabic
                          ? "وصلتِ إلى الكمية المتوفرة."
                          : "Maximum available quantity reached."}
                      </p>
                    )}
                  </div>

                  {/* ITEM ACTIONS */}
                  <div className="cart-item-actions">
                    <strong>
                      {formatPrice(
                        Number(item.price) * item.quantity
                      )}
                    </strong>

                    <button
                      type="button"
                      className="remove-cart-item"
                      onClick={() => removeFromCart(itemKey)}
                    >
                      {isArabic ? "حذف" : "Remove"}
                    </button>
                  </div>
                </div>
              );
            })}
          </section>

          {/* ORDER SUMMARY */}
          <aside className="cart-summary">
            <h2>
              {isArabic ? "ملخص الطلب" : "Order Summary"}
            </h2>

            <div className="cart-summary-row">
              <span>
                {isArabic ? "عدد المنتجات" : "Items"}
              </span>

              <span>
                {cart.reduce(
                  (total, item) =>
                    total + Number(item.quantity || 0),
                  0
                )}
              </span>
            </div>

            <div className="cart-summary-row cart-total">
              <span>
                {isArabic ? "المجموع" : "Total"}
              </span>

              <strong>{formatPrice(cartTotal)}</strong>
            </div>
{hasUnavailableVariants ? (
  <p className="cart-checkout-warning">
    {isArabic
      ? "بعض الخيارات لم تعد متوفرة بالكمية المطلوبة. يرجى تعديل السلة."
      : "Some selected variants are no longer available. Please update your cart."}
  </p>
) : (
  <Link to="/checkout" className="checkout-button">
    {isArabic ? "متابعة إلى الدفع" : "Proceed to Checkout"}
  </Link>
)}

            <Link
              to="/categories"
              className="continue-shopping"
            >
              {isArabic ? "متابعة التسوق" : "Continue Shopping"}
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}

export default Cart;
