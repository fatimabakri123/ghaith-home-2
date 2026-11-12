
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
import RolePage from "./pages/RolePage";
import Home from "./pages/Home";
import Categories from "./pages/Categories";
import Category from "./pages/Category";
import ProductDetails from "./pages/ProductDetails";
import Checklist from "./pages/Checklist";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import TrackOrder from "./pages/TrackOrder";

import AdminLogin from "./admin/AdminLogin";
import AdminDashboard from "./admin/AdminDashboard";
import ProtectedAdminRoute from "./admin/ProtectedAdminRoute";
import AdminProducts from "./admin/AdminProducts";
import AddProduct from "./admin/AddProduct";
import AdminCategories from "./admin/AdminCategories";
import AdminOrders from "./admin/AdminOrders";
import TrackOrderSearch from "./pages/TrackOrderSearch";

function Offers() {
  return <div>Offers</div>;
}

function About() {
  return <div>About Us</div>;
}

function AppContent() {
  const location = useLocation();

  const hideNavbar =
    location.pathname === "/" ||
    location.pathname === "/role" ||
    location.pathname.startsWith("/track/");

  return (
    <>
      {!hideNavbar && <Navbar />}

      <Routes>
        <Route path="/" element={<IntroPage />} />
        <Route path="/role" element={<RolePage />} />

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

        <Route path="/checklist" element={<Checklist />} />
        <Route path="/offers" element={<Offers />} />
        <Route path="/about" element={<About />} />

        <Route
          path="/admin/login"
          element={<AdminLogin />}
        />

        <Route
          path="/admin"
          element={
            <ProtectedAdminRoute>
              <AdminDashboard />
            </ProtectedAdminRoute>
          }
        />

        <Route
          path="/admin/products"
          element={
            <ProtectedAdminRoute>
              <AdminProducts />
            </ProtectedAdminRoute>
          }
        />

        <Route
          path="/admin/products/add"
          element={
            <ProtectedAdminRoute>
              <AddProduct />
            </ProtectedAdminRoute>
          }
        />

        <Route
          path="/admin/categories"
          element={
            <ProtectedAdminRoute>
              <AdminCategories />
            </ProtectedAdminRoute>
          }
        />

        <Route
          path="/admin/orders"
          element={
            <ProtectedAdminRoute>
              <AdminOrders />
            </ProtectedAdminRoute>
          }
        />

        <Route
          path="/owner/login"
          element={<div>Owner Login</div>}
        />
<Route
  path="/track-order"
  element={<TrackOrderSearch />}
/>
<Route path="/my-orders" element={<MyOrders />} />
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
