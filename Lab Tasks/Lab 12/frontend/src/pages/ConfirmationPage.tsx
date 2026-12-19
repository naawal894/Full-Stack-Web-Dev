import { Link, useLocation, Navigate } from 'react-router-dom';
import type { StoreOrder } from '../types';

export function ConfirmationPage() {
  const location = useLocation();
  const order = (location.state as { order?: StoreOrder } | null)?.order;
  if (!order) return <Navigate to="/" replace />;

  return (
    <main className="confirmation-section">
      <section className="confirmation-card">
        <div className="confirmation-icon"><i className="bi bi-check-lg" /></div>
        <h1 className="confirmation-title">Thank you for your order</h1>
        <p className="confirmation-subtitle">Your order is confirmed. We’ll send updates as it moves through our studio.</p>
        <div className="order-meta-box">
          <div className="order-meta-item"><span className="label">Order number</span><span className="value">{order.orderNumber}</span></div>
          <div className="order-meta-item"><span className="label">Status</span><span className="value">{order.status}</span></div>
          <div className="order-meta-item"><span className="label">Payment</span><span className="value">{order.paymentMethod}</span></div>
          <div className="order-meta-item"><span className="label">Total</span><span className="value">PKR {order.total.toLocaleString()}</span></div>
        </div>
        <Link className="btn-checkout" to="/">Continue Shopping</Link>
      </section>
    </main>
  );
}
