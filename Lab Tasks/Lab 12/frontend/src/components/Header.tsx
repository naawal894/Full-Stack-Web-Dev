import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../StoreContext';

const categories = [
  'View All',
  'Eastern Pret',
  'Unstitched',
  'Western',
  'East Meets West',
  'Footwear',
  'Accessories',
  'Fragrances',
];

export function Header() {
  const { cart, user, signOut } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const activeCategory = new URLSearchParams(location.search).get('category') || '';
  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(`/?q=${encodeURIComponent(searchText.trim())}#products`);
    setSearchOpen(false);
  }

  function categoryLink(category: string) {
    return category === 'View All'
      ? '/#products'
      : `/?category=${encodeURIComponent(category)}#products`;
  }

  return (
    <>
      <header className="main-header">
        <div className="header-top">
          <button
            className="header-hamburger mobile-menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
          <div className="header-desktop-spacer" />
          <div className="brand-logo"><Link to="/">ETHNC</Link></div>
          <div className="header-actions">
            <button className="header-action-button search-toggle" type="button" onClick={() => setSearchOpen((open) => !open)}>
              <i className="bi bi-search" /> <span>Search</span>
            </button>
            {user ? (
              <>
                <Link to="/account">Account</Link>
                <button className="header-action-button" type="button" onClick={signOut}>Sign out</button>
              </>
            ) : (
              <Link to="/login">Sign in</Link>
            )}
            <Link to="/cart" aria-label={`Bag, ${itemCount} items`}>
              Bag <span className="cart-count">{itemCount}</span>
            </Link>
          </div>
        </div>
        {searchOpen && (
          <form className="header-search-form" onSubmit={search}>
            <label className="visually-hidden" htmlFor="store-search">Search products</label>
            <input id="store-search" autoFocus value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search products..." />
            <button type="submit">Search</button>
          </form>
        )}
        <nav className="category-nav desktop-category-nav" aria-label="Product categories">
          <ul>
            {categories.map((category) => (
              <li key={category}>
                <Link
                  className={((category === 'View All' && !activeCategory) || category === activeCategory) ? 'active' : ''}
                  to={categoryLink(category)}
                >
                  {category}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {menuOpen && (
          <nav className="mobile-category-menu" aria-label="Mobile product categories">
            {categories.map((category) => (
              <Link key={category} to={categoryLink(category)} onClick={() => setMenuOpen(false)}>{category}</Link>
            ))}
            <hr />
            <Link to={user ? '/account' : '/login'} onClick={() => setMenuOpen(false)}>{user ? 'My account' : 'Sign in'}</Link>
            <Link to="/cart" onClick={() => setMenuOpen(false)}>Bag ({itemCount})</Link>
          </nav>
        )}
      </header>
    </>
  );
}
