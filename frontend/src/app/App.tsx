import { MotionConfig } from 'motion/react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { EmptyState } from '../components/feedback/StateDisplay';
import { Container } from '../components/layout/Container';
import { StorefrontLayout } from '../components/layout/StorefrontLayout';
import { StoreProvider } from '../context/StoreContext';
import { AccountPage, OrderTrackingPage } from '../pages/AccountPage';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { LoginPage, RegisterPage } from '../pages/AuthPages';
import { CartPage, WishlistPage } from '../pages/CartWishlistPages';
import { CheckoutPage, PaymentConfirmPage } from '../pages/CheckoutPage';
import { CollectionPreviewPage } from '../pages/CollectionPreviewPage';
import { HomePage } from '../pages/HomePage';
import { ProductDetailPage } from '../pages/ProductDetailPage';
import { ShopPage } from '../pages/ShopPage';
import { SuperAdminDashboardPage } from '../pages/SuperAdminDashboardPage';
import { SystemStatusPage } from '../pages/SystemStatusPage';

export function AppRoutes() {
  return (
    <StoreProvider>
      <StorefrontLayout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/collections/:slug" element={<CollectionPreviewPage />} />
          <Route path="/product/:slug" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/checkout/confirm" element={<PaymentConfirmPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/account/orders/:orderNumber" element={<OrderTrackingPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/super-admin" element={<SuperAdminDashboardPage />} />
          <Route path="/status" element={<SystemStatusPage />} />
          <Route
            path="*"
            element={
              <section className="py-20">
                <Container narrow>
                  <EmptyState
                    title="Page not found"
                    description="The requested Heritage Vastra page could not be found."
                    actionLabel="Return to home"
                    onAction={() => {
                      window.location.assign('/');
                    }}
                  />
                </Container>
              </section>
            }
          />
        </Routes>
      </StorefrontLayout>
    </StoreProvider>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
