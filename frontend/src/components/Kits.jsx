import { useCatalog } from '../context/CatalogContext';
import { useStore } from '../context/StoreContext';
import { KITS } from '../data/kits';
import { SHIPPING_OPTIONS } from '../data/products';
import { emit } from '../fx/bus';
import { money } from '../utils/format';
import Reveal from './Reveal';

const FREE_FROM = SHIPPING_OPTIONS.find((o) => o.freeFrom)?.freeFrom;

export default function Kits({ onQuickView, onOpenCart }) {
  const { byId } = useCatalog();
  const { state, dispatch, notify } = useStore();
  const kits = KITS.map((kit) => ({ ...kit, items: kit.products.map((id) => byId.get(id)).filter(Boolean) }))
    .filter((kit) => kit.items.length === kit.products.length);
  if (kits.length === 0) return null;

  const inBag = (id) => state.cart.filter((l) => l.productId === id).reduce((n, l) => n + l.qty, 0);

  const addKit = (kit) => {
    kit.items.forEach((p) => dispatch({ type: 'cart/add', productId: p.id, qty: 1 }));
    notify(`${kit.name} kit added to your bag`);
    emit('react', 'add');
    onOpenCart();
  };

  return (
    <section className="kits" id="kits">
      <div className="container">
        <Reveal className="section-head">
          <div>
            <span className="eyebrow eyebrow-dark">Starter kits</span>
            <h2>Not sure where to start<span className="accent-dark">?</span></h2>
          </div>
          <p>Pick a goal. Each kit has everything you need for it, and a first plan to follow.</p>
        </Reveal>
        <div className="kit-grid">
          {kits.map((kit, i) => {
            const total = kit.items.reduce((n, p) => n + p.price, 0);
            const available = kit.items.every((p) => p.stock - inBag(p.id) > 0);
            return (
              <Reveal as="article" key={kit.id} className="kit" delay={i * 100}>
                <div className="kit-photos">
                  {kit.items.map((p) => (
                    <button type="button" key={p.id} onClick={() => onQuickView(p)} aria-label={`View ${p.name}`} title={p.name}>
                      <img src={p.image} alt="" loading="lazy" />
                    </button>
                  ))}
                </div>
                <span className="card-tag">{kit.level} · {kit.items.length} items</span>
                <h3>{kit.name}</h3>
                <p>{kit.pitch}</p>
                <ol>{kit.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                <div className="kit-foot">
                  <div className="price">
                    <strong>{money(total)}</strong>
                    {FREE_FROM && total >= FREE_FROM && <small>Free standard shipping</small>}
                  </div>
                  <button type="button" className="add-btn" disabled={!available} onClick={() => addKit(kit)}>
                    {available ? '+ Add kit' : 'Low on stock'}
                  </button>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
