
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import "./AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    products: 0,
    categories: 0,
    orders: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function fetchStats() {
      setLoading(true);
      setError("");

      try {
        const [
          productsResult,
          categoriesResult,
          ordersResult,
        ] = await Promise.all([
          supabase
            .from("products")
            .select("*", { count: "exact", head: true }),

          supabase
            .from("categories")
            .select("*", { count: "exact", head: true }),

          supabase
            .from("orders")
            .select("*", { count: "exact", head: true }),
        ]);

        const firstError =
          productsResult.error ||
          categoriesResult.error ||
          ordersResult.error;

        if (firstError) throw firstError;

        if (isMounted) {
          setStats({
            products: productsResult.count || 0,
            categories: categoriesResult.count || 0,
            orders: ordersResult.count || 0,
          });
        }
      } catch (err) {
        console.error("Dashboard statistics error:", err);

        if (isMounted) {
          setError("Could not load dashboard statistics.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchStats();

    return () => {
      isMounted = false;
    };
  }, []);

  const statCards = [
    {
      title: "Total Products",
      value: stats.products,
      icon: "🛍️",
      description: "Products in your store",
      path: "/admin/products",
    },
    {
      title: "Categories",
      value: stats.categories,
      icon: "🗂️",
      description: "Store categories",
      path: "/admin/categories",
    },
    {
      title: "Total Orders",
      value: stats.orders,
      icon: "📦",
      description: "Orders received",
      path: "/admin/orders",
    },
  ];

  return (
    <div className="overview-page">
      <div className="overview-welcome">
        <div>
          <span className="overview-eyebrow">
            YOUR STORE AT A GLANCE
          </span>

          <h2>Welcome Back, Owner!</h2>

          <p>
            Here's what's happening with your GHAITH HOME store today.
          </p>
        </div>

        <div className="welcome-decoration">GH</div>
      </div>

      <div className="overview-section-heading">
        <div>
          <h2>Store Overview</h2>
          <p>Monitor your store performance.</p>
        </div>
      </div>

      {error && (
        <div className="overview-error">
          {error}
        </div>
      )}

      <div className="overview-stats-grid">
        {statCards.map((card) => (
          <button
            key={card.title}
            className="overview-stat-card"
            onClick={() => navigate(card.path)}
          >
            <div className="stat-card-top">
              <div className="stat-card-icon">
                {card.icon}
              </div>

              <span className="stat-card-arrow">↗</span>
            </div>

            <p>{card.title}</p>

            <h3>
              {loading ? "..." : card.value.toLocaleString()}
            </h3>

            <span className="stat-card-description">
              {card.description}
            </span>
          </button>
        ))}
      </div>

      <div className="overview-section-heading quick-heading">
        <div>
          <h2>Quick Actions</h2>
          <p>Manage your store easily.</p>
        </div>
      </div>

      <div className="quick-actions-grid">
        <button
          className="quick-action-card"
          onClick={() => navigate("/admin/products/add")}
        >
          <span>➕</span>
          <div>
            <strong>Add New Product</strong>
            <small>Add a product to your store</small>
          </div>
          <span className="quick-action-arrow">→</span>
        </button>

        <button
          className="quick-action-card"
          onClick={() => navigate("/admin/products")}
        >
          <span>🛍️</span>
          <div>
            <strong>Manage Products</strong>
            <small>View and update your products</small>
          </div>
          <span className="quick-action-arrow">→</span>
        </button>

        <button
          className="quick-action-card"
          onClick={() => navigate("/admin/categories")}
        >
          <span>🗂️</span>
          <div>
            <strong>Manage Categories</strong>
            <small>Organize your store categories</small>
          </div>
          <span className="quick-action-arrow">→</span>
        </button>

        <button
          className="quick-action-card"
          onClick={() => navigate("/admin/orders")}
        >
          <span>📦</span>
          <div>
            <strong>View Orders</strong>
            <small>Check your customer orders</small>
          </div>
          <span className="quick-action-arrow">→</span>
        </button>
      </div>
    </div>
  );
}

export default AdminDashboard;
