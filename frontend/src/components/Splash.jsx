import { useCallback, useEffect, useRef, useState } from 'react';
import { useCatalog } from '../context/CatalogContext';
import { on, prefersReducedMotion } from '../fx/bus';
import useLockBody from '../hooks/useLockBody';
import CyberLogo from './CyberLogo';
import SingularityField from './SingularityField';

const SEEN_KEY = 'void-splash-seen';
const FULL_MS = 3000; // first visit in this tab
const SHORT_MS = 1500; // reloads
const MAX_MS = 6000; // never hold the shopper longer than this, even if the API is slow
const OPEN_MS = 1100; // matches the splash-open animation

const STATUS = ['Waking the system', 'Checking your signal', 'Unlocking the vault', 'Welcome to the void'];
const WORD = [...'VOID'].map((c) => [c, '']).concat([...'iz'].map((c) => [c, 'is-small']), [...'VACCUM'].map((c) => [c, '']));

/** Intro screen: light spirals into the logo, then a hole opens up and the store is on the other side. */
export default function Splash({ onDone }) {
  const { status } = useCatalog();
  const [phase, setPhase] = useState(() => (prefersReducedMotion() ? 'gone' : 'in')); // in | open | gone
  const [progress, setProgress] = useState(0);
  const loaded = useRef(false);
  loaded.current = status !== 'loading';

  const open = useCallback(() => setPhase((p) => (p === 'in' ? 'open' : p)), []);

  useEffect(() => on('splash', () => {
    setProgress(0);
    sessionStorage.removeItem(SEEN_KEY);
    setPhase('in');
  }), []);

  // The bar runs on time but waits at 92% until the catalogue has answered.
  useEffect(() => {
    if (phase !== 'in') return undefined;
    const length = sessionStorage.getItem(SEEN_KEY) ? SHORT_MS : FULL_MS;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const elapsed = now - start;
      const ready = loaded.current || elapsed > MAX_MS;
      const pct = Math.max(0, Math.min(ready ? 100 : 92, (elapsed / length) * 100));
      setProgress(Math.round(pct));
      if (pct >= 100) open();
      else frame = requestAnimationFrame(tick);
    });
    window.addEventListener('keydown', open);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', open);
    };
  }, [phase, open]);

  useEffect(() => {
    if (phase === 'gone') {
      onDone();
      return undefined;
    }
    if (phase !== 'open') return undefined;
    sessionStorage.setItem(SEEN_KEY, '1');
    const t = setTimeout(() => setPhase('gone'), OPEN_MS);
    return () => clearTimeout(t);
  }, [phase, onDone]);

  useLockBody(phase !== 'gone');

  if (phase === 'gone') return null;
  const step = Math.min(STATUS.length - 1, Math.floor((progress / 100) * STATUS.length));

  return (
    <div className={`splash is-${phase}`} onClick={open}>
      <div className="splash-sheet">
        <SingularityField count={320} cy={0.42} rush={phase === 'open'} />
        <div className="splash-inner">
          <div className="splash-logo"><CyberLogo size={190} /></div>
          <p className="splash-word" role="img" aria-label="Void iz Vaccum">
            {WORD.map(([char, cls], i) => (
              <span key={i} className={cls} style={{ '--i': i, '--from': i % 2 ? 1 : -1 }} aria-hidden="true">{char}</span>
            ))}
          </p>
          <p className="splash-tag">Enter curious. Leave dangerous.</p>
          <div className="splash-bar" role="progressbar" aria-label="Loading the store" aria-valuenow={progress}>
            <span style={{ transform: `scaleX(${progress / 100})` }} />
          </div>
          <p className="splash-status"><span>{STATUS[step]}</span><span>{progress}%</span></p>
        </div>
        <button type="button" className="splash-skip" onClick={open}>Skip intro</button>
      </div>
      <span className="splash-wave" aria-hidden="true" />
    </div>
  );
}
