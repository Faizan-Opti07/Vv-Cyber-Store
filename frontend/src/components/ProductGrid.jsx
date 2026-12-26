import { useEffect, useRef } from 'react';
import ProductCard from './ProductCard';

export default function ProductGrid({ products, onQuickView, emptyAction }) {
  const gridRef = useRef(null);
  const ids = products.map((p) => p.id).join();

  // Each card gets a security-scan sweep when it scrolls into view, and again when the filters change the list.
  useEffect(() => {
    const cards = gridRef.current ? [...gridRef.current.children] : [];
    cards.forEach((card) => card.classList.remove('is-scanned'));
    const io = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e) => {
        e.target.classList.add('is-scanned');
        io.unobserve(e.target);
      });
    }, { threshold: 0.3 });
    cards.forEach((card) => io.observe(card));
    return () => io.disconnect();
  }, [ids]);

  if (products.length === 0) {
    return (
      <div className="empty">
        <div className="empty-icon">⌀</div>
        <h3>Nothing in the void</h3>
        <p>No gear matches those filters. Try widening the price range or clearing the search.</p>
        <button type="button" className="btn btn-ghost-dark" onClick={emptyAction}>Clear filters</button>
      </div>
    );
  }
  return (
    <div className="grid" ref={gridRef}>
      {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} onQuickView={onQuickView} />)}
    </div>
  );
}
