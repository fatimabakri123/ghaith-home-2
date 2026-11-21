
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/useLanguage";
import { useBridalList } from "../context/BridalListContext";
import { useCart } from "../context/useCart";
import { supabase } from "../lib/supabase";
import "./navbar.css";

function Navbar() {
  const { list } = useBridalList();
  const { language, toggleLanguage, t } = useLanguage();
  const { cartCount } = useCart();

  const [menuOpen, setMenuOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [mobileContactOpen, setMobileContactOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const contactRef = useRef(null);

  // CHECK IF CURRENT USER IS ADMIN
  useEffect(() => {
    let cancelled = false;

    async function checkAdmin() {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          if (!cancelled) setIsAdmin(false);
          return;
        }

        const { data: profile, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

        if (!cancelled) {
          setIsAdmin(!error && profile?.role === "admin");
        }
      } catch (error) {
        console.error("NAVBAR ADMIN CHECK ERROR:", error);

        if (!cancelled) {
          setIsAdmin(false);
        }
      }
    }

    checkAdmin();

    // LISTEN FOR LOGIN AND LOGOUT
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setIsAdmin(false);
      } else {
        // Run after the auth callback finishes
        Promise.resolve().then(() => {
          checkAdmin();
        });
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  function closeMenu() {
    setMenuOpen(false);
    setContactOpen(false);
    setMobileContactOpen(false);
  }

  function toggleContact() {
    setContactOpen((prev) => !prev);
  }

  // CLOSE CONTACT DROPDOWN WHEN CLICKING OUTSIDE
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        contactRef.current &&
        !contactRef.current.contains(event.target)
      ) {
        setContactOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // CLOSE MENU WHEN ESCAPE IS PRESSED
  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setContactOpen(false);
        setMobileContactOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // PREVENT BODY SCROLL WHEN MOBILE MENU IS OPEN
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <nav
      className={`navbar ${menuOpen ? "menu-is-open" : ""}`}
      dir={language === "ar" ? "rtl" : "ltr"}
    >
      <div className="navbar-container">

        {/* LOGO */}
        <Link
          to="/home"
          className="logo"
          onClick={closeMenu}
        >
          <img
            src="/image/logo.png"
            alt="Ghaith Home"
            className="logo-image"
          />
        </Link>

        {/* DESKTOP NAVIGATION */}
        <div className="nav-links">

          {/* OWNER DASHBOARD - ADMIN ONLY */}
          {isAdmin && (
            <Link
              to="/admin"
              className="owner-dashboard-link"
              onClick={closeMenu}
            >
              {language === "ar"
                ? "لوحة المالك"
                : "Owner Dashboard"}
            </Link>
          )}

          {/* MY ORDERS */}
          <Link to="/my-orders" onClick={closeMenu}>
            {language === "ar" ? "طلباتي" : "My Orders"}
          </Link>

          {/* HOME */}
          <Link to="/home" onClick={closeMenu}>
            {t.nav.home}
          </Link>

          {/* CATEGORIES */}
          <Link to="/categories" onClick={closeMenu}>
            {t.nav.categories}
          </Link>

          {/* CHECKLIST */}
          <Link to="/checklist" onClick={closeMenu}>
            {t.nav.checklist}

            {list.length > 0 && (
              <span className="desktop-list-count">
                {list.length}
              </span>
            )}
          </Link>

          {/* DESKTOP CONTACT */}
          <div
            className="contact-wrapper"
            ref={contactRef}
          >
            <button
              type="button"
              className={`contact-btn ${
                contactOpen ? "active" : ""
              }`}
              onClick={toggleContact}
            >
              <span>Contact Us</span>

              <span
                className={`contact-chevron ${
                  contactOpen ? "rotate" : ""
                }`}
              >
                ↓
              </span>
            </button>

            {contactOpen && (
              <div className="contact-dropdown">

                <div className="contact-dropdown-header">
                  <span className="contact-small-label">
                    GET IN TOUCH
                  </span>

                  <span className="contact-title">
                    We'd love to hear from you.
                  </span>
                </div>

                {/* INSTAGRAM */}
                <a
                  href="https://www.instagram.com/ghaith._.home/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-option"
                  onClick={() => setContactOpen(false)}
                >
                  <span className="contact-option-icon">
                    ◎
                  </span>

                  <span className="contact-option-content">
                    <strong>Instagram</strong>
                    <small>@ghaith._.home</small>
                  </span>

                  <span className="contact-option-arrow">
                    ↗
                  </span>
                </a>

                {/* WHATSAPP */}
                <a
                  href="https://wa.me/96171523197"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-option"
                  onClick={() => setContactOpen(false)}
                >
                  <span className="contact-option-icon">
                    ◌
                  </span>

                  <span className="contact-option-content">
                    <strong>WhatsApp</strong>
                    <small>+961 71 523 197</small>
                  </span>

                  <span className="contact-option-arrow">
                    ↗
                  </span>
                </a>

              </div>
            )}
          </div>
        </div>

        {/* RIGHT ACTIONS */}
        <div className="nav-actions">

          {/* LANGUAGE */}
          <button
            type="button"
            className="language-btn"
            onClick={toggleLanguage}
          >
            <span className="language-symbol">
              ◎
            </span>

            <span>
              {language === "en" ? "العربية" : "English"}
            </span>
          </button>

          {/* SHOPPING CART */}
          <Link
            to="/cart"
            className="shopping-cart-btn"
            onClick={closeMenu}
            aria-label="Shopping Cart"
          >
            <span className="shopping-cart-icon">
              🛒
            </span>

            {cartCount > 0 && (
              <span className="shopping-cart-count">
                {cartCount}
              </span>
            )}
          </Link>

          {/* BRIDAL LIST */}
          <Link
            to="/checklist"
            className="cart-btn"
            onClick={closeMenu}
            aria-label="Bridal list"
          >
            <span className="cart-icon">
              ♡
            </span>

            {list.length > 0 && (
              <span className="cart-count">
                {list.length}
              </span>
            )}
          </Link>

          {/* MOBILE MENU BUTTON */}
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => {
              setMenuOpen((prev) => !prev);
              setContactOpen(false);
            }}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            <span
              className={
                menuOpen
                  ? "menu-icon close-icon"
                  : "menu-icon"
              }
            >
              {menuOpen ? "×" : "☰"}
            </span>
          </button>

        </div>
      </div>

      {/* MOBILE MENU */}
      <div
        className={`mobile-menu ${
          menuOpen ? "open" : ""
        }`}
      >

        {/* OWNER DASHBOARD - ADMIN ONLY */}
        {isAdmin && (
          <Link to="/admin" onClick={closeMenu}>
            <span>
              {language === "ar"
                ? "لوحة المالك"
                : "Owner Dashboard"}
            </span>

            <span className="mobile-arrow">→</span>
          </Link>
        )}

        {/* MY ORDERS */}
        <Link to="/my-orders" onClick={closeMenu}>
          <span>
            {language === "ar" ? "طلباتي" : "My Orders"}
          </span>

          <span className="mobile-arrow">→</span>
        </Link>

        {/* HOME */}
        <Link to="/home" onClick={closeMenu}>
          <span>{t.nav.home}</span>
          <span className="mobile-arrow">→</span>
        </Link>

        {/* CATEGORIES */}
        <Link to="/categories" onClick={closeMenu}>
          <span>{t.nav.categories}</span>
          <span className="mobile-arrow">→</span>
        </Link>

        {/* CHECKLIST */}
        <Link to="/checklist" onClick={closeMenu}>
          <span className="mobile-checklist-name">
            {t.nav.checklist}

            {list.length > 0 && (
              <span className="mobile-list-count">
                {list.length}
              </span>
            )}
          </span>

          <span className="mobile-arrow">→</span>
        </Link>

        {/* MOBILE SHOPPING CART */}
        <Link
          to="/cart"
          className="mobile-cart-link"
          onClick={closeMenu}
        >
          <span>
            {language === "ar"
              ? "سلة التسوق"
              : "Shopping Cart"}

            {cartCount > 0 && (
              <span className="mobile-cart-count">
                {cartCount}
              </span>
            )}
          </span>

          <span className="mobile-arrow">→</span>
        </Link>

        {/* MOBILE CONTACT */}
        <div className="mobile-contact-section">

          <button
            type="button"
            className="mobile-contact-btn"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setMobileContactOpen((prev) => !prev);
            }}
          >
            <span>Contact Us</span>

            <span className="mobile-contact-chevron">
              {mobileContactOpen ? "↑" : "↓"}
            </span>
          </button>

          {mobileContactOpen && (
            <div className="mobile-contact-options">

              {/* INSTAGRAM */}
              <a
                href="https://www.instagram.com/ghaith._.home/"
                target="_blank"
                rel="noopener noreferrer"
                className="mobile-contact-option"
                onClick={closeMenu}
              >
                <span className="mobile-contact-icon">
                  ◎
                </span>

                <span className="mobile-contact-name">
                  Instagram
                </span>

                <span className="mobile-contact-arrow">
                  ↗
                </span>
              </a>

              {/* WHATSAPP */}
              <a
                href="https://wa.me/96171523197"
                target="_blank"
                rel="noopener noreferrer"
                className="mobile-contact-option"
                onClick={closeMenu}
              >
                <span className="mobile-contact-icon">
                  ◌
                </span>

                <span className="mobile-contact-name">
                  WhatsApp
                </span>

                <span className="mobile-contact-arrow">
                  ↗
                </span>
              </a>

            </div>
          )}

        </div>

        {/* MOBILE LANGUAGE */}
        <button
          type="button"
          className="mobile-language-btn"
          onClick={() => {
            toggleLanguage();
            closeMenu();
          }}
        >
          <span>
            {language === "en" ? "العربية" : "English"}
          </span>

          <span>◎</span>
        </button>

      </div>
    </nav>
  );
}

export default Navbar;
