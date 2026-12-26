import { hexToRgb } from './themes';

// ---- Tuning ---------------------------------------------------------------------------------
const POINTS = 64; // body points, head first
const GAP = 4.6; // px between body points (body length is about POINTS * GAP)
const HOVER_R = 78; // the head circles the cursor at about this distance and never lands on it
const ORBIT_SPEED = 1.6; // rad/s around the cursor
const MAX_SPEED = 900; // px/s while travelling to a far-away cursor
const STEER = 5.5; // how quickly velocity follows the desired velocity (higher = snappier)
const HEAD_SCALE = 1.3;
const MAX_SPARKS = 90;
const DARK_RIM = 'rgba(8,10,6,0.45)';
// Wing pairs: the body point each grows from, its size (1 = the outline below) and a flap phase offset.
const WINGS = [
  { at: 9, scale: 0.68, phase: 0 }, // main pair behind the head
  { at: 47, scale: 0.46, phase: 1.5 }, // smaller pair near the tail
];
const LEG_AT = [18, 33]; // body points of the two leg pairs
const MAX_FLAKES = 140;
const FLAKE_RATE = 55; // falling ice particles per second (more when it flies fast)
const GRAVITY = 150; // px/s^2
const FALL_MAX = 120; // px/s terminal fall speed

// Wing outline in wing space: a = along the body (positive toward the head), b = outward from the body edge.
const WING_ROOT = [3, 0];
const WING_WRIST = [6, 26];
const WING_TIPS = [[16, 40], [-4, 52], [-22, 46], [-36, 31]];
const WING_BACK = [-30, 2];

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function buildPalette(stops) {
  const rgb = stops.map(hexToRgb);
  return Array.from({ length: POINTS }, (_, i) => {
    const pos = (i / (POINTS - 1)) * (rgb.length - 1);
    const k = Math.min(rgb.length - 2, Math.floor(pos));
    const f = pos - k;
    const c = rgb[k].map((v, j) => Math.round(v + (rgb[k + 1][j] - v) * f));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  });
}

/**
 * A small canvas dragon that flies after the pointer. It circles the cursor at HOVER_R instead of
 * reaching it, so it hovers around the pointer like it is flying on its own axis.
 * Looks: a crystalline ice dragon with flapping ice wings, a shard crest, glowing eyes and drifting frost.
 */
export function createDragon(canvas) {
  const ctx = canvas.getContext('2d');
  const pts = Array.from({ length: POINTS }, () => ({ x: 0, y: 0 })); // follow-the-leader chain
  const body = Array.from({ length: POINTS }, () => ({ x: 0, y: 0, tx: 1, ty: 0, nx: 0, ny: 1 })); // drawn points
  const sparks = [];
  const flakes = []; // ice particles that fall under gravity
  let flakeDue = 0;
  const head = pts[0];
  const vel = { x: 0, y: 0 };
  const cursor = { x: 0, y: 0 };

  let w = 0;
  let h = 0;
  let dpr = 1;
  let heading = 0;
  let wavePhase = 0;
  let orbit = 0;
  let theme = null;
  let palette = [];
  let raf = 0;
  let last = 0;
  let running = false;

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  };

  // Enter from the left edge and head for the middle of the screen until the pointer shows up.
  const reset = () => {
    head.x = -40;
    head.y = h * 0.4;
    vel.x = 220;
    vel.y = 0;
    heading = 0;
    cursor.x = w / 2;
    cursor.y = h / 2;
    pts.forEach((p, i) => {
      p.x = head.x - i * GAP;
      p.y = head.y;
    });
    sparks.length = 0;
    flakes.length = 0;
    flakeDue = 0;
  };

  const onPointer = (e) => {
    cursor.x = e.clientX;
    cursor.y = e.clientY;
  };

  // ---- Simulation ---------------------------------------------------------------------------
  function update(dt, now) {
    const sec = now / 1000;

    // Target: a point on a slowly turning ellipse around the cursor.
    orbit += dt * ORBIT_SPEED;
    const r = HOVER_R * (1 + 0.18 * Math.sin(sec * 0.9));
    const tilt = sec * 0.3;
    const ox = Math.cos(orbit) * r;
    const oy = Math.sin(orbit) * r * 0.72;
    const tx = cursor.x + ox * Math.cos(tilt) - oy * Math.sin(tilt);
    const ty = cursor.y + ox * Math.sin(tilt) + oy * Math.cos(tilt);

    // Steer: fly straight at the target when far, ease off as it gets close.
    const dx = tx - head.x;
    const dy = ty - head.y;
    const dist = Math.hypot(dx, dy) || 1;
    const want = Math.min(MAX_SPEED, dist * 5);
    const k = 1 - Math.exp(-STEER * dt);
    vel.x += ((dx / dist) * want - vel.x) * k;
    vel.y += ((dy / dist) * want - vel.y) * k;
    head.x += vel.x * dt;
    head.y += vel.y * dt;

    const speed = Math.hypot(vel.x, vel.y);
    if (speed > 15) heading += wrapAngle(Math.atan2(vel.y, vel.x) - heading) * (1 - Math.exp(-9 * dt));

    // Each point keeps a fixed distance from the one in front of it.
    for (let i = 1; i < POINTS; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const bx = b.x - a.x;
      const by = b.y - a.y;
      const d = Math.hypot(bx, by) || 1;
      b.x = a.x + (bx / d) * GAP;
      b.y = a.y + (by / d) * GAP;
    }

    // Swimming wave along the body, bigger when it flies faster and toward the tail.
    const speedNorm = Math.min(1, speed / 500);
    wavePhase += dt * (4 + speedNorm * 6);
    const amp = 1.4 + speedNorm * 4.6;
    for (let i = 0; i < POINTS; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(POINTS - 1, i + 1)];
      let tx2 = prev.x - next.x; // points from the tail toward the head
      let ty2 = prev.y - next.y;
      const len = Math.hypot(tx2, ty2) || 1;
      tx2 /= len;
      ty2 /= len;
      const u = i / (POINTS - 1);
      const off = Math.sin(wavePhase - i * 0.42) * amp * (0.2 + 0.8 * u);
      const q = body[i];
      q.tx = tx2;
      q.ty = ty2;
      q.nx = -ty2;
      q.ny = tx2;
      q.x = pts[i].x + q.nx * off;
      q.y = pts[i].y + q.ny * off;
    }

    // Frost shed from the body: mostly specks, some four-point sparkles, drifting slowly downward.
    if (sparks.length < MAX_SPARKS && Math.random() < 0.55 + speedNorm * 0.6) {
      const p = body[1 + Math.floor(Math.random() * (POINTS - 1))];
      sparks.push({
        x: p.x + (Math.random() - 0.5) * 10,
        y: p.y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 28,
        vy: (Math.random() - 0.5) * 14 + 12,
        life: 1,
        fade: 0.5 + Math.random() * 0.6,
        size: 0.8 + Math.random() * 1.6,
        star: Math.random() < 0.25,
      });
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt * s.fade;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }

    // Falling ice: shed from the wings and body, then dropped by gravity with a little sideways sway.
    flakeDue += dt * (FLAKE_RATE + speedNorm * 45);
    while (flakeDue >= 1 && flakes.length < MAX_FLAKES) {
      flakeDue -= 1;
      let x;
      let y;
      if (Math.random() < 0.6) {
        const wing = WINGS[Math.random() < 0.65 ? 0 : 1];
        const q = body[wing.at];
        const side = Math.random() < 0.5 ? -1 : 1;
        const out = (8 + Math.random() * 40) * wing.scale + radius(wing.at / (POINTS - 1));
        const along = (Math.random() - 0.7) * 30 * wing.scale;
        x = q.x + q.nx * side * out + q.tx * along;
        y = q.y + q.ny * side * out + q.ty * along;
      } else {
        const q = body[Math.floor(Math.random() * POINTS)];
        x = q.x + (Math.random() - 0.5) * 8;
        y = q.y + (Math.random() - 0.5) * 8;
      }
      flakes.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 24,
        vy: 8 + Math.random() * 24,
        sway: 6 + Math.random() * 14,
        swayRate: 2 + Math.random() * 3,
        seed: Math.random() * 6.28,
        life: 1,
        fade: 0.35 + Math.random() * 0.3,
        size: 1 + Math.random() * 1.8,
        kind: Math.floor(Math.random() * 3), // 0 speck, 1 crystal, 2 sparkle
        spin: (Math.random() - 0.5) * 4,
        angle: Math.random() * 6.28,
      });
    }
    flakeDue = Math.min(flakeDue, 3);
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.vy = Math.min(FALL_MAX, f.vy + GRAVITY * dt);
      f.x += (f.vx + Math.sin(sec * f.swayRate + f.seed) * f.sway) * dt;
      f.y += f.vy * dt;
      f.angle += f.spin * dt;
      f.life -= dt * f.fade;
      if (f.life <= 0 || f.y > h + 20) flakes.splice(i, 1);
    }
  }

  // ---- Drawing ------------------------------------------------------------------------------
  const radius = (u) => 1.1 + 4.6 * Math.pow(1 - u, 0.9);

  function colorsFor(now) {
    if (!theme.rainbow) {
      return { palette, accent: theme.accent, eye: theme.eye, glow: theme.glow, rim: theme.rim || DARK_RIM };
    }
    const hue = (now * 0.06) % 360;
    return {
      palette: Array.from({ length: POINTS }, (_, i) => `hsl(${(hue + i * 3) % 360} 100% 60%)`),
      accent: `hsl(${(hue + 190) % 360} 100% 72%)`,
      eye: '#ffffff',
      glow: `hsl(${hue} 100% 60%)`,
      rim: DARK_RIM,
    };
  }

  // Adds a sharp ice shard (a thin triangle) to the current path.
  function shard(x, y, angle, length, width) {
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    ctx.moveTo(x + nx * width, y + ny * width);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.lineTo(x - nx * width, y - ny * width);
    ctx.closePath();
  }

  function paintShards(c) {
    ctx.fillStyle = c.accent;
    ctx.globalAlpha = 0.5;
    ctx.fill();
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 0.7;
    ctx.lineJoin = 'miter';
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawFrost(c) {
    ctx.strokeStyle = c.accent;
    ctx.fillStyle = c.accent;
    ctx.lineWidth = 0.7;
    ctx.lineCap = 'round';
    for (const s of sparks) {
      ctx.globalAlpha = Math.max(0, s.life) * 0.9;
      if (s.star) {
        const l = s.size * 2.4;
        ctx.beginPath();
        ctx.moveTo(s.x - l, s.y);
        ctx.lineTo(s.x + l, s.y);
        ctx.moveTo(s.x, s.y - l);
        ctx.lineTo(s.x, s.y + l);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Falling ice: specks, little diamond crystals and four-point sparkles that spin as they drop.
  function drawFlakes(c) {
    ctx.fillStyle = c.accent;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 0.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    for (const f of flakes) {
      ctx.globalAlpha = Math.min(1, f.life * 1.4) * 0.9;
      if (f.kind === 0) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      const cos = Math.cos(f.angle);
      const sin = Math.sin(f.angle);
      const rot = (px, py) => [f.x + px * cos - py * sin, f.y + px * sin + py * cos];
      ctx.beginPath();
      if (f.kind === 1) {
        const l = f.size * 1.9;
        const wd = f.size * 0.95;
        const pts4 = [rot(0, -l), rot(wd, 0), rot(0, l), rot(-wd, 0)];
        ctx.moveTo(pts4[0][0], pts4[0][1]);
        for (let i = 1; i < 4; i++) ctx.lineTo(pts4[i][0], pts4[i][1]);
        ctx.closePath();
        ctx.fill();
      } else {
        const l = f.size * 2.4;
        const [ax, ay] = rot(-l, 0);
        const [bx, by] = rot(l, 0);
        const [cx, cy] = rot(0, -l);
        const [dx, dy] = rot(0, l);
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.moveTo(cx, cy);
        ctx.lineTo(dx, dy);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawLegs(c, idx) {
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const p = body[idx];
    const r = radius(idx / (POINTS - 1));
    for (const side of [-1, 1]) {
      const swing = Math.sin(wavePhase * 1.3 + idx * 0.7 + (side > 0 ? 0 : 1.6)) * 2.6;
      const sx = p.x + p.nx * side * r * 0.7;
      const sy = p.y + p.ny * side * r * 0.7;
      const kx = sx + p.nx * side * (r + 3) - p.tx * (2 - swing);
      const ky = sy + p.ny * side * (r + 3) - p.ty * (2 - swing);
      const fx = kx + p.nx * side * 3.2 - p.tx * (4 - swing * 1.4);
      const fy = ky + p.ny * side * 3.2 - p.ty * (4 - swing * 1.4);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(kx, ky);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      // three little claws
      for (const spread of [-0.7, 0, 0.7]) {
        const a = Math.atan2(fy - ky, fx - kx) + spread;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + Math.cos(a) * 2.6, fy + Math.sin(a) * 2.6);
        ctx.stroke();
      }
    }
  }

  // A pair of large ice-crystal wings. Seen from above, a flap shows up as the wings
  // reaching out and pulling in (and sweeping slightly back and forth).
  function drawWings(c, { at, scale, phase }) {
    const q = body[at];
    const r = radius(at / (POINTS - 1));
    const flap = Math.sin(wavePhase * 0.9 + phase);
    const span = 0.66 + 0.34 * (0.5 + 0.5 * flap);
    const sweep = flap * 0.22;

    for (const s of [-1, 1]) {
      // wing space -> screen
      const P = ([a, b]) => {
        const bb = b * span * scale;
        const aa = a * scale - sweep * bb;
        return [q.x + q.tx * aa + q.nx * s * (r + bb), q.y + q.ty * aa + q.ny * s * (r + bb)];
      };
      const root = P(WING_ROOT);
      const wrist = P(WING_WRIST);
      const tips = WING_TIPS.map(P);
      const back = P(WING_BACK);
      // scalloped edge between fingertips: the control point is pulled in toward the wrist
      const scallop = (from, to, pull) => [
        (from[0] + to[0]) / 2 + (wrist[0] - (from[0] + to[0]) / 2) * pull,
        (from[1] + to[1]) / 2 + (wrist[1] - (from[1] + to[1]) / 2) * pull,
      ];

      ctx.beginPath();
      ctx.moveTo(root[0], root[1]);
      ctx.lineTo(wrist[0], wrist[1]);
      ctx.lineTo(tips[0][0], tips[0][1]);
      for (let i = 0; i < tips.length - 1; i++) {
        const m = scallop(tips[i], tips[i + 1], 0.3);
        ctx.quadraticCurveTo(m[0], m[1], tips[i + 1][0], tips[i + 1][1]);
      }
      const m = scallop(tips[tips.length - 1], back, 0.25);
      ctx.quadraticCurveTo(m[0], m[1], back[0], back[1]);
      ctx.closePath();

      // translucent membrane that fades toward the tips
      const tipMid = P([-10, 50]);
      const fill = ctx.createLinearGradient(root[0], root[1], tipMid[0], tipMid[1]);
      fill.addColorStop(0, c.palette[at]);
      fill.addColorStop(1, c.accent);
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.shadowColor = c.glow;
      ctx.shadowBlur = 8 * dpr;
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.2;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.shadowBlur = 0;

      // finger bones with a bright arm
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const t of tips) {
        ctx.moveTo(wrist[0], wrist[1]);
        ctx.lineTo(t[0], t[1]);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(root[0], root[1]);
      ctx.lineTo(wrist[0], wrist[1]);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(wrist[0], wrist[1], 1.2 + scale * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crystal fan at the end of the tail.
  function drawTail(c) {
    const t = body[POINTS - 1];
    const dir = Math.atan2(-t.ty, -t.tx); // pointing away from the body
    const fan = [
      [-0.9, 10],
      [-0.45, 16],
      [0, 22],
      [0.45, 16],
      [0.9, 10],
    ];
    ctx.beginPath();
    fan.forEach(([spread, len], n) => {
      const flutter = Math.sin(wavePhase * 1.4 + n) * 0.22;
      shard(t.x, t.y, dir + spread + flutter, len, 2);
    });
    paintShards(c);
  }

  // Ice shards standing out from both sides of the spine, longest around the neck (the mane).
  function drawSpineShards(c) {
    ctx.beginPath();
    for (let i = 2; i < POINTS - 2; i += 3) {
      const q = body[i];
      const u = i / (POINTS - 1);
      const r = radius(u);
      const len = r * (1.5 + 1.5 * (1 - u)) * (i % 6 === 2 ? 1.25 : 0.9);
      for (const s of [-1, 1]) {
        const dx = q.nx * s * 0.55 - q.tx * 0.85;
        const dy = q.ny * s * 0.55 - q.ty * 0.85;
        shard(q.x + q.nx * s * r * 0.75, q.y + q.ny * s * r * 0.75, Math.atan2(dy, dx), len, r * 0.28);
      }
    }
    paintShards(c);
  }

  function drawHead(c) {
    const p = body[0];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(heading);
    ctx.scale(HEAD_SCALE, HEAD_SCALE);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    ctx.shadowBlur = 0;

    // long flowing whiskers and mane strands
    for (const s of [-1, 1]) {
      const f = Math.sin(wavePhase * 0.9 + (s > 0 ? 0 : 1.5)) * 3;
      ctx.strokeStyle = c.accent;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(14, s * 1.4);
      ctx.bezierCurveTo(22, s * (4 + f * 0.3), 27, s * (12 + f), 15, s * (23 + f * 1.4));
      ctx.stroke();
      ctx.lineWidth = 0.9;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(-3, s * 3);
      ctx.quadraticCurveTo(-11, s * (5 + f * 0.4), -22, s * (4 + f));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // crown of long shards sweeping back, plus frilled cheek fins
    ctx.beginPath();
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const flutter = Math.sin(wavePhase * 0.8 + k + (s > 0 ? 0 : 2)) * 0.06;
        shard(-3, s * (2 + k * 1.1), Math.PI + s * (0.22 + k * 0.2 + flutter), 22 - k * 2.5, 1.6);
      }
      for (let k = 0; k < 3; k++) {
        shard(-1 - k * 1.6, s * 6.6, s * (2.2 + k * 0.25), 8 - k * 1.6, 1.3);
      }
    }
    paintShards(c);

    // angular antlers with a branch
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 1.7;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-2, s * 3.2);
      ctx.lineTo(-8, s * 6.5);
      ctx.lineTo(-15, s * 7.5);
      ctx.lineTo(-22, s * 5.5);
      ctx.moveTo(-8, s * 6.5);
      ctx.lineTo(-11, s * 11.5);
      ctx.lineTo(-12, s * 15.5);
      ctx.stroke();
    }

    // skull: long snout, nose bulge, narrow bridge, wide brow and cheeks
    ctx.shadowColor = c.glow;
    ctx.shadowBlur = 12 * dpr;
    ctx.fillStyle = c.palette[0];
    ctx.strokeStyle = c.rim;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(17, 0);
    ctx.bezierCurveTo(16.5, 1.6, 15.2, 3.4, 13, 3.4);
    ctx.bezierCurveTo(11, 3.4, 10, 2.6, 8.6, 2.8);
    ctx.bezierCurveTo(7, 3, 6, 4.6, 4.2, 5.4);
    ctx.bezierCurveTo(2.5, 6.2, 0.5, 7.6, -2, 7.4);
    ctx.lineTo(-4.5, 5);
    ctx.lineTo(-7, 3.4);
    ctx.lineTo(-7, -3.4);
    ctx.lineTo(-4.5, -5);
    ctx.lineTo(-2, -7.4);
    ctx.bezierCurveTo(0.5, -7.6, 2.5, -6.2, 4.2, -5.4);
    ctx.bezierCurveTo(6, -4.6, 7, -3, 8.6, -2.8);
    ctx.bezierCurveTo(10, -2.6, 11, -3.4, 13, -3.4);
    ctx.bezierCurveTo(15.2, -3.4, 16.5, -1.6, 17, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // light running down the nose bridge
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(15.5, 0);
    ctx.lineTo(1, 0);
    ctx.stroke();

    // little fangs at the sides of the snout
    ctx.fillStyle = '#ffffff';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(14.6, s * 3.2);
      ctx.lineTo(16.4, s * 4.9);
      ctx.lineTo(12.6, s * 3.5);
      ctx.closePath();
      ctx.fill();
    }

    // flared nostrils
    ctx.fillStyle = 'rgba(6,24,44,0.8)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(14.6, s * 1.5, 1.2, 0.6, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // forehead gem
    ctx.shadowColor = c.eye;
    ctx.shadowBlur = 8 * dpr;
    ctx.fillStyle = c.eye;
    ctx.beginPath();
    ctx.moveTo(2.4, 0);
    ctx.lineTo(0, 1.5);
    ctx.lineTo(-2.4, 0);
    ctx.lineTo(0, -1.5);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // brow ridges, slanted dark sockets and glowing eyes with a beam each
    for (const s of [-1, 1]) {
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(8, s * 2.4);
      ctx.lineTo(3.4, s * 6);
      ctx.lineTo(-1.8, s * 5.6);
      ctx.stroke();

      const beam = ctx.createLinearGradient(4.5, 0, 38, 0);
      beam.addColorStop(0, c.eye);
      beam.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = beam;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(4.5, s * 3.5);
      ctx.lineTo(38, s * 1.6);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.translate(4.2, s * 3.5);
      ctx.rotate(-s * 0.5);
      ctx.fillStyle = 'rgba(4,18,36,0.9)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.9, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = c.eye;
      ctx.shadowBlur = 14 * dpr;
      ctx.fillStyle = c.eye;
      ctx.beginPath();
      ctx.ellipse(0.1, 0, 2.1, 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0.3, 0, 1.1, 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function draw(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const c = colorsFor(now);

    drawFrost(c);
    drawFlakes(c);
    WINGS.forEach((wing) => drawWings(c, wing));
    drawTail(c);
    LEG_AT.forEach((i) => drawLegs(c, i));

    // body beads, tail first so the head end overlaps
    ctx.shadowColor = c.glow;
    ctx.shadowBlur = 10 * dpr;
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = c.rim;
    for (let i = POINTS - 1; i >= 1; i--) {
      const q = body[i];
      ctx.fillStyle = c.palette[i];
      ctx.beginPath();
      ctx.arc(q.x, q.y, radius(i / (POINTS - 1)), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // bright spine ridge
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    for (let i = 1; i < POINTS; i++) {
      const q = body[i];
      ctx.beginPath();
      ctx.arc(q.x, q.y, radius(i / (POINTS - 1)) * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    drawSpineShards(c);
    drawHead(c);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    update(dt, now);
    draw(now);
    raf = requestAnimationFrame(frame);
  }

  // ---- Public API ---------------------------------------------------------------------------
  return {
    setTheme(next) {
      theme = next;
      palette = next.rainbow ? [] : buildPalette(next.stops);
    },
    start() {
      if (running) return;
      running = true;
      resize();
      reset();
      window.addEventListener('resize', resize);
      window.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('pointerdown', onPointer, { passive: true });
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
