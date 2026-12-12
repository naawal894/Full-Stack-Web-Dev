import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../StoreContext';

export function ProductPage() {
  const { id } = useParams();
  const productId = Number(id);
  const { products, addToCart, loadingProducts } = useStore();
  const product = products.find((item) => item.id === productId);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [added, setAdded] = useState(false);
  const navigate = useNavigate();

  if (loadingProducts) return <p className="catalog-status">Loading product…</p>;
  if (!product) return <section className="empty-state"><h1>Piece not found</h1><Link to="/">Return to the collection</Link></section>;
  const selectedProduct = product;

  const selectedSize = size || selectedProduct.sizes[0] || 'Standard';
  const selectedColor = color || selectedProduct.colors[0] || 'Default';

  async function addItem(): Promise<boolean> {
    try {
      await addToCart(selectedProduct, selectedSize, selectedColor);
      setAdded(true);
      return true;
    } catch {
      return false;
    }
  }

  return (
    <main className="product-detail-section">
      <nav className="breadcrumb-line" aria-label="Breadcrumb"><Link to="/">Home</Link> / {selectedProduct.category} / {selectedProduct.name}</nav>
      <div className="row g-5">
        <div className="col-md-6">
          {selectedProduct.imagePath ? <img className="product-detail-image" src={selectedProduct.imagePath} alt={selectedProduct.name} /> : <div className="image-unavailable">Image unavailable</div>}
        </div>
        <div className="col-md-6 product-detail-info">
          <p className="product-category-eyebrow">{selectedProduct.category}</p>
          <h1>{selectedProduct.name}</h1>
          <p className="detail-price">{selectedProduct.originalPrice && <del>PKR {selectedProduct.originalPrice.toLocaleString()}</del>} PKR {selectedProduct.price.toLocaleString()}</p>
          <p className="detail-description">{selectedProduct.description}</p>
          <label htmlFor="product-color">Color</label>
          <select id="product-color" value={selectedColor} onChange={(event) => setColor(event.target.value)}>
            {selectedProduct.colors.map((option) => <option key={option}>{option}</option>)}
          </select>
          <label htmlFor="product-size">Size</label>
          <select id="product-size" value={selectedSize} onChange={(event) => setSize(event.target.value)}>
            {selectedProduct.sizes.map((option) => <option key={option}>{option}</option>)}
          </select>
          <p className="stock-status">{selectedProduct.stock > 0 ? `${selectedProduct.stock} in stock` : 'Sold out'}</p>
          <div className="detail-actions">
            <button type="button" className="detail-btn-cart" onClick={addItem} disabled={selectedProduct.stock < 1}>{added ? 'Added to Bag' : 'Add to Bag'}</button>
            <button type="button" className="detail-btn-buy" onClick={() => navigate('/cart')}>View Bag</button>
          </div>
          <div className="detail-perks-box">
            <p className="detail-perk-row"><i className="bi bi-truck" /> Free shipping on prepaid orders</p>
            <p className="detail-perk-row"><i className="bi bi-arrow-repeat" /> Easy 7-day returns</p>
          </div>
          <details className="product-description-details">
            <summary>Description & details</summary>
            <p>{selectedProduct.description}</p>
          </details>
          {selectedProduct.reviews.length > 0 && (
            <div className="product-reviews">
              <h2>Customer reviews</h2>
              {selectedProduct.reviews.map((review) => <blockquote key={review.id}>★★★★★ <p>{review.comment}</p><cite>{review.reviewerName}</cite></blockquote>)}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
