import { useCatalog } from '../context/CatalogContext';
import useTilt from '../hooks/useTilt';
import { money } from '../utils/format';
import Reveal from './Reveal';

export default function Featured({ onQuickView }) {
  const { products } = useCatalog();
  const tilt = useTilt(5);
  const picks = products.filter((p) => p.featured);
  if (picks.length === 0) return null;
  return (
    <section className="featured" id="featured">
      <div className="container">
        <Reveal className="section-head light">
          <div>
            <span className="eyebrow">Editor's picks</span>
            <h2>Built for the blue team<span className="accent">.</span></h2>
          </div>
          <p>Starting your first lab? Begin with these three. Tap a card for the full spec.</p>
        </Reveal>
        <div className="featured-grid">
          {picks.map((p, i) => (
            <Reveal key={p.id} className={`feat-slot feat-${i}`} delay={i * 120}>
            <button type="button" className="feat-card" onClick={() => onQuickView(p)} {...tilt}>
              <img src={p.image} alt={p.name} loading="lazy" />
              <div className="feat-overlay">
                <span className="card-tag">{p.tag}</span>
                <h3>{p.name}</h3>
                <div className="feat-row">
                  <strong>{money(p.price)}</strong>
                  <span className="feat-go">View →</span>
                </div>
              </div>
            </button>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
