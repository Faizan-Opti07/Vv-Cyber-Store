import { useCallback, useMemo, useState } from 'react';
import CartDrawer from './components/CartDrawer';
import Checkout from './components/Checkout';
import CrashScreen from './components/CrashScreen';
import Featured from './components/Featured';
import Filters from './components/Filters';
import Footer from './components/Footer';
import GravityGrid from './components/GravityGrid';
import Header from './components/Header';
import Help from './components/Help';
import Hero from './components/Hero';
import Kits from './components/Kits';
import Marquee from './components/Marquee';
import Newsletter from './components/Newsletter';
import Perks from './components/Perks';
import ProductGrid from './components/ProductGrid';
import ProductModal from './components/ProductModal';
import Raccoon from './components/Raccoon';
import Reveal from './components/Reveal';
import Reviews from './components/Reviews';
import Splash from './components/Splash';
import Toasts from './components/Toasts';
import TrackOrder from './components/TrackOrder';
import { useCatalog } from './context/CatalogContext';
import { useStore } from './context/StoreContext';
import { CATEGORIES } from './data/products';

const DEFAULT_FILTERS = {
  category: 'all',
  sort: 'featured',
  maxPrice: 100,
  hideLowStock: false,
  onSale: false,
  wishlistOnly: false,
};

export default function App() {
  const { state, totals } = useStore();
  const { products, status, error, demo, reload } = useCatalog();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [selected, setSelected] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);
  const [booted, setBooted] = useState(false); // true once the splash has opened

  const onBooted = useCallback(() => setBooted(true), []);
  const closeModal = useCallback(() => setSelected(null), []);
  const closeCart = useCallback(() => setCartOpen(false), []);
  const closeCheckout = useCallback(() => setCheckoutOpen(false), []);
  const openTrack = useCallback(() => setTrackOpen(true), []);
  const closeTrack = useCallback(() => setTrackOpen(false), []);
  const resetFilters = () => { setFilters(DEFAULT_FILTERS); setSearch(''); };

  // Products that match everything except the category, used for the counts on each chip.
  const baseMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (q && !`${p.name} ${p.tag} ${p.description}`.toLowerCase().includes(q)) return false;
      if (p.price > filters.maxPrice) return false;
      if (filters.hideLowStock && p.stock <= 10) return false;
      if (filters.onSale && !p.compareAtPrice) return false;
      if (filters.wishlistOnly && !state.wishlist.includes(p.id)) return false;
      return true;
    });
  }, [products, search, filters, state.wishlist]);

  const counts = useMemo(() => {
    const c = { all: baseMatches.length };
    CATEGORIES.forEach((cat) => {
      if (cat.id !== 'all') c[cat.id] = baseMatches.filter((p) => p.category === cat.id).length;
    });
    return c;
  }, [baseMatches]);

  const visible = useMemo(() => {
    const list = filters.category === 'all' ? [...baseMatches] : baseMatches.filter((p) => p.category === filters.category);
    const sorters = {
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating,
      popular: (a, b) => b.reviewCount - a.reviewCount,
      featured: (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.id - b.id,
    };
    return list.sort(sorters[filters.sort]);
  }, [baseMatches, filters.category, filters.sort]);

  const toggleWishlistView = () => {
    setFilters((f) => ({ ...f, wishlistOnly: !f.wishlistOnly }));
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
  };

  const goToCheckout = () => {
    if (totals.itemCount === 0) return;
    setCartOpen(false);
    setCheckoutOpen(true);
  };

  return (
    <>
      <Header
        search={search}
        onSearch={setSearch}
        onOpenCart={() => setCartOpen(true)}
        showWishlist={filters.wishlistOnly}
        onToggleWishlist={toggleWishlistView}
      />
      <main>
        <Hero onQuickView={setSelected} />
        <Marquee />
        <Perks />

        <section className="shop" id="shop">
          <GravityGrid />
          <div className="container">
            <Reveal className="section-head">
              <div>
                <span className="eyebrow eyebrow-dark">{filters.wishlistOnly ? 'Saved for later' : 'The catalogue'}</span>
                <h2>{filters.wishlistOnly ? 'Your wishlist' : 'Gear with gravity'}<span className="accent-dark">.</span></h2>
              </div>
              <p>
                {search
                  ? <>Showing results for <strong>“{search}”</strong></>
                  : 'Tools, books and hoodies worth a place on your desk. Use them only on systems you own.'}
              </p>
            </Reveal>
            <Filters
              filters={filters}
              onChange={setFilters}
              counts={counts}
              resultCount={visible.length}
              onReset={resetFilters}
            />
            {demo && (
              <p className="demo-note" role="status">
                <span className="dot dot-warn" />
                <span><strong>Demo collection.</strong> The store server is offline, so you can browse and fill your bag, but orders need the server. It reconnects by itself.</span>
              </p>
            )}
            {status === 'loading' && (
              <div className="empty" role="status">
                <span className="spinner spinner-lg" />
                <p>Pulling gear out of the void…</p>
              </div>
            )}
            {status === 'error' && (
              <div className="empty" role="alert">
                <div className="empty-icon">⚠</div>
                <h3>Couldn't load the catalogue</h3>
                <p>{error}</p>
                <button type="button" className="btn btn-ghost-dark" onClick={reload}>Try again</button>
              </div>
            )}
            {status === 'ready' && (
              <ProductGrid products={visible} onQuickView={setSelected} emptyAction={resetFilters} />
            )}
          </div>
        </section>

        <Featured onQuickView={setSelected} />
        <Kits onQuickView={setSelected} onOpenCart={() => setCartOpen(true)} />
        <Reviews />
        <Help onTrack={openTrack} />
        <Newsletter />
      </main>
      <Footer onTrack={openTrack} />

      <ProductModal product={selected} onClose={closeModal} onSelect={setSelected} onOpenCart={() => setCartOpen(true)} />
      <CartDrawer open={cartOpen} onClose={closeCart} onCheckout={goToCheckout} />
      <Checkout open={checkoutOpen} onClose={closeCheckout} />
      <TrackOrder open={trackOpen} onClose={closeTrack} />
      <Toasts />
      <Raccoon awake={booted} />
      <CrashScreen armed={booted && !selected && !cartOpen && !checkoutOpen && !trackOpen} />
      <Splash onDone={onBooted} />
    </>
  );
}
