import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useStore } from '../StoreContext';

export function CheckoutPage() {
  const { cart, user, placeOrder } = useStore();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: user?.city || '',
    province: user?.province || 'Federal Capital',
    postalCode: '',
    paymentMethod: 'Cash on Delivery',
  });

  if (!user) return <Navigate to="/login" replace state={{ from: '/checkout' }} />;
  if (!cart.items.length) return <Navigate to="/cart" replace />;

  function update(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const order = await placeOrder(form);
      navigate('/order-confirmation', { replace: true, state: { order } });
    } catch {
      return;
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="checkout-section">
      <div className="checkout-header"><h1>Checkout</h1></div>
      <form className="row g-5 checkout-form" onSubmit={submit}>
        <div className="col-lg-7">
          <h2 className="form-section-title">Shipping information</h2>
          <label htmlFor="fullName">Full name</label>
          <input id="fullName" name="fullName" value={form.fullName} onChange={update} required />
          <label htmlFor="phone">Phone number</label>
          <input id="phone" name="phone" type="tel" value={form.phone} onChange={update} required />
          <label htmlFor="address">Street address</label>
          <input id="address" name="address" value={form.address} onChange={update} required />
          <div className="row">
            <div className="col-md-6"><label htmlFor="city">City</label><input id="city" name="city" value={form.city} onChange={update} required /></div>
            <div className="col-md-6"><label htmlFor="province">Province / region</label><input id="province" name="province" value={form.province} onChange={update} required /></div>
          </div>
          <label htmlFor="postalCode">Postal code</label>
          <input id="postalCode" name="postalCode" value={form.postalCode} onChange={update} />
          <h2 className="form-section-title mt-4">Payment method</h2>
          {['Cash on Delivery', 'Bank Transfer', 'Credit / Debit Card', 'JazzCash'].map((method) => (
            <label className={`payment-option ${form.paymentMethod === method ? 'selected' : ''}`} key={method}>
              <input type="radio" name="paymentMethod" value={method} checked={form.paymentMethod === method} onChange={update} />
              <span>{method}</span>
            </label>
          ))}
          <button className="btn-checkout" type="submit" disabled={submitting}>{submitting ? 'Placing order…' : 'Place Order'}</button>
        </div>
        <aside className="col-lg-5">
          <div className="order-summary-card">
            <h2>Order Summary</h2>
            {cart.items.map((item) => (
              <div className="order-item" key={`${item.productId}-${item.size}-${item.color}`}>
                <div className="order-item-info"><p className="item-name">{item.name}</p><p>{item.size} · {item.color} · Qty {item.quantity}</p></div>
                <span>PKR {item.itemTotal.toLocaleString()}</span>
              </div>
            ))}
            <div className="summary-row"><span>Subtotal</span><span>PKR {cart.subtotal.toLocaleString()}</span></div>
            <div className="summary-row"><span>Shipping</span><span>{cart.shippingFee ? `PKR ${cart.shippingFee.toLocaleString()}` : 'Free'}</span></div>
            <div className="summary-row total"><span>Total</span><span>PKR {cart.total.toLocaleString()}</span></div>
          </div>
        </aside>
      </form>
    </main>
  );
}
