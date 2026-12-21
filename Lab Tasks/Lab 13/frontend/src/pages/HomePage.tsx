import { useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../StoreContext';

const testimonials = [
  {
    quote: 'Absolutely stunning quality! The embroidery work on my festive suit was beyond expectations.',
    name: 'Ayesha K.',
    date: 'Verified Purchase — Aug 2026',
  },
  {
    quote: 'Fast delivery and the stitching quality is top-notch. ETHNC never disappoints.',
    name: 'Fatima R.',
    date: 'Verified Purchase — Sep 2026',
  },
  {
    quote: 'Love the minimalist designs. The cotton kurta is so comfortable for daily wear.',
    name: 'Hira M.',
    date: 'Verified Purchase — Jul 2026',
  },
];

export function HomePage() {
  const { products, loadingProducts } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [newsletterMessage, setNewsletterMessage] = useState('');
  const category = searchParams.get('category') || '';
  const query = searchParams.get('q') || '';

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = !category || product.category.toLowerCase() === category.toLowerCase();
      const matchesQuery =
        !normalizedQuery ||
        `${product.name} ${product.description} ${product.category}`.toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [category, products, query]);

  const easternProduct = products.find((product) => product.category === 'Eastern Pret') || products[0];
  const unstitchedProduct = products.find((product) => product.category === 'Unstitched') || products[1];

  function changeCategory(value: string) {
    const params = new URLSearchParams(searchParams);
    if (value) params.set('category', value);
    else params.delete('category');
    setSearchParams(params, { replace: true });
  }

  function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNewsletterMessage('Thank you for subscribing.');
    event.currentTarget.reset();
  }

  return (
    <main>
      <section className="hero-section" id="hero-section">
        <img src="/images/hero-banner.jpg" alt="ETHNC — The Royal Embrace Collection" />
        <div className="hero-overlay">
          <div className="hero-content">
            <span className="hero-brand-tag">ETHNC COUTURE</span>
            <p className="hero-subtitle">New Season ’26</p>
            <h1>The Royal Embrace</h1>
            <p className="hero-desc">Exquisite hand-embroidered heritage couture. Discover timeless Pakistani craftsmanship.</p>
            <a href="#products" className="btn-shop">Shop Collection</a>
          </div>
        </div>
      </section>

      <section className="features-strip">
        <div className="container-fluid">
          <div className="row">
            {[
              ['🚚', 'Free Shipping', 'On prepaid orders'],
              ['💳', 'COD Available', 'Up to Rs. 25,000'],
              ['↩️', 'Easy Returns', '7-day return policy'],
              ['✨', 'Premium Quality', 'Hand-crafted pieces'],
            ].map(([icon, title, caption]) => (
              <div className="col-6 col-md-3" key={title}>
                <div className="feature-item"><div className="feature-icon">{icon}</div><h6>{title}</h6><p>{caption}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="products">
        <div className="section-title">
          <h2>{category || query ? 'Shop the Collection' : 'New Arrivals'}</h2>
          <p>{query ? `Showing results for “${query}”` : 'Curated pieces from our latest collections'}</p>
        </div>
        <div className="view-controls d-flex">
          <button type="button" className={`filter-btn ${filtersOpen ? 'active' : ''}`} onClick={() => setFiltersOpen((open) => !open)}>
            <i className="bi bi-sliders" /> Filters
          </button>
        </div>
        {filtersOpen && (
          <div className="catalog-filters">
            <label htmlFor="category-filter">Category</label>
            <select id="category-filter" value={category} onChange={(event) => changeCategory(event.target.value)}>
              <option value="">All collections</option>
              {[...new Set(products.map((product) => product.category))].sort().map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
            {(category || query) && <button type="button" onClick={() => { setSearchParams({}); }}>Clear filters</button>}
          </div>
        )}
        {loadingProducts ? (
          <p className="catalog-status">Loading collection…</p>
        ) : visibleProducts.length ? (
          <div className="product-grid">
            <div className="row g-3 g-md-4">
              {visibleProducts.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          </div>
        ) : (
          <p className="catalog-status">No pieces match your search. Try another category or search term.</p>
        )}
      </section>

      {easternProduct && unstitchedProduct && (
        <section className="category-banners">
          <div className="row g-4">
              {[
                { label: 'Eastern Pret', product: easternProduct },
                { label: 'Unstitched', product: unstitchedProduct },
              ].map(({ label, product }) => {
              return (
                  <div className="col-md-6" key={label}>
                    <Link to={`/?category=${encodeURIComponent(label)}#products`} className="d-block">
                    <div className="category-banner">
                        {product?.imagePath && <img src={product.imagePath} alt={`Shop ${label}`} loading="lazy" />}
                        <div className="banner-label">{label}</div>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="reviews-section">
        <div className="section-title" style={{ paddingTop: 0 }}>
          <h2>What Our Customers Say</h2>
          <p>Real reviews from real people</p>
        </div>
        <div className="row g-4">
          {testimonials.map((testimonial) => (
            <div className="col-md-6 col-lg-4" key={testimonial.name}>
              <article className="review-card">
                <div className="review-stars" aria-label="5 out of 5 stars">★★★★★</div>
                <p className="review-text">“{testimonial.quote}”</p>
                <p className="review-author">{testimonial.name}</p>
                <p className="review-date">{testimonial.date}</p>
              </article>
            </div>
          ))}
        </div>
      </section>

      <section className="newsletter-section">
        <h3>Stay in the Loop</h3>
        <p>Subscribe for exclusive drops, early access and member-only offers.</p>
        <form className="newsletter-form" onSubmit={subscribe}>
          <label className="visually-hidden" htmlFor="newsletter-email">Email address</label>
          <input id="newsletter-email" type="email" placeholder="Enter your email address" required />
          <button type="submit">Subscribe</button>
        </form>
        {newsletterMessage && <p className="newsletter-feedback" role="status">{newsletterMessage}</p>}
      </section>
    </main>
  );
}
