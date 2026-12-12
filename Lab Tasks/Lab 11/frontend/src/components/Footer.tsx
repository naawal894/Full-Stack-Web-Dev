import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container-fluid">
        <div className="row g-4">
          <div className="col-md-4">
            <div className="footer-brand">ETHNC</div>
            <p className="footer-tagline">
              Celebrating the art of Pakistani fashion. Timeless designs crafted with love, heritage and modern sensibility.
            </p>
          </div>
          <div className="col-6 col-md-2">
            <h2 className="footer-heading">Shop</h2>
            <ul className="footer-links">
              {['Eastern Pret', 'Unstitched', 'Western', 'Footwear', 'Accessories'].map((category) => (
                <li key={category}><Link to={`/?category=${encodeURIComponent(category)}#products`}>{category}</Link></li>
              ))}
            </ul>
          </div>
          <div className="col-6 col-md-2">
            <h2 className="footer-heading">Help</h2>
            <ul className="footer-links">
              <li><a href="#shipping">Shipping information</a></li>
              <li><a href="#returns">Returns & exchange</a></li>
              <li><a href="#size-guide">Size guide</a></li>
              <li><a href="mailto:hello@ethnc.com">Contact us</a></li>
            </ul>
          </div>
          <div className="col-6 col-md-2">
            <h2 className="footer-heading">Account</h2>
            <ul className="footer-links">
              <li><Link to="/login">Sign in</Link></li>
              <li><Link to="/cart">Your bag</Link></li>
              <li><Link to="/account">Orders</Link></li>
            </ul>
          </div>
          <div className="col-6 col-md-2">
            <h2 className="footer-heading">Follow Us</h2>
            <div className="footer-social flex-column">
              <a href="https://www.instagram.com/" target="_blank" rel="noreferrer"><i className="bi bi-instagram" /> Instagram</a>
              <a href="https://www.facebook.com/" target="_blank" rel="noreferrer"><i className="bi bi-facebook" /> Facebook</a>
              <a href="https://www.tiktok.com/" target="_blank" rel="noreferrer"><i className="bi bi-tiktok" /> TikTok</a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          &copy; 2026 ETHNC. All rights reserved. Designed with love in Pakistan.
        </div>
      </div>
    </footer>
  );
}
