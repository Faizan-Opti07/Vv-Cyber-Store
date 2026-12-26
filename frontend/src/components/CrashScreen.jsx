import { useCallback, useEffect, useRef, useState } from 'react';
import { emit, on } from '../fx/bus';
import useLockBody from '../hooks/useLockBody';
import { coatVars, DEFAULT_PREFS } from '../raccoon/coats';
import RaccoonArt from './RaccoonArt';

const CRASH_AFTER_MS = 7000; // counted from the moment the shopper is just browsing
const RETRY_MS = 3000;
const TREMOR_MS = 900;
const LINE_MS = 260;
const STEP_MS = 420;
const OFF_MS = 800;
const SEEN_KEY = 'void-crash-seen';

const LOG = [
  ['    0.000000', '', 'VOID-OS 6.6.0-void booted, all systems smug'],
  ['    7.104211', 'WARN', 'chewing noises detected near eth0'],
  ['    7.104240', 'WARN', 'packet loss: 12% ... 58% ... crunch'],
  ['    7.104301', 'ERR', 'segfault at 0x00000000 in void_iz_vaccum.sys'],
  ['    7.104355', 'ERR', 'event horizon breached, light is leaking'],
  ['    7.104412', 'FATAL', 'kernel panic: attempted to eat init'],
  ['    7.104468', 'INFO', 'suspect identified: raccoon.ko (still chewing)'],
];
const BOOT = ['Splicing the cable', 'Re-sealing the event horizon', 'Restoring your bag', 'Confiscating the snacks'];

/**
 * Fake kernel panic, played once per visit. The page shakes, Bandit is caught with the network cable, and
 * plugging it back in reboots the store. Nothing is actually broken.
 * `armed` is false while the shopper is busy (splash, bag, checkout, product view), so it never interrupts them.
 */
export default function CrashScreen({ armed }) {
  const [phase, setPhase] = useState('idle'); // idle | tremor | panic | boot | off
  const [lines, setLines] = useState(0);
  const [step, setStep] = useState(0);
  const cameFrom = useRef(null);

  const crash = useCallback(() => {
    sessionStorage.setItem(SEEN_KEY, '1');
    setLines(0);
    setStep(0);
    setPhase((p) => {
      if (p !== 'idle') return p;
      cameFrom.current = document.activeElement;
      return 'tremor';
    });
  }, []);
  const reboot = useCallback(() => setPhase((p) => (p === 'panic' ? 'boot' : p)), []);
  const skip = useCallback(() => setPhase((p) => (p === 'panic' || p === 'boot' ? 'off' : p)), []);

  useEffect(() => on('crash', crash), [crash]);

  // First crash of the visit. If someone is typing, wait and try again.
  useEffect(() => {
    if (!armed || sessionStorage.getItem(SEEN_KEY)) return undefined;
    let timer;
    const attempt = () => {
      if (sessionStorage.getItem(SEEN_KEY)) return;
      if (document.activeElement?.matches('input, textarea, select')) timer = setTimeout(attempt, RETRY_MS);
      else crash();
    };
    timer = setTimeout(attempt, CRASH_AFTER_MS);
    return () => clearTimeout(timer);
  }, [armed, crash]);

  useEffect(() => {
    if (phase === 'tremor') {
      const root = document.getElementById('root');
      root.classList.add('is-tremor');
      const t = setTimeout(() => setPhase('panic'), TREMOR_MS);
      return () => { clearTimeout(t); root.classList.remove('is-tremor'); };
    }
    if (phase === 'panic') {
      const t = setInterval(() => setLines((n) => Math.min(LOG.length, n + 1)), LINE_MS);
      return () => clearInterval(t);
    }
    if (phase === 'boot') {
      const t = setInterval(() => setStep((n) => n + 1), STEP_MS);
      return () => clearInterval(t);
    }
    if (phase === 'off') {
      const t = setTimeout(() => {
        setPhase('idle');
        cameFrom.current?.focus?.({ preventScroll: true });
        emit('react', 'sorry');
      }, OFF_MS);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [phase]);

  useEffect(() => {
    if (step > BOOT.length) setPhase((p) => (p === 'boot' ? 'off' : p));
  }, [step]);

  useEffect(() => {
    if (phase !== 'panic' && phase !== 'boot') return undefined;
    const onKey = (e) => {
      if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return;
      if (e.key === 'Escape') {
        skip();
        return;
      }
      if (e.target.closest?.('.crash-skip')) return; // let Enter press the focused skip button
      e.preventDefault();
      reboot();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, reboot, skip]);

  useLockBody(phase !== 'idle');

  if (phase === 'idle' || phase === 'tremor') return null;
  const fixed = phase !== 'panic';

  return (
    <div className={`crash is-${phase}`} role="alertdialog" aria-modal="true" aria-labelledby="crash-title" aria-describedby="crash-note">
      <div className="crash-scan" aria-hidden="true" />
      <div className="crash-inner">
        <div className="crash-main">
          <p className="crash-code">{fixed ? 'RECOVERY MODE' : 'STOP 0xDEAD_VOID · CABLE_NOT_FOUND'}</p>
          <h1 id="crash-title" className="crash-title" data-text={fixed ? 'REBOOTING' : 'SYSTEM FAILURE'}>
            {fixed ? 'REBOOTING' : 'SYSTEM FAILURE'}
          </h1>

          {fixed ? (
            <ul className="crash-boot">
              {BOOT.map((label, i) => (
                <li key={label} className={i < step ? 'is-done' : i === step ? 'is-now' : ''}>
                  <span>{label}</span><span>{i < step ? 'OK' : i === step ? '···' : ''}</span>
                </li>
              ))}
            </ul>
          ) : (
            <pre className="crash-log" aria-hidden="true">
              {LOG.slice(0, lines).map(([time, level, text]) => (
                <span key={time} className="crash-line">
                  <i>[{time}]</i> {level && <b className={`lv-${level.toLowerCase()}`}>{level.padEnd(5)} </b>}{text}{'\n'}
                </span>
              ))}
              <span className="crash-caret">█</span>
            </pre>
          )}

          <div className="crash-meter" aria-hidden="true">
            <span style={{ transform: `scaleX(${fixed ? Math.min(1, step / BOOT.length) : lines / LOG.length})` }} />
          </div>
          <p id="crash-note" className="crash-note">
            {fixed
              ? 'Your bag and wishlist are exactly where you left them.'
              : 'Relax, it is a prank and your bag is safe. Bandit just got hungry. Press any key or plug the cable back in.'}
          </p>
          <div className="crash-actions">
            <button type="button" className="crash-btn" onClick={reboot} disabled={fixed} autoFocus>
              {fixed ? 'Cable connected' : 'Plug it back in'}
            </button>
            <button type="button" className="crash-skip" onClick={skip}>Skip</button>
          </div>
        </div>

        <div className="crash-scene" style={coatVars(DEFAULT_PREFS.coat, '#ff3d5a')} aria-hidden="true">
          <RaccoonArt />
          <svg className="crash-cable" viewBox="0 0 200 220">
            <path d="M-170 214 C-70 226 -10 214 30 196 S54 176 62 170" />
            <path d="M138 170 C146 176 150 186 176 198 S270 226 400 212" />
            <path className="crash-splice" d="M62 170 Q100 184 138 170" />
            <g className="crash-sparks">
              <path d="M76 158 L88 148 L86 160 L100 152" />
              <path d="M124 158 L112 146 L114 162 L102 168" />
              <path d="M96 176 L104 186 L98 190" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
