// Heart molecules: little hearts joined by bonds that tumble down, break apart on the floor and bounce.

const PINKS = ['#ff4f7d', '#ff2e63', '#ff7aa8', '#ff3df2', '#e0245e'];
const GRAVITY = 520;
const MAX_ATOMS = 220;
const HEART = new Path2D('M0 0.95 C-0.7 0.4 -1 0.05 -1 -0.32 C-1 -0.72 -0.7 -0.95 -0.42 -0.95 C-0.2 -0.95 -0.05 -0.8 0 -0.62 C0.05 -0.8 0.2 -0.95 0.42 -0.95 C0.7 -0.95 1 -0.72 1 -0.32 C1 0.05 0.7 0.4 0 0.95Z');

// Layouts as [x, y, size] in units of the bond length, plus which atoms are bonded.
const SHAPES = [
  { atoms: [[0, 0, 1], [-0.9, 0.65, 0.62], [0.9, 0.65, 0.62]], bonds: [[0, 1], [0, 2]] }, // water
  { atoms: [[-0.7, 0, 0.85], [0.7, 0, 0.85]], bonds: [[0, 1]] }, // pair
  { atoms: [[0, 0, 0.9], [-1, 0, 0.6], [1, 0, 0.6], [0, -1, 0.6], [0, 1, 0.6]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]] }, // methane
  { atoms: [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * Math.PI / 3), Math.sin(i * Math.PI / 3), 0.55]), bonds: [0, 1, 2, 3, 4, 5].map((i) => [i, (i + 1) % 6]) }, // benzene
];

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function createHearts(canvas) {
  const ctx = canvas.getContext('2d');
  let bodies = []; // { x, y, vx, vy, angle, spin, atoms, bonds, life, bounced }
  let couriers = []; // big hearts blown at a target; they burst on arrival
  let rainLeft = 0;
  let rainDue = 0;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let dirty = false;

  const atomCount = () => bodies.reduce((n, b) => n + b.atoms.length, 0);

  function molecule(x, y, vx, vy, scale = 1, shape = pick(SHAPES)) {
    if (atomCount() > MAX_ATOMS) return;
    const bond = rand(13, 18) * scale;
    bodies.push({
      x, y, vx, vy,
      angle: rand(0, 6.28),
      spin: rand(-3, 3),
      atoms: shape.atoms.map(([ax, ay, s]) => ({ x: ax * bond, y: ay * bond, size: s * bond * 0.62, color: pick(PINKS) })),
      bonds: shape.bonds,
      life: 1,
      bounced: 0,
    });
  }

  function burst(x, y, amount = 8, power = 260) {
    for (let i = 0; i < amount; i++) {
      const a = rand(-Math.PI, 0);
      molecule(x, y, Math.cos(a) * rand(0.3, 1) * power, Math.sin(a) * rand(0.4, 1.1) * power);
    }
  }

  // A molecule hitting the floor snaps into single hearts that fly off on their own.
  function snap(b) {
    b.atoms.forEach((atom) => {
      bodies.push({
        x: b.x + Math.cos(b.angle) * atom.x - Math.sin(b.angle) * atom.y,
        y: Math.min(h - 6, b.y + Math.sin(b.angle) * atom.x + Math.cos(b.angle) * atom.y),
        vx: b.vx * 0.4 + rand(-110, 110),
        vy: -Math.abs(b.vy) * rand(0.25, 0.55),
        angle: rand(-0.5, 0.5),
        spin: rand(-2, 2),
        atoms: [{ ...atom, x: 0, y: 0 }],
        bonds: [],
        life: 1,
        bounced: 1,
      });
    });
  }

  function heart(x, y, size, angle, color, alpha) {
    const cos = Math.cos(angle) * size * dpr;
    const sin = Math.sin(angle) * size * dpr;
    ctx.setTransform(cos, sin, -sin, cos, x * dpr, y * dpr);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fill(HEART);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(-0.48, -0.48, 0.24, 0.15, -0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    },
    molecule,
    burst,
    rain(amount) { rainLeft = Math.max(rainLeft, amount); },
    blow(x, y, target) {
      couriers.push({ x, y, fromX: x, fromY: y, target: { ...target }, t: 0, size: 9 });
    },
    clear() {
      bodies = [];
      couriers = [];
      rainLeft = 0;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
    step(dt, now) {
      if (rainLeft > 0) {
        rainDue += dt * 26;
        while (rainDue >= 1 && rainLeft > 0) {
          rainDue -= 1;
          rainLeft -= 1;
          molecule(rand(0, w), -30, rand(-30, 30), rand(40, 160), rand(0.9, 1.5));
        }
      }

      couriers = couriers.filter((c) => {
        c.t += dt / 1.1;
        const e = 1 - (1 - c.t) ** 2;
        c.x = c.fromX + (c.target.x - c.fromX) * e;
        c.y = c.fromY + (c.target.y - c.fromY) * e - Math.sin(c.t * Math.PI) * 60;
        c.size = 9 + 15 * e;
        if (Math.random() < dt * 14) molecule(c.x, c.y, rand(-30, 30), rand(-20, 30), 0.55, SHAPES[1]);
        if (c.t < 1) return true;
        burst(c.x, c.y, 9, 280);
        return false;
      });

      const snapped = [];
      bodies = bodies.filter((b) => {
        b.vy = Math.min(620, b.vy + GRAVITY * dt);
        b.vx *= 1 - 0.5 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.spin * dt;
        if (b.y > h - 8 && b.vy > 0) {
          if (b.bonds.length) {
            snapped.push(b);
            return false;
          }
          b.y = h - 8;
          b.vy *= -0.45;
          b.vx *= 0.7;
          b.spin *= 0.5;
          b.bounced += 1;
        }
        if (b.bounced) b.life -= dt * 0.75;
        return b.life > 0;
      });
      snapped.forEach(snap);

      const empty = !bodies.length && !couriers.length;
      if (empty && !dirty) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      dirty = !empty;
      if (empty) return;

      for (const b of bodies) {
        const cos = Math.cos(b.angle);
        const sin = Math.sin(b.angle);
        const at = b.atoms.map((a) => [b.x + cos * a.x - sin * a.y, b.y + sin * a.x + cos * a.y]);
        const alpha = Math.min(1, b.life * 1.6);
        if (b.bonds.length) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = alpha * 0.85;
          ctx.strokeStyle = '#ffb3cb';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          b.bonds.forEach(([i, j]) => {
            ctx.moveTo(at[i][0], at[i][1]);
            ctx.lineTo(at[j][0], at[j][1]);
          });
          ctx.stroke();
        }
        // Hearts stay nearly upright while the molecule turns, so they always read as hearts.
        b.atoms.forEach((a, i) => heart(at[i][0], at[i][1], a.size, Math.sin(b.angle) * 0.4, a.color, alpha));
      }
      for (const c of couriers) heart(c.x, c.y, c.size * (1 + Math.sin(now / 90) * 0.08), Math.sin(now / 160) * 0.2, '#ff2e63', 1);
      ctx.globalAlpha = 1;
    },
  };
}
