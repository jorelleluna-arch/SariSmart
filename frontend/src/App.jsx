
import { Routes, Route } from "react-router-dom";

import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import StorePage from "./pages/StorePage";
import ProductsPage from "./pages/ProductsPage";
import InventoryPage from "./pages/InventoryPage";
import OrdersPage from "./pages/OrdersPage";
import CheckoutPage from "./pages/CheckoutPage";
import MyOrdersPage from "./pages/MyOrdersPage";
import StaffManagementPage from "./pages/StaffManagementPage";
import ReportsPage from "./pages/ReportsPage";

import ProtectedRoute from "./components/ProtectedRoute";

function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF9F4] text-[#24372D]">
      <h1 className="text-5xl font-extrabold">404</h1>

      <p className="mt-3 text-gray-500">
        Sorry, this page could not be found.
      </p>

      <a
        href="/"
        className="mt-6 rounded-xl bg-[#244B35] px-6 py-3 font-semibold text-white"
      >
        Back to Homepage
      </a>
    </div>
  );
}

export default function App() {
  return (
    <Routes>

      {/* PUBLIC PAGES */}
      <Route path="/" element={<HomePage />} />

      <Route path="/login" element={<LoginPage />} />

      <Route path="/register" element={<RegisterPage />} />

      {/* OWNER / STAFF DASHBOARD */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={["owner", "staff"]}>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
  path="/dashboard/products"
  element={
    <ProtectedRoute allowedRoles={["owner", "staff"]}>
      <ProductsPage />
    </ProtectedRoute>
  }
  
/>
<Route
  path="/dashboard/inventory"
  element={
    <ProtectedRoute allowedRoles={["owner", "staff"]}>
      <InventoryPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/dashboard/orders"
  element={
    <ProtectedRoute allowedRoles={["owner", "staff"]}>
      <OrdersPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/dashboard/staff"
  element={
    <ProtectedRoute allowedRoles={["owner"]}>
      <StaffManagementPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/dashboard/reports"
  element={
    <ProtectedRoute allowedRoles={["owner", "staff"]}>
      <ReportsPage />
    </ProtectedRoute>
  }
/>

      {/* CUSTOMER STOREFRONT */}
      <Route
        path="/store"
        element={
          <ProtectedRoute allowedRoles={["customer"]}>
            <StorePage />
          </ProtectedRoute>
        }
      />

        <Route
          path="/store/checkout"
          element={
            <ProtectedRoute allowedRoles={["customer"]}>
              <CheckoutPage />
            </ProtectedRoute>
        }
      />

        <Route
          path="/store/orders"
          element={
            <ProtectedRoute allowedRoles={["customer"]}>
              <MyOrdersPage />
            </ProtectedRoute>
        }
      />

      {/* UNKNOWN PAGES */}
      <Route path="*" element={<NotFoundPage />} />

    </Routes>

    
  );
}
