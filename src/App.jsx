
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import { CartProvider } from "./context/CartProvider";
import { LanguageProvider } from "./context/LanguageProvider";

import MyOrders from "./pages/MyOrders";
import Navbar from "./components/Navbar";

import IntroPage from "./pages/IntroPage";
import Home from "./pages/Home";
import Categories from "./pages/Categories";
import Category from "./pages/Category";
import ProductDetails from "./pages/ProductDetails";
import Checklist from "./pages/Checklist";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import TrackOrder from "./pages/TrackOrder";
import TrackOrderSearch from "./pages/TrackOrderSearch";
import About from "./pages/About";

import AdminLogin from "./admin/AdminLogin";
import AdminDashboard from "./admin/AdminDashboard";
import AdminLayout from "./admin/AdminLayout";
import ProtectedAdminRoute from "./admin/ProtectedAdminRoute";
import AdminProducts from "./admin/AdminProducts";
import AddProduct from "./admin/AddProduct";
import AdminCategories from "./admin/AdminCategories";
import AdminOrders from "./admin/AdminOrders";
import AdminOrderDetails from "./admin/AdminOrderDetails";
import Analytics from "./admin/Analytics";
function Offers() {
  return <div>Offers</div>;
}

function AppContent() {
  const location = useLocation();

  const hideNavbar =
    location.pathname === "/" ||
    location.pathname.startsWith("/track/") ||
    location.pathname.startsWith("/admin");

  return (
    <>
      {!hideNavbar && <Navbar />}

      <Routes>
        {/* CUSTOMER WEBSITE */}

        <Route path="/" element={<IntroPage />} />

        <Route path="/home" element={<Home />} />
        <Route path="/categories" element={<Categories />} />

        <Route
          path="/category/:categoryId"
          element={<Category />}
        />

        <Route
          path="/product/:id"
          element={<ProductDetails />}
        />

        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />

        <Route path="/track/:token" element={<TrackOrder />} />
        <Route path="/track-order" element={<TrackOrderSearch />} />

        <Route path="/checklist" element={<Checklist />} />
        <Route path="/offers" element={<Offers />} />
        <Route path="/about" element={<About />} />
        <Route path="/my-orders" element={<MyOrders />} />

        {/* ADMIN LOGIN */}

        <Route
          path="/admin/login"
          element={<AdminLogin />}
        />

        {/* PROTECTED ADMIN PANEL */}

        <Route
          path="/admin"
          element={
            <ProtectedAdminRoute>
              <AdminLayout />
            </ProtectedAdminRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
<Route
  path="analytics"
  element={<Analytics />}
/>
          <Route
            path="products"
            element={<AdminProducts />}
          />

          <Route
            path="products/add"
            element={<AddProduct />}
          />

          <Route
            path="categories"
            element={<AdminCategories />}
          />

        <Route
  path="orders"
  element={<AdminOrders />}
/>

<Route
  path="orders/:orderId"
  element={<AdminOrderDetails />}
/>
        </Route>

        {/* OWNER LOGIN */}

        <Route
          path="/owner/login"
          element={<div>Owner Login</div>}
        />

        {/* FALLBACK */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <CartProvider>
          <AppContent />
        </CartProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}

export default App;
