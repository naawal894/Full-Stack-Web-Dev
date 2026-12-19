import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useStore } from '../StoreContext';
import type { StoreOrder } from '../types';

export function AccountPage() {
  const { user, getOrders } = useStore();
  const [orders, setOrders] = useState<StoreOrder[]>([]);

  useEffect(() => {
    if (user) getOrders().then(setOrders).catch(() => undefined);
  }, [getOrders, user]);

  if (!user) return <Navigate to="/login" replace />;

  return (
    <main className="account-section">
      <header><p className="product-category-eyebrow">MY ACCOUNT</p><h1>Hello, {user.name}</h1><p>{user.email}</p></header>
      <section>
        <h2>Order history</h2>
        {orders.length ? orders.map((order) => (
          <article className="account-order" key={order.id}>
            <div><strong>{order.orderNumber}</strong><p>{new Date(order.createdAt).toLocaleDateString()} · {order.status}</p></div>
            <span>PKR {order.total.toLocaleString()}</span>
          </article>
        )) : <p>No orders yet. <Link to="/">Explore the collection.</Link></p>}
      </section>
    </main>
  );
}
