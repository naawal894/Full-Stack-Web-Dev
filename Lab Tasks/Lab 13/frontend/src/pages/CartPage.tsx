import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../StoreContext';

export function CartPage() {
  const { cart, products, user, setQuantity, removeFromCart, applyCoupon } = useStore();
  const [coupon, setCoupon] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const navigate = useNavigate();

  async function submitCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      setCouponMessage('Sign in to apply a coupon.');
      return;
    }
    try {
      await applyCoupon(coupon);
      setCouponMessage('Promo code applied.');
    } catch {
      setCouponMessage('');
    }
  }

  return (
    <main className="cart-section">
      <div className="cart-header">
        <h1>Your Bag</h1>
        <p className="cart-count-text">{cart.items.reduce((sum, item) => sum + item.quantity, 0)} items</p>
      </div>
      {cart.items.length === 0 ? (
        <div className="empty-state">
          <p>Your bag is waiting for something special.</p>
          <Link className="btn-shop" to="/">Continue Shopping</Link>
        </div>
      ) : (
        <div className="row g-5">
          <div className="col-lg-8">
            {cart.items.map((item) => {
              const product = products.find((entry) => entry.id === item.productId);
              return (
                <article className="bag-item" key={`${item.productId}-${item.size}-${item.color}`}>
                  <Link to={`/products/${item.productId}`}>
                    {product?.imagePath ? <img className="cart-item-image" src={product.imagePath} alt={item.name} /> : <div className="cart-item-image image-unavailable">ETHNC</div>}
                  </Link>
                  <div className="bag-item-details">
                    <Link className="cart-item-name" to={`/products/${item.productId}`}>{item.name}</Link>
                    <p className="cart-item-variant">Size: {item.size} · Color: {item.color}</p>
                    <div className="qty-control" aria-label={`Quantity for ${item.name}`}>
                      <button type="button" onClick={() => void setQuantity(item, item.quantity - 1).catch(() => undefined)} aria-label="Decrease quantity">−</button>
                      <span>{item.quantity}</span>
                      <button type="button" onClick={() => void setQuantity(item, item.quantity + 1).catch(() => undefined)} aria-label="Increase quantity">+</button>
                    </div>
                    <button className="cart-item-remove" type="button" onClick={() => void removeFromCart(item).catch(() => undefined)}>Remove</button>
                  </div>
                  <p className="cart-item-price">PKR {item.itemTotal.toLocaleString()}</p>
                </article>
              );
            })}
            <Link className="continue-shopping" to="/">Continue shopping</Link>
          </div>
          <aside className="col-lg-4">
            <div className="cart-summary">
              <h2>Order Summary</h2>
              <form className="coupon-form" onSubmit={submitCoupon}>
                <label htmlFor="coupon-code">Promo code</label>
                <div><input id="coupon-code" value={coupon} onChange={(event) => setCoupon(event.target.value)} placeholder="Enter code" /><button type="submit">Apply</button></div>
                {couponMessage && <small role="status">{couponMessage}</small>}
                {cart.couponCode && <small>Applied: {cart.couponCode} ({cart.discountPercentage}% off)</small>}
              </form>
              <div className="summary-row"><span>Subtotal</span><span>PKR {cart.subtotal.toLocaleString()}</span></div>
              {cart.discountAmount > 0 && <div className="summary-row"><span>Discount</span><span>− PKR {cart.discountAmount.toLocaleString()}</span></div>}
              <div className="summary-row"><span>Shipping</span><span>{cart.shippingFee ? `PKR ${cart.shippingFee.toLocaleString()}` : 'Free'}</span></div>
              <div className="summary-row total"><span>Total</span><span>PKR {cart.total.toLocaleString()}</span></div>
              <button className="btn-checkout" type="button" onClick={() => navigate(user ? '/checkout' : '/login', { state: { from: '/checkout' } })}>Proceed to Checkout</button>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
