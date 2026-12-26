import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getProducts } from '../api/client';
import { DEMO_PRODUCTS } from '../data/demoCatalog';
import { PRODUCT_META } from '../data/products';

const CatalogContext = createContext(null);
const RECONNECT_MS = 15000;

const photo = (file) => `${import.meta.env.BASE_URL}products/${file}`;

// Merge an API product with the front-end extras (local photo, sizes, featured flag).
function enrich(product) {
  const meta = PRODUCT_META[product.id] || {};
  return {
    ...product,
    image: meta.image ? photo(meta.image) : product.imageUrl,
    ...(meta.sizes ? { sizes: meta.sizes } : {}),
    ...(meta.featured ? { featured: true } : {}),
  };
}

export function CatalogProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const [demo, setDemo] = useState(false); // true while the built-in collection stands in for the server

  // silent = refresh in the background (e.g. stock after an order) without flashing the loading state.
  const load = useCallback(async ({ signal, silent = false } = {}) => {
    if (!silent) setStatus('loading');
    try {
      const list = await getProducts(signal);
      setProducts(list.map(enrich));
      setStatus('ready');
      setError('');
      setDemo(false);
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (silent) return;
      if (err.offline) {
        setProducts(DEMO_PRODUCTS.map(enrich));
        setStatus('ready');
        setDemo(true);
        return;
      }
      setError(err.message);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load({ signal: controller.signal });
    return () => controller.abort();
  }, [load]);

  // Keep looking for the server, and switch to live data as soon as it answers.
  useEffect(() => {
    if (!demo) return undefined;
    const t = setInterval(() => !document.hidden && load({ silent: true }), RECONNECT_MS);
    return () => clearInterval(t);
  }, [demo, load]);

  const value = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    return { products, byId, status, error, demo, reload: () => load(), refresh: () => load({ silent: true }) };
  }, [products, status, error, demo, load]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside <CatalogProvider>');
  return ctx;
}
