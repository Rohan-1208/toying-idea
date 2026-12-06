import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import { AdminAuthProvider } from "./context/AdminAuth";
import { ThemeProvider } from "./context/ThemeContext";
import { Layout } from "./components/Layout";
import { Spinner } from "./components/ui";
import Home from "./pages/Home";

const Shop = lazy(() => import("./pages/Shop"));
const CollectionsIndex = lazy(() => import("./pages/CollectionsIndex"));
const Collection = lazy(() => import("./pages/Collection"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const OrderConfirmed = lazy(() => import("./pages/OrderConfirmed"));
const TrackOrder = lazy(() => import("./pages/TrackOrder"));
const PYOT = lazy(() => import("./pages/PYOT"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Careers = lazy(() => import("./pages/Careers"));
const NotFound = lazy(() => import("./pages/NotFound"));

const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders"));
const AdminProducts = lazy(() => import("./pages/admin/AdminProducts"));
const AdminCustomers = lazy(() => import("./pages/admin/AdminCustomers"));
const AdminInbox = lazy(() => import("./pages/admin/AdminInbox"));
const AdminCatalogue = lazy(() => import("./pages/admin/AdminCatalogue"));
const AdminJobBoard = lazy(() => import("./pages/admin/AdminJobBoard"));
const AdminCalculator = lazy(() => import("./pages/admin/AdminCalculator"));
const AdminMaterials = lazy(() => import("./pages/admin/AdminMaterials"));
const AdminPrinters = lazy(() => import("./pages/admin/AdminPrinters"));
const AdminExpenses = lazy(() => import("./pages/admin/AdminExpenses"));
const AdminFinances = lazy(() => import("./pages/admin/AdminFinances"));
const AdminForecast = lazy(() => import("./pages/admin/AdminForecast"));
const AdminWorkshopSettings = lazy(() => import("./pages/admin/AdminWorkshopSettings"));

function Fallback() {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-cream">
      <Spinner className="h-6 w-6" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AdminAuthProvider>
          <CartProvider>
            <Suspense fallback={<Fallback />}>
              <Routes>
                <Route element={<Layout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/shop" element={<Shop />} />
                  <Route path="/collections" element={<CollectionsIndex />} />
                  <Route path="/collections/:id" element={<Collection />} />
                  <Route path="/product/:slug" element={<ProductDetail />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/order-confirmed" element={<OrderConfirmed />} />
                  <Route path="/track" element={<TrackOrder />} />
                  <Route path="/pyot" element={<PYOT />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/careers" element={<Careers />} />
                  <Route path="/gifting" element={<Navigate to="/collections/custom-personal" replace />} />
                  <Route path="*" element={<NotFound />} />
                </Route>

                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="orders" element={<AdminOrders />} />
                  <Route path="customers" element={<AdminCustomers />} />
                  <Route path="inbox" element={<AdminInbox />} />
                  <Route path="products" element={<AdminProducts />} />
                  <Route path="catalogue" element={<AdminCatalogue />} />
                  <Route path="jobs" element={<AdminJobBoard />} />
                  <Route path="calculator" element={<AdminCalculator />} />
                  <Route path="materials" element={<AdminMaterials />} />
                  <Route path="printers" element={<AdminPrinters />} />
                  <Route path="expenses" element={<AdminExpenses />} />
                  <Route path="finances" element={<AdminFinances />} />
                  <Route path="forecast" element={<AdminForecast />} />
                  <Route path="workshop-settings" element={<AdminWorkshopSettings />} />
                  <Route path="inquiries" element={<Navigate to="/admin/inbox" replace />} />
                </Route>
              </Routes>
            </Suspense>
          </CartProvider>
        </AdminAuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
