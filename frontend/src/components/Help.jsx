import { PROMO_CODES, SHIPPING_OPTIONS } from '../data/products';
import { money } from '../utils/format';
import Reveal from './Reveal';

const shipping = SHIPPING_OPTIONS.map((o) => {
  const cost = o.price ? money(o.price) : 'free';
  return `${o.label}: ${cost}${o.freeFrom ? `, or free from ${money(o.freeFrom)}` : ''} (${o.eta.toLowerCase()})`;
});

const QUESTIONS = [
  { q: 'How much is shipping, and how long does it take?', a: <ul>{shipping.map((s) => <li key={s}>{s}</li>)}</ul> },
  { q: 'Can I return something?', a: <p>Yes. Send unopened items back within 30 days, no questions asked.</p> },
  { q: 'Is this gear legal to use?', a: <p>Use it only on devices and networks you own, or have written permission to test. Testing anyone else's is against the law in most countries. If you are not sure, ask first.</p> },
  { q: 'I am new to security. What should I buy first?', a: <p>Start with a <a href="#kits">starter kit</a>. Home SOC Starter and Everyday Privacy are both made for beginners.</p> },
  { q: 'Is there a student discount?', a: <p>Yes. Enter <strong className="mono">STUDENT15</strong> in your bag for {PROMO_CODES.STUDENT15.percent}% off.</p> },
  { q: 'Is my card really charged?', a: <p>No. This is a student project, so no payment is taken and your card details never leave the page.</p> },
];

export default function Help({ onTrack }) {
  return (
    <section className="help" id="help">
      <div className="container help-inner">
        <Reveal className="help-side">
          <span className="eyebrow eyebrow-dark">Help</span>
          <h2>Good to know<span className="accent-dark">.</span></h2>
          <p>Shipping, returns and using your gear the right way.</p>
          <div className="help-track">
            <strong>Already ordered?</strong>
            <span>Check where it is with your order number and email.</span>
            <button type="button" className="btn btn-dark" onClick={onTrack}>Track my order</button>
          </div>
        </Reveal>
        <div className="faq">
          {QUESTIONS.map(({ q, a }) => (
            <details key={q}>
              <summary>{q}</summary>
              <div className="faq-body">{a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
