// Tiny event bus for the fun stuff. Any component can fire an effect without knowing who listens:
//   emit('react', 'add')  -> the raccoon reacts (add | wish | promo | order | review | sorry)
//   emit('crash')         -> plays the crash screen
//   emit('splash')        -> replays the intro
const target = new EventTarget();

export const emit = (type, detail) => target.dispatchEvent(new CustomEvent(type, { detail }));

export function on(type, handler) {
  const listener = (e) => handler(e.detail);
  target.addEventListener(type, listener);
  return () => target.removeEventListener(type, listener);
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
