
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../context/useLanguage";
import "./TrackOrderSearch.css";

function TrackOrderSearch() {
  const { language } = useLanguage();
  const navigate = useNavigate();

  const [trackingCode, setTrackingCode] = useState("");

  const isArabic = language === "ar";

  function handleSubmit(e) {
    e.preventDefault();

    const token = trackingCode.trim();

    if (!token) return;

    navigate(`/track/${encodeURIComponent(token)}`);
  }

  return (
    <main
      className="track-search-page"
      dir={isArabic ? "rtl" : "ltr"}
    >
      <div className="track-search-card">

        <span className="track-search-label">
          GHAITH HOME
        </span>

        <h1>
          {isArabic ? "تتبّعي طلبك" : "Track Your Order"}
        </h1>

        <p>
          {isArabic
            ? "أدخلي رمز التتبع الخاص بطلبك لمعرفة آخر التحديثات."
            : "Enter your tracking code to see the latest updates about your order."}
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="tracking-code">
            {isArabic ? "رمز التتبع" : "Tracking Code"}
          </label>

          <input
            id="tracking-code"
            type="text"
            value={trackingCode}
            onChange={(e) => setTrackingCode(e.target.value)}
            placeholder={
              isArabic
                ? "أدخلي رمز التتبع هنا"
                : "Enter your tracking code"
            }
            required
          />

          <button type="submit">
            {isArabic ? "تتبّع الطلب" : "Track Order"}
          </button>
        </form>

        <small>
          {isArabic
            ? "يمكنك إيجاد رمز التتبع في رسالة تأكيد الطلب."
            : "You can find your tracking code in your order confirmation."}
        </small>

      </div>
    </main>
  );
}

export default TrackOrderSearch;
