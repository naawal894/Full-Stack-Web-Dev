import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AnnouncementBar } from './components/AnnouncementBar';
import { Feedback } from './components/Feedback';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { StoreProvider } from './StoreContext';
import { AccountPage } from './pages/AccountPage';
import { AuthPage } from './pages/AuthPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ConfirmationPage } from './pages/ConfirmationPage';
import { HomePage } from './pages/HomePage';
import { ProductPage } from './pages/ProductPage';

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <AnnouncementBar />
        <Header />
        <Feedback />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/products/:id" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order-confirmation" element={<ConfirmationPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
        <Footer />
      </StoreProvider>
    </BrowserRouter>
  );
}
