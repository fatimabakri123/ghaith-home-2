
import { useEffect, useState } from "react";
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { supabase } from "../lib/supabase";
import { useLanguage } from "../context/useLanguage";

import "./AdminLayout.css";

function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const { language, toggleLanguage } = useLanguage();
  const isArabic = language === "ar";

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(true);
  const [notificationError, setNotificationError] = useState("");

  const translations = {
    en: {
      mainMenu: "MAIN MENU",
      storeManagement: "STORE MANAGEMENT",
      preferences: "PREFERENCES",
      overview: "Overview",
      analytics: "Analytics",
      products: "Products",
      addProduct: "Add Product",
      categories: "Categories",
      orders: "Orders",
      customers: "Customers",
      inventory: "Inventory",
      offers: "Offers & Discounts",
      bridalLists: "Bridal Lists",
      settings: "Settings",
      soon: "Soon",
      comingSoon: "Coming soon",
      storeOwner: "Store Owner",
      logout: "Logout",
      breadcrumb: "GHAITH HOME / ADMIN",
      notifications: "Notifications",
      unread: "unread",
      markAllRead: "Mark all read",
      loading: "Loading notifications...",
      noOrders: "No orders yet",
      newOrder: "New Order Received!",
      customer: "Customer",
      total: "Total",
      couldNotLoad: "Could not load notifications.",
      storeAdmin: "Store Admin",
      openMenu: "Open menu",
      notificationLabel: "Notifications",
    },
    ar: {
      mainMenu: "القائمة الرئيسية",
      storeManagement: "إدارة المتجر",
      preferences: "التفضيلات",
      overview: "نظرة عامة",
      analytics: "التحليلات",
      products: "المنتجات",
      addProduct: "إضافة منتج",
      categories: "الفئات",
      orders: "الطلبات",
      customers: "العملاء",
      inventory: "المخزون",
      offers: "العروض والخصومات",
      bridalLists: "قوائم العرائس",
      settings: "الإعدادات",
      soon: "قريباً",
      comingSoon: "قريباً",
      storeOwner: "صاحب المتجر",
      logout: "تسجيل الخروج",
      breadcrumb: "غيث هوم / لوحة التحكم",
      notifications: "الإشعارات",
      unread: "غير مقروء",
      markAllRead: "تحديد الكل كمقروء",
      loading: "جاري تحميل الإشعارات...",
      noOrders: "لا توجد طلبات حتى الآن",
      newOrder: "تم استلام طلب جديد!",
      customer: "العميل",
      total: "المجموع",
      couldNotLoad: "تعذّر تحميل الإشعارات.",
      storeAdmin: "إدارة المتجر",
      openMenu: "فتح القائمة",
      notificationLabel: "الإشعارات",
    },
  };

  const t = translations[language] || translations.en;

  const menuSections = [
    {
      title: t.mainMenu,
      items: [
        {
          label: t.overview,
          path: "/admin",
          icon: "🏠",
          end: true,
        },
        {
  label: isArabic ? "عرض المتجر" : "View Store",
  path: "/home",
  icon: "🏡",
},
       {
  label: t.analytics,
  path: "/admin/analytics",
  icon: "📊",
},
      ],
    },
    {
      title: t.storeManagement,
      items: [
        {
          label: t.products,
          path: "/admin/products",
          icon: "🛍️",
        },
        {
          label: t.addProduct,
          path: "/admin/products/add",
          icon: "➕",
        },
        {
          label: t.categories,
          path: "/admin/categories",
          icon: "🗂️",
        },
        {
          label: t.orders,
          path: "/admin/orders",
          icon: "📦",
        },
        {
          label: t.customers,
          path: "/admin/customers",
          icon: "👥",
          disabled: true,
        },
        {
          label: t.inventory,
          path: "/admin/inventory",
          icon: "🏷️",
          disabled: true,
        },
        {
          label: t.offers,
          path: "/admin/offers",
          icon: "🎁",
          disabled: true,
        },
        {
          label: t.bridalLists,
          path: "/admin/bridal-lists",
          icon: "💍",
          disabled: true,
        },
      ],
    },
    {
      title: t.preferences,
      items: [
        {
          label: t.settings,
          path: "/admin/settings",
          icon: "⚙️",
          disabled: true,
        },
      ],
    },
  ];

  const allMenuItems = menuSections.flatMap(
    (section) => section.items
  );

  const currentPage =
    allMenuItems.find(
      (item) => item.path === location.pathname
    )?.label ||
    allMenuItems.find(
      (item) =>
        item.path !== "/admin" &&
        location.pathname.startsWith(item.path + "/")
    )?.label ||
    t.overview;

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  useEffect(() => {
    let isMounted = true;

    const fetchNotifications = async () => {
      const { data, error } = await supabase
        .from("admin_notifications")
        .select(`
          id,
          order_id,
          is_read,
          created_at,
          orders (
            id,
            customer_name,
            total,
            currency,
            created_at
          )
        `)
        .order("created_at", { ascending: false });

      if (!isMounted) return;

      if (error) {
        console.error("Loading notifications error:", error);
        setNotificationError(t.couldNotLoad);
      } else {
        setNotifications(data || []);
        setNotificationError("");
      }

      setLoadingNotifications(false);
    };

    fetchNotifications();

    const channel = supabase
      .channel("admin-notifications-channel")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "admin_notifications",
        },
        fetchNotifications
      )
      .subscribe((status, error) => {
        console.log("Notification subscription:", status);

        if (error) {
          console.error("Realtime error:", error);
        }
      });

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [language]);

  async function logout() {
    await supabase.auth.signOut();
    navigate("/admin/login");
  }

  async function openNotification(notification) {
    if (!notification.is_read) {
      const { error } = await supabase
        .from("admin_notifications")
        .update({ is_read: true })
        .eq("id", notification.id);

      if (error) {
        console.error("Mark notification as read error:", error);
      } else {
        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id
              ? { ...item, is_read: true }
              : item
          )
        );
      }
    }

    setShowNotifications(false);
    navigate("/admin/orders");
  }

  async function markAllAsRead() {
    const { error } = await supabase
      .from("admin_notifications")
      .update({ is_read: true })
      .eq("is_read", false);

    if (error) {
      console.error("Mark all as read error:", error);
      return;
    }

    setNotifications((current) =>
      current.map((item) => ({
        ...item,
        is_read: true,
      }))
    );
  }

  function formatTime(date) {
    if (!date) return "";

    return new Date(date).toLocaleString(
      isArabic ? "ar-LB" : "en-US",
      {
        dateStyle: "short",
        timeStyle: "short",
      }
    );
  }

  return (
    <div
      className="admin-layout"
      dir={isArabic ? "rtl" : "ltr"}
    >
      {sidebarOpen && (
        <div
          className="admin-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`admin-sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <div className="admin-brand">
          <div className="admin-brand-logo">GH</div>

          <div>
            <h2>GHAITH HOME</h2>
            <span>OWNER PANEL</span>
          </div>

          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
          >
            ✕
          </button>
        </div>

        <div className="sidebar-divider" />

        <nav className="admin-sidebar-nav">
          {menuSections.map((section) => (
            <div
              className="sidebar-section"
              key={section.title}
            >
              <p className="sidebar-section-title">
                {section.title}
              </p>

              {section.items.map((item) =>
                item.disabled ? (
                  <div
                    key={item.path}
                    className="sidebar-link sidebar-disabled"
                    title={t.comingSoon}
                  >
                    <span className="sidebar-link-icon">
                      {item.icon}
                    </span>

                    <span>{item.label}</span>

                    <span className="coming-soon">
                      {t.soon}
                    </span>
                  </div>
                ) : (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `sidebar-link ${isActive ? "active" : ""}`
                    }
                  >
                    <span className="sidebar-link-icon">
                      {item.icon}
                    </span>

                    <span>{item.label}</span>
                  </NavLink>
                )
              )}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-owner-card">
            <div className="owner-avatar">GH</div>

            <div>
              <strong>{t.storeOwner}</strong>
              <span>GHAITH HOME</span>
            </div>
          </div>

          <button
            className="sidebar-logout"
            onClick={logout}
          >
            <span>↪</span>
            {t.logout}
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label={t.openMenu}
            >
              ☰
            </button>

            <div>
              <p className="topbar-breadcrumb">
                {t.breadcrumb}
              </p>

              <h1>{currentPage}</h1>
            </div>
          </div>

          <div className="topbar-actions">
            {/* Language Switch */}
            <button
              type="button"
              className="admin-language-btn"
              onClick={toggleLanguage}
              aria-label={
                isArabic ? "Switch to English" : "التبديل إلى العربية"
              }
            >
              <span>🌐</span>
              {isArabic ? "English" : "العربية"}
            </button>

            {/* Notifications */}
            <div className="notification-wrapper">
              <button
                className="notification-bell"
                onClick={() =>
                  setShowNotifications((current) => !current)
                }
                aria-label={t.notificationLabel}
              >
                🔔

                {unreadCount > 0 && (
                  <span className="notification-badge">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-dropdown-header">
                    <div>
                      <h3>{t.notifications}</h3>
                      <span>
                        {unreadCount} {t.unread}
                      </span>
                    </div>

                    {unreadCount > 0 && (
                      <button
                        className="mark-read-button"
                        onClick={markAllAsRead}
                      >
                        {t.markAllRead}
                      </button>
                    )}
                  </div>

                  {loadingNotifications ? (
                    <div className="notifications-empty">
                      <p>{t.loading}</p>
                    </div>
                  ) : notificationError ? (
                    <div className="notifications-empty">
                      <p>{notificationError}</p>
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="notifications-empty">
                      <span>🔔</span>
                      <p>{t.noOrders}</p>
                    </div>
                  ) : (
                    <div className="notifications-list">
                      {notifications.map((notification) => {
                        const order = notification.orders;

                        return (
                          <button
                            key={notification.id}
                            className={`notification-item ${
                              notification.is_read
                                ? "is-read"
                                : "is-unread"
                            }`}
                            onClick={() =>
                              openNotification(notification)
                            }
                          >
                            <span className="notification-icon">
                              📦
                            </span>

                            <span className="notification-content">
                              <strong>{t.newOrder}</strong>

                              <span>
                                {isArabic ? "الطلب رقم" : "Order #"}
                                {notification.order_id}
                              </span>

                              <span>
                                {t.customer}:{" "}
                                {order?.customer_name || t.customer}
                              </span>

                              {order?.total != null && (
                                <span>
                                  {t.total}: {order.currency || "USD"}{" "}
                                  {Number(order.total).toFixed(2)}
                                </span>
                              )}

                              <small>
                                {formatTime(notification.created_at)}
                              </small>
                            </span>

                            {!notification.is_read && (
                              <span className="notification-dot" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              
            </div>

            <div className="topbar-store-label">
              <span className="store-status-dot" />
              {t.storeAdmin}
            </div>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
