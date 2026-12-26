import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../fx/bus';

const COLORS = ['#d7ff3f', '#26e7ff', '#ff3df2', '#ffffff', '#ffffff'];

/**
 * Canvas of light streaks spiralling into a point, used behind the splash logo and the hero.
 * cx / cy: centre as a fraction of the canvas. rush: pulls everything in fast (the splash exit).
 */
export default function SingularityField({ count = 220, cx = 0.5, cy = 0.5, rush = false, className = '' }) {
  const ref = useRef(null);
  const rushRef = useRef(rush);
  rushRef.current = rush;

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;
    let reach = 1;
    let frame = 0;
    let last = 0;
    let lean = { x: 0, y: 0, tx: 0, ty: 0 };

    const spawn = (r) => ({
      r,
      a: Math.random() * Math.PI * 2,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      width: 0.6 + Math.random() * 1.4,
      pace: 0.6 + Math.random() * 0.8,
    });
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      reach = Math.hypot(w, h) * 0.62;
    };
    resize();
    const dots = Array.from({ length: count }, () => spawn(40 + Math.random() * reach));

    const draw = (now) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); // the first frame can be stamped before `last`
      last = now;
      const boost = rushRef.current ? 9 : 1;
      lean.x += (lean.tx - lean.x) * 0.05;
      lean.y += (lean.ty - lean.y) * 0.05;
      const ox = w * cx + lean.x;
      const oy = h * cy + lean.y;
      ctx.clearRect(0, 0, w, h);
      dots.forEach((d, i) => {
        // Closer in means faster, like a real accretion disk.
        const spin = (d.pace * 60) / Math.sqrt(d.r * 12) * boost ** 0.5;
        const sweep = Math.min(0.5, spin * 0.05 + 0.02);
        d.a += spin * dt * 0.35;
        d.r -= (10 + 2600 / d.r) * d.pace * boost * dt;
        if (d.r < 24) {
          dots[i] = spawn(rushRef.current ? 24.1 : reach * (0.55 + Math.random() * 0.45));
          return;
        }
        ctx.globalAlpha = Math.min(0.75, (d.r - 24) / 90) * Math.min(1, (reach - d.r) / 80 + 0.1);
        ctx.strokeStyle = d.color;
        ctx.lineWidth = d.width;
        ctx.beginPath();
        ctx.ellipse(ox, oy, d.r, d.r * 0.62, -0.35, d.a - sweep, d.a);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };

    // Only animate while the canvas is actually on screen.
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (!entry.isIntersecting) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    });
    io.observe(canvas);
    const onMove = (e) => {
      lean.tx = (e.clientX / window.innerWidth - 0.5) * 50;
      lean.ty = (e.clientY / window.innerHeight - 0.5) * 50;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', resize);
    };
  }, [count, cx, cy]);

  return <canvas ref={ref} className={`singularity ${className}`} aria-hidden="true" />;
}
