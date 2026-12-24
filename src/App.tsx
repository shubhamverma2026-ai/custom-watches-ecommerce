import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AdminRoute } from './components/common/AdminRoute';
import { StoreLayout } from './components/layout/StoreLayout';
import { LoadingSpinner } from './components/ui/LoadingSpinner';
import { AdminDataProvider } from './context/AdminDataContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { SiteSettingsProvider } from './context/SiteSettingsContext';
import { ToastProvider } from './context/ToastContext';
import { AccountPage } from './pages/AccountPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { WishlistPage } from './pages/WishlistPage';

// Lazy-load Admin CMS chunks so customer bundles do not download admin views
const AdminLayout = lazy(() =>
  import('./components/layout/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const AdminProductsPage = lazy(() =>
  import('./pages/admin/AdminProductsPage').then((m) => ({
    default: m.AdminProductsPage,
  })),
);
const AdminCollectionsPage = lazy(() =>
  import('./pages/admin/AdminCollectionsPage').then((m) => ({
    default: m.AdminCollectionsPage,
  })),
);
const AdminBannersPage = lazy(() =>
  import('./pages/admin/AdminBannersPage').then((m) => ({ default: m.AdminBannersPage })),
);
const AdminCustomizationsPage = lazy(() =>
  import('./pages/admin/AdminCustomizationsPage').then((m) => ({
    default: m.AdminCustomizationsPage,
  })),
);
const AdminHomepagePage = lazy(() =>
  import('./pages/admin/AdminHomepagePage').then((m) => ({
    default: m.AdminHomepagePage,
  })),
);
const AdminOrdersPage = lazy(() =>
  import('./pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage })),
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  })),
);

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <SiteSettingsProvider>
          <AuthProvider>
            <CartProvider>
              <AdminDataProvider>
                <Suspense fallback={<LoadingSpinner fullScreen label="Loading page..." />}>
                  <Routes>
                    {/* Customer-Facing Storefront */}
                    <Route element={<StoreLayout />}>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/discover/:slug" element={<DiscoverPage />} />
                      <Route path="/shop" element={<ShopPage />} />
                      <Route path="/product/:slug" element={<ProductDetailPage />} />
                      <Route path="/cart" element={<CartPage />} />
                      <Route path="/checkout" element={<CheckoutPage />} />
                      <Route path="/wishlist" element={<WishlistPage />} />
                      <Route path="/account" element={<AccountPage />} />
                      <Route path="/track-order" element={<TrackOrderPage />} />
                    </Route>

                    {/* Protected Lazy-Loaded Admin CMS Routes */}
                    <Route path="/admin/login" element={<AdminLoginPage />} />
                    <Route
                      path="/admin"
                      element={
                        <AdminRoute>
                          <AdminLayout />
                        </AdminRoute>
                      }
                    >
                      <Route index element={<AdminDashboardPage />} />
                      <Route path="products" element={<AdminProductsPage />} />
                      <Route path="collections" element={<AdminCollectionsPage />} />
                      <Route path="banners" element={<AdminBannersPage />} />
                      <Route path="customizations" element={<AdminCustomizationsPage />} />
                      <Route path="homepage" element={<AdminHomepagePage />} />
                      <Route path="orders" element={<AdminOrdersPage />} />
                      <Route path="settings" element={<AdminSettingsPage />} />
                    </Route>

                    <Route element={<StoreLayout />}>
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>
                  </Routes>
                </Suspense>
              </AdminDataProvider>
            </CartProvider>
          </AuthProvider>
        </SiteSettingsProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
