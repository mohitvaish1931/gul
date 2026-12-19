import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { API_ENDPOINTS } from '../utils/api';
import { getImageUrl } from '../utils/mediaHelper';
import './ProductStyles.css';
import { useSEO } from '../utils/useSEO';
import WishlistButton from '../components/WishlistButton';
import { splitProductName } from '../utils/productName';
import { findOccasion } from '../utils/occasions';
import { STORE_CATEGORIES } from '../utils/categories';
import OrderRack from '../components/OrderRack';
import OrderBar from '../components/OrderBar';
import { useWholesale } from '../utils/useWholesale';
import { pieces, rupees } from '../utils/wholesale';

type SortOption = 'featured' | 'newest' | 'price-asc' | 'price-desc';

const ProductListPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { unitPrice, discount, minPieces } = useWholesale();
  const queryParams = new URLSearchParams(location.search);
  // The rack is the order page; the grid is for scanning many designs at once
  const view = queryParams.get('view') === 'grid' ? 'grid' : 'rack';
  const keyword = queryParams.get('keyword') || '';
  const category = queryParams.get('category') || '';
  const occasion = category ? undefined : findOccasion(queryParams.get('occasion'));

  const pageHeading = category || occasion?.label || (keyword ? `Search: "${keyword}"` : 'Wholesale order');
  const canonicalUrl = category
    ? `https://gulfashion.store/shop?category=${encodeURIComponent(category)}`
    : occasion
      ? `https://gulfashion.store/shop?occasion=${occasion.key}`
      : 'https://gulfashion.store/shop';
  useSEO({
    title: `${category || occasion?.label ? `Wholesale ${pageHeading}` : pageHeading} | Gul Fashion Jaipur`,
    description: category || occasion
      ? `Buy ${pageHeading} wholesale from Gul Fashion, Jaipur. Wholesale price per piece, mix designs and sizes, free shipping across India.`
      : 'Order kurta sets, suit sets, tops and gowns wholesale from Gul Fashion, Jaipur. Wholesale price per piece, mix designs and sizes, free shipping across India.',
    url: canonicalUrl,
    noindex: Boolean(keyword), // search result pages shouldn't be indexed
  });

  const [sort, setSort] = useState<SortOption>('featured');

  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        let url = API_ENDPOINTS.PRODUCTS;
        if (category) {
          url += `?category=${encodeURIComponent(category)}`;
        } else if (occasion) {
          url += `?occasion=${occasion.key}`;
        } else if (keyword) {
          url += `?keyword=${encodeURIComponent(keyword)}`;
        }
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        const data = await response.json();
        const productsArray = Array.isArray(data) ? data : (data.products || []);
        setProducts(productsArray);
        setLoading(false);
      } catch (err: any) {
        console.error('Fetch error:', err);
        setError(err.message || 'Failed to load products. Please try again.');
        setLoading(false);
      }
    };

    fetchProducts();
  }, [keyword, category, occasion]);

  const sortedProducts = [...products].sort((a, b) => {
    if (sort === 'price-asc') return a.price - b.price;
    if (sort === 'price-desc') return b.price - a.price; // same order as the wholesale price
    if (sort === 'newest') return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    return 0; // featured = the order set in admin
  });

  return (
    <div className="shop-page">
      {/* Collection header */}
      <section className="shop-header">
         <div className="container">
            <nav className="pdp-breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link to="/shop">Shop</Link>
            </nav>
            <h1 className="section-heading shop-title">
               {category || occasion?.label || (keyword ? `Results for "${keyword}"` : 'Wholesale order')}
            </h1>
            <p className="section-subtext">
               Prices are per piece. Minimum order {pieces(minPieces)}, mix any designs and sizes.
            </p>
         </div>
      </section>

      <div className="container shop-toolbar">
        <nav className="shop-chips" aria-label="Categories">
          {[{ label: 'All', to: '' }, ...STORE_CATEGORIES.map((c) => ({ label: c, to: c }))].map((chip) => {
            const active = !keyword && !occasion && category === chip.to;
            const params = new URLSearchParams();
            if (chip.to) params.set('category', chip.to);
            if (view === 'grid') params.set('view', 'grid');
            return (
              <Link key={chip.label} to={`/shop${params.toString() ? `?${params}` : ''}`} className={`shop-chip${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
                {chip.label}
              </Link>
            );
          })}
        </nav>
        <div className="shop-view" role="group" aria-label="View">
          {(['rack', 'grid'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => {
                const params = new URLSearchParams(location.search);
                if (v === 'grid') params.set('view', 'grid'); else params.delete('view');
                navigate(`/shop${params.toString() ? `?${params}` : ''}`, { replace: true });
              }}
            >
              {v === 'rack' ? 'Rack' : 'Grid'}
            </button>
          ))}
        </div>
      </div>

      <div className={view === 'rack' && !loading && !error && products.length > 0 ? undefined : 'container'}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '100px 0' }}>
             <div className="loader-spinner" style={{ border: '3px solid #f3f3f3', borderTop: '3px solid #2D0A4E', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite', margin: '0 auto' }}></div>
             <p style={{ marginTop: '20px', color: 'var(--ink-soft)' }}>Loading designs…</p>
          </div>
        ) : error ? (
          <div style={{ textAlign: 'center', padding: '100px 20px', backgroundColor: '#FFF5F5', borderRadius: '24px', border: '1px solid #FED7D7' }}>
            <p style={{ color: '#C53030', fontWeight: '600' }}>{error}</p>
          </div>
        ) : products.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '100px 0' }}>
             <h2 className="font-serif" style={{ fontSize: '2rem', color: '#2D0A4E', marginBottom: '20px' }}>Nothing matches that search</h2>
             <p style={{ color: '#666', marginBottom: '30px' }}>Try another word, like kurta, suit or cotton.</p>
             <Link to="/shop" className="btn btn-primary">See all designs</Link>
          </div>
        ) : view === 'rack' ? (
          <OrderRack products={sortedProducts} />
        ) : (
          <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '28px' }}>
            <span style={{ color: '#666', fontSize: '0.9rem' }}>{products.length} {products.length === 1 ? 'design' : 'designs'}</span>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', color: 'var(--ink)', fontWeight: 500 }}>
              Sort by
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                style={{ padding: '10px 12px', border: '1px solid #ddd', borderRadius: '8px', background: '#fff', fontSize: '0.9rem', color: '#333' }}
              >
                <option value="featured">Featured</option>
                <option value="newest">Newest first</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </label>
          </div>
          <div className="product-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(240px, 100%), 1fr))', gap: '32px 20px' }}>
            {sortedProducts.map((product, idx) => {
              const unit = unitPrice(product);

              return (
                <div key={product._id} className={`luxury-product-card reveal-on-scroll delay-${(idx % 4) * 100}`}>
                  <Link to={`/product/${product._id}`} style={{ textDecoration: 'none' }}>
                    <div className="luxury-img-wrapper">
                      <img src={getImageUrl(product.image, 600)} alt={product.name} className="primary-img" loading="lazy" />
                      {product.images && product.images.length > 1 && (
                        <img src={getImageUrl(product.images[1], 600)} alt={`${product.name} alternate`} className="secondary-img" loading="lazy" />
                      )}
                      {product.isNew && (
                        <span className="new-arrival-tag">NEW ARRIVAL</span>
                      )}
                      <WishlistButton product={product} size={16} style={{ position: 'absolute', top: '12px', right: '12px', zIndex: 2 }} />
                    </div>
                    <div className="luxury-card-details">
                      <h3 className="luxury-name">{splitProductName(product.name).title}</h3>
                      <div className="luxury-price-row">
                         <div style={{ display: 'flex', flexDirection: 'column' }}>
                           <span className="luxury-price">{rupees(unit)} <span style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--ink-soft)' }}>per piece</span></span>
                           {discount > 0 && (
                             <span style={{ color: '#8C7E99', fontSize: '0.82rem' }}>MRP {rupees(product.price)}</span>
                           )}
                         </div>
                      </div>
                    </div>
                  </Link>
                  <Link to={`/shop?${new URLSearchParams({ ...(category ? { category } : {}), design: product._id })}`} className="shop-pick">
                    Choose sizes
                  </Link>
                </div>
              );
            })}
          </div>
          </>
        )}
      </div>

      <OrderBar />

      <style>{`
        .hover-zoom:hover {
          transform: scale(1.08);
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @media (max-width: 768px) {
          .shop-page h1 {
            font-size: 2.2rem !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ProductListPage;
