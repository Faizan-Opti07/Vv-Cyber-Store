import { useStore } from '../context/StoreContext';
import { PROMO_CODES } from '../data/products';
import { emit } from '../fx/bus';
import CyberLogo from './CyberLogo';

export default function Footer({ onTrack }) {
  const { notify } = useStore();

  const copy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      notify(`${code} copied. Paste it in your bag`);
    } catch {
      notify(`Couldn't copy. The code is ${code}`, 'warn');
    }
  };

  const replayIntro = () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    emit('splash');
  };

  return (
    <footer className="footer">
      <div className="container">
        <p className="footer-line">They only need one way in.<br /><span className="accent">Be the reason there isn't one.</span></p>
      </div>
      <div className="container footer-inner">
        <div className="footer-brand">
          <a href="#top" className="brand">
            <CyberLogo size={52} />
            <span className="brand-text">VOID<em>iz</em>VACCUM</span>
          </a>
          <p>Cyber gear for the ones who protect.</p>
        </div>
        <div className="footer-cols">
          <div><h4>Shop</h4><a href="#shop">All gear</a><a href="#kits">Starter kits</a><a href="#featured">Featured</a><a href="#reviews">Reviews</a></div>
          <div><h4>Help</h4><button type="button" className="footer-link" onClick={onTrack}>Track my order</button><a href="#help">Shipping and returns</a><a href="#signal">Newsletter</a></div>
          <div>
            <h4>Copy a code</h4>
            {Object.entries(PROMO_CODES).map(([code, { percent }]) => (
              <button type="button" key={code} className="footer-code mono" onClick={() => copy(code)}>{code} <b>−{percent}%</b></button>
            ))}
          </div>
          <div>
            <h4>The void</h4>
            <button type="button" className="footer-link" onClick={replayIntro}>Replay the intro</button>
            <button type="button" className="do-not-press" onClick={() => emit('crash')}>Do not press</button>
          </div>
        </div>
      </div>
      <div className="container footer-base">
        <span>Developed by <strong className="accent mono">SUDO_FAI</strong></span>
      </div>
    </footer>
  );
}
