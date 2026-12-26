import { useEffect, useRef, useState } from 'react';
import { on, prefersReducedMotion } from '../fx/bus';
import { COATS, DEFAULT_PREFS, coatVars } from '../raccoon/coats';
import { createRaccoon } from '../raccoon/engine';
import RaccoonArt from './RaccoonArt';

const STORAGE_KEY = 'void-raccoon-v1';

function loadPrefs() {
  // People who ask their system for less motion get the raccoon off until they switch him on.
  const defaults = { ...DEFAULT_PREFS, enabled: !prefersReducedMotion() };
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return defaults; // ignore corrupt storage
  }
}

/** The store pet and its settings panel. `awake` keeps him offstage until the splash has finished. */
export default function Raccoon({ awake }) {
  const rootRef = useRef(null);
  const bubbleRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const uiRef = useRef(null);
  const [prefs, setPrefs] = useState(loadPrefs);
  const [open, setOpen] = useState(false);
  const live = awake && prefs.enabled;

  useEffect(() => {
    const engine = createRaccoon({ root: rootRef.current, bubble: bubbleRef.current, canvas: canvasRef.current });
    engineRef.current = engine;
    const off = on('react', engine.react);
    return () => {
      off();
      engine.stop();
    };
  }, []);

  useEffect(() => engineRef.current.setRoam(prefs.roam), [prefs.roam]);

  useEffect(() => {
    if (live) engineRef.current.start();
    else engineRef.current.stop();
  }, [live]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);

  // Close the panel with Escape or a click outside it.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    const onDown = (e) => !uiRef.current?.contains(e.target) && setOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const set = (patch) => setPrefs((prev) => ({ ...prev, ...patch }));
  const vars = coatVars(prefs.coat, prefs.accent);

  return (
    <>
      <canvas ref={canvasRef} className="pet-hearts" aria-hidden="true" />
      <div ref={rootRef} className="pet" style={vars} aria-hidden="true" hidden>
        <span className="pet-disc" />
        <RaccoonArt />
        <span ref={bubbleRef} className="pet-bubble" />
      </div>

      <div className="pet-ui" ref={uiRef} style={vars}>
        {open && (
          <div className="pet-panel" role="dialog" aria-label="Raccoon settings">
            <div className="pet-panel-head">
              <strong>Bandit, head of security</strong>
              <label className="pet-switch">
                <input
                  type="checkbox"
                  role="switch"
                  checked={prefs.enabled}
                  onChange={(e) => set({ enabled: e.target.checked })}
                  aria-label="Show the raccoon"
                />
                <span />
              </label>
            </div>

            <div className="pet-row">
              <button type="button" className="pet-act" disabled={!prefs.enabled} onClick={() => engineRef.current.dance()}>♫ Dance</button>
              <button type="button" className="pet-act is-kiss" disabled={!prefs.enabled} onClick={() => engineRef.current.kiss()}>♥ Kiss</button>
            </div>

            <span className="pet-label">Roams</span>
            <div className="pet-row">
              {[['floor', 'On the floor'], ['follow', 'With my cursor']].map(([id, label]) => (
                <button key={id} type="button" className={`pet-opt ${prefs.roam === id ? 'is-active' : ''}`} aria-pressed={prefs.roam === id} onClick={() => set({ roam: id })}>
                  {label}
                </button>
              ))}
            </div>

            <span className="pet-label">Coat</span>
            <div className="pet-coats">
              {COATS.map((c) => (
                <button key={c.id} type="button" className={`pet-opt ${prefs.coat === c.id ? 'is-active' : ''}`} aria-pressed={prefs.coat === c.id} onClick={() => set({ coat: c.id })}>
                  <i style={{ background: `linear-gradient(90deg, ${c.fur} 0 50%, ${c.dark} 50% 100%)` }} />
                  {c.label}
                </button>
              ))}
            </div>
            <label className="pet-opt pet-color">
              <i style={{ background: prefs.accent }} />
              Collar colour
              <input type="color" value={prefs.accent} onChange={(e) => set({ accent: e.target.value })} aria-label="Collar colour" />
            </label>
            <p className="pet-hint">Tap him for a kiss. He also reacts to your bag.</p>
          </div>
        )}

        <button
          type="button"
          className={`pet-fab ${prefs.enabled ? 'is-on' : ''}`}
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label="Raccoon settings"
          title="Raccoon settings"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9.5 4 3.5Q7.5 3 9.5 6.5ZM20 9.5 20 3.5Q16.5 3 14.5 6.5Z" className="fab-fur" />
            <path d="M12 5.5c5 0 8 3 9.5 8-3 1.2-5 3-6.5 5.5-1.5 2-4.5 2-6 0-1.5-2.5-3.5-4.3-6.5-5.5C4 8.5 7 5.5 12 5.5Z" className="fab-fur" />
            <path d="M11 11.5C9 8.5 5.5 9 3.5 13l5.5 4ZM13 11.5c2-3 5.5-2.5 7.5 1.5L15 17Z" className="fab-light" />
            <path d="M11 13C9 10.5 6 11 4 13.5c2 2 5 2.5 6.5 1.5ZM13 13c2-2.5 5-2 7 .5-2 2-5 2.5-6.5 1.5Z" className="fab-mask" />
            <ellipse cx="12" cy="17.5" rx="2.8" ry="2.6" className="fab-light" />
            <circle cx="8.5" cy="13" r=".7" className="fab-eye" /><circle cx="15.5" cy="13" r=".7" className="fab-eye" />
            <ellipse cx="12" cy="16.5" rx="1.3" ry="1" className="fab-mask" />
          </svg>
        </button>
      </div>
    </>
  );
}
