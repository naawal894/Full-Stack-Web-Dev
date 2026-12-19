import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../StoreContext';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useStore();
  const [adding, setAdding] = useState(false);

  async function add() {
    setAdding(true);
    try {
      await addToCart(product, product.sizes[0] || 'Standard', product.colors[0] || 'Default');
    } catch {
      return;
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="col-6 col-md-4 col-lg-3">
      <article className="product-card">
        <div className="product-image-wrapper">
          <Link to={`/products/${product.id}`} aria-label={`View ${product.name}`}>
            {product.imagePath ? (
              <img src={product.imagePath} alt={product.name} loading="lazy" />
            ) : (
              <div className="image-unavailable">Image unavailable</div>
            )}
          </Link>
          {product.discount && <span className="product-badge">-{product.discount}</span>}
          <button className="quick-add" type="button" title="Add to bag" aria-label={`Add ${product.name} to bag`} onClick={add} disabled={adding || product.stock < 1}>
            {adding ? '…' : '+'}
          </button>
        </div>
        <div className="product-info">
          <p className="product-name"><Link to={`/products/${product.id}`}>{product.name}</Link></p>
          <p className="product-price">
            {product.originalPrice && <span className="original-price">PKR {product.originalPrice.toLocaleString()}</span>}
            <span className={product.originalPrice ? 'sale-price' : ''}>PKR {product.price.toLocaleString()}</span>
          </p>
        </div>
      </article>
    </div>
  );
}
