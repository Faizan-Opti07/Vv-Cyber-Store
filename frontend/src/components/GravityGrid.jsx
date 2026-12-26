import { useEffect, useRef } from 'react';
import { on, prefersReducedMotion } from '../fx/bus';

const CELL = 46; // px between grid lines
const STEP = 23; // px between the points that let a line bend
const REACH = 210; // how far the cursor's gravity is felt
const PULL = 34; // how far it can drag the grid
const PACKETS = 16;
const RING_S = 1.3;

/**
 * The backdrop of the shop: a grid that sinks towards the cursor like space around a black hole, with
 * data packets running along its lines. Adding to the bag or the wishlist sends a shockwave through it.
 * It only runs while the shop is on screen, and stays a still grid for people who prefer less motion.
 */
export default function GravityGrid() {
  const layerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const layer = layerRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const still = prefersReducedMotion();
    const well = { x: 0, y: 0, mass: 0 };
    const cursor = { x: 0, y: 0, active: false };
    let rings = [];
    let packets = [];
    let w = 0;
    let h = 0;
    let shift = 0; // keeps the lines fixed to the page while the canvas stays fixed to the window
    let raf = 0;
    let last = 0;

    const spawn = (p = {}) => Object.assign(p, {
      across: Math.random() < 0.5,
      line: Math.random(),
      at: -Math.random() * 500,
      speed: 90 + Math.random() * 170,
      size: 40 + Math.random() * 60,
    });

    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // Where a grid point ends up once the well and any shockwaves have moved it.
    const bend = (x, y) => {
      let ox = x;
      let oy = y;
      const dx = well.x - x;
      const dy = well.y - y;
      const d = Math.hypot(dx, dy);
      if (well.mass > 0.01 && d < REACH && d > 0.1) {
        const pull = Math.min(d * 0.8, PULL * well.mass * (1 - d / REACH) ** 2 * 2.2);
        ox += (dx / d) * pull;
        oy += (dy / d) * pull;
      }
      rings.forEach((r) => {
        const rx = x - r.x;
        const ry = y - r.y;
        const rd = Math.hypot(rx, ry) || 1;
        const near = 1 - Math.abs(rd - r.age * 620) / 80;
        if (near <= 0) return;
        const push = near * 16 * (1 - r.age / RING_S);
        ox += (rx / rd) * push;
        oy += (ry / rd) * push;
      });
      return [ox, oy];
    };

    const trace = (across, fixed, from, to) => {
      for (let t = from; ; t = Math.min(to, t + STEP)) {
        const [x, y] = across ? bend(t, fixed) : bend(fixed, t);
        if (t === from) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        if (t >= to) break;
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const top = shift - CELL;
      ctx.beginPath();
      for (let y = top; y <= h + CELL; y += CELL) trace(true, y, 0, w);
      for (let x = CELL / 2; x <= w; x += CELL) trace(false, x, top, h + CELL);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(14, 15, 12, 0.085)';
      ctx.stroke();

      // The same lines again, lit up around the cursor.
      if (well.mass > 0.02) {
        const glow = ctx.createRadialGradient(well.x, well.y, 0, well.x, well.y, REACH);
        glow.addColorStop(0, `rgba(120, 160, 0, ${0.75 * well.mass})`);
        glow.addColorStop(1, 'rgba(120, 160, 0, 0)');
        ctx.beginPath();
        const x0 = Math.max(0, well.x - REACH);
        const x1 = Math.min(w, well.x + REACH);
        for (let y = top; y <= h + CELL; y += CELL) if (Math.abs(y - well.y) < REACH) trace(true, y, x0, x1);
        for (let x = CELL / 2; x <= w; x += CELL) if (Math.abs(x - well.x) < REACH) trace(false, x, well.y - REACH, well.y + REACH);
        ctx.strokeStyle = glow;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      ctx.lineCap = 'round';
      packets.forEach((p) => {
        const count = Math.floor((p.across ? h : w) / CELL);
        const fixed = p.across ? shift + Math.floor(p.line * count) * CELL : CELL / 2 + Math.floor(p.line * count) * CELL;
        const [hx, hy] = p.across ? bend(p.at, fixed) : bend(fixed, p.at);
        ctx.beginPath();
        trace(p.across, fixed, p.at - p.size, p.at);
        ctx.strokeStyle = 'rgba(166, 210, 0, 0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#0e0f0c';
        ctx.fillRect(hx - 3, hy - 3, 6, 6);
        ctx.fillStyle = '#d7ff3f';
        ctx.fillRect(hx - 1.7, hy - 1.7, 3.4, 3.4);
      });

      rings.forEach((r) => {
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.age * 620, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(166, 210, 0, ${0.7 * (1 - r.age / RING_S)})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      });
    };

    const frame = (now) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      const top = layer.getBoundingClientRect().top;
      shift = ((top % CELL) + CELL) % CELL;
      const k = 1 - Math.exp(-9 * dt);
      well.x += (cursor.x - well.x) * k;
      well.y += (cursor.y - canvas.getBoundingClientRect().top - well.y) * k;
      well.mass += ((cursor.active ? 1 : 0) - well.mass) * k * 0.6;
      rings = rings.filter((r) => { r.age += dt; return r.age < RING_S; });
      packets.forEach((p) => {
        p.at += p.speed * dt;
        if (p.at - p.size > (p.across ? w : h)) spawn(p);
      });
      draw();
      raf = requestAnimationFrame(frame);
    };

    const onMove = (e) => {
      cursor.x = e.clientX;
      cursor.y = e.clientY;
      cursor.active = e.pointerType === 'mouse';
    };
    const onLeave = () => { cursor.active = false; };

    resize();
    const sizes = new ResizeObserver(() => { resize(); if (still) draw(); });
    sizes.observe(canvas);
    if (still) {
      draw();
      return () => sizes.disconnect();
    }

    packets = Array.from({ length: PACKETS }, () => spawn());
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (!entry.isIntersecting) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    });
    seen.observe(layer);
    const offReact = on('react', (type) => {
      if (type === 'add' || type === 'wish') rings.push({ x: cursor.x, y: cursor.y - canvas.getBoundingClientRect().top, age: 0 });
    });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      sizes.disconnect();
      seen.disconnect();
      offReact();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div ref={layerRef} className="gravity" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
