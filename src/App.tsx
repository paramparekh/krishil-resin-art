import { Navigate, Route, Routes } from "react-router-dom";
import { CartProvider } from "./features/cart/CartContext";
import { CatalogProvider } from "./features/catalog";
import { Layout } from "./components/layout/Layout";
import { HomePage } from "./pages/HomePage";
import { ShopPage } from "./pages/ShopPage";
import { ProductPage } from "./pages/ProductPage";
import { CartPage } from "./pages/CartPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { AdminPage } from "./pages/AdminPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { TrackingPage } from "./pages/TrackingPage";
import { LegalPage } from "./pages/LegalPage";

export default function App() {
  return (
    <CatalogProvider>
      <CartProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="shop" element={<ShopPage />} />
            <Route path="products/:slug" element={<ProductPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="track" element={<TrackingPage />} />
            <Route path="contact" element={<LegalPage kind="contact" />} />
            <Route path="pickup" element={<LegalPage kind="pickup" />} />
            <Route path="privacy" element={<LegalPage kind="privacy" />} />
            <Route path="cancellations" element={<LegalPage kind="cancellation" />} />
            <Route path="refunds" element={<LegalPage kind="refunds" />} />
            <Route path="grievance" element={<LegalPage kind="grievance" />} />
            <Route path="owner" element={<AdminPage />} />
            <Route path="home" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </CartProvider>
    </CatalogProvider>
  );
}
