import { useMemo } from 'react';
import { prefersReducedMotion } from '../fx/bus';

// Pointer handlers for the 3D tilt. They only write CSS variables, so React never re-renders:
// --rx / --ry are the tilt angles and --mx / --my the position of the light spot.
export default function useTilt(max = 7) {
  return useMemo(() => ({
    onPointerMove(e) {
      if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
      const el = e.currentTarget;
      const box = el.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width;
      const y = (e.clientY - box.top) / box.height;
      el.style.setProperty('--rx', `${((0.5 - y) * max).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${((x - 0.5) * max).toFixed(2)}deg`);
      el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    },
    onPointerLeave(e) {
      e.currentTarget.style.setProperty('--rx', '0deg');
      e.currentTarget.style.setProperty('--ry', '0deg');
    },
  }), [max]);
}
