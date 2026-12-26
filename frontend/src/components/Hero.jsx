import { useCatalog } from '../context/CatalogContext';
import useTilt from '../hooks/useTilt';
import { money } from '../utils/format';
import ScrambleText from './ScrambleText';
import SingularityField from './SingularityField';

const TARGETS = ['unknown.', 'airwaves.', 'home lab.', 'packets.'];

export default function Hero({ onQuickView }) {
  const { products, byId } = useCatalog();
  const tilt = useTilt(12);
  const spotlight = byId.get(7); // empty until the catalogue has loaded
  const rating = products.length ? (products.reduce((n, p) => n + p.rating, 0) / products.length).toFixed(1) : '–';

  return (
    <section className="hero" id="top">
      <div className="hero-grid-bg" aria-hidden="true" />
      <div className="hero-glow" aria-hidden="true" />
      <SingularityField count={200} cx={0.74} cy={0.5} className="hero-field" />
      <div className="container hero-inner">
        <div className="hero-copy">
          <span className="eyebrow"><span className="pulse" /> Winter Drop · 2026</span>
          <h1>
            Secure the
            <br />
            <span className="accent"><ScrambleText words={TARGETS} /></span>
          </h1>
          <p className="lead">
            Real tools for people who want to know how things break, and how to protect them. Pick your gear,
            build your lab and start learning tonight.
          </p>
          <div className="hero-cta">
            <a href="#shop" className="btn btn-primary">Enter the shop <span className="btn-arrow" aria-hidden="true">→</span></a>
            {spotlight && (
              <button type="button" className="btn btn-ghost" onClick={() => onQuickView(spotlight)}>View SOC Kit</button>
            )}
          </div>
          <dl className="hero-stats">
            <div><dt>{products.length || '–'}</dt><dd>curated products</dd></div>
            <div><dt>{rating}★</dt><dd>average rating</dd></div>
            <div><dt>$100+</dt><dd>free shipping</dd></div>
          </dl>
        </div>

        {spotlight && (
          <button type="button" className="hero-card" onClick={() => onQuickView(spotlight)} {...tilt}>
            <div className="hero-card-img">
              <img src={spotlight.image} alt={spotlight.name} />
            </div>
            <div className="hero-card-body">
              <span className="chip chip-acid">Spotlight</span>
              <h3>{spotlight.name}</h3>
              <p>{spotlight.useCase}</p>
              <div className="hero-card-price">
                <strong>{money(spotlight.price)}</strong>
                {spotlight.compareAtPrice && <s>{money(spotlight.compareAtPrice)}</s>}
              </div>
            </div>
            <div className="terminal" aria-hidden="true">
              <span>$ suricata --status</span>
              <span className="ok">● IDS online · 0 alerts</span>
            </div>
          </button>
        )}
      </div>
    </section>
  );
}
