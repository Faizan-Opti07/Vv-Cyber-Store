import { createHearts } from './hearts';
import { tailPaths } from './tail';

// ---- Tuning ---------------------------------------------------------------------------------
const RUN_SPEED = 560; // px/s
const BPM = 122;
const DANCE_S = 7;
const KISS_S = 2;
const KISS_RELEASE = 0.8; // seconds into the kiss when the heart leaves the paw
const JUMP_S = 0.75;
const REST_S = 1.4; // how long he stands still before he starts dancing on his own

const LINES = {
  add: ['Great pick. That one is a keeper.', 'Secured. It is yours now.', 'Your lab just got better.', 'Smart move, agent.'],
  wish: ['Locked in the vault.', 'I will keep an eye on it.', 'Good taste. Saved.'],
  promo: ['Code accepted. Access granted.', 'You cracked the price!'],
  order: ['Mission complete!', 'Your gear is on its way!'],
  review: ['Message received. Thank you!', 'That made my day.'],
  sorry: ['Okay, that was me. Sorry!', 'System restored. Friends?'],
  dance: ['All systems green!', 'Zero alerts. Time to dance.', 'Turn the bass up!'],
  idle: ['Need a hand? I know this place.', 'Stay sharp out there.', 'Students save 15% with STUDENT15.'],
};

// Everything a pose can move, in SVG units (the drawing is 200 x 220, feet on y = 206).
const REST = {
  y: 0, rot: 0, squash: 1, headX: 0, headY: 0, headRot: 0,
  lx: 62, ly: 170, rx: 138, ry: 170, flx: 84, fly: 206, frx: 116, fry: 206, tail: 0, look: 0,
};
const KEYS = Object.keys(REST);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Four dance moves. b = beats since the dance began, so they all stay on tempo.
const MOVES = [
  // Groove: bounce side to side with alternating fists.
  (b) => {
    const s = Math.sin(b * Math.PI);
    const hop = Math.abs(s);
    return { y: -hop * 9, rot: s * 7, headRot: -s * 9, headX: s * 5, lx: 58 - s * 4, ly: 138 - s * 32, rx: 142 - s * 4, ry: 138 + s * 32, fly: 206 - Math.max(0, s) * 14, fry: 206 - Math.max(0, -s) * 14, tail: s * 26 };
  },
  // Disco: point to the sky, then to the floor.
  (b) => {
    const up = Math.floor(b) % 2 === 0;
    const s = Math.sin(b * Math.PI);
    return { y: -Math.abs(s) * 6, rot: up ? 6 : -5, headRot: up ? 8 : -8, lx: 64, ly: 164, rx: up ? 184 : 66, ry: up ? 74 : 178, frx: 126, tail: up ? 30 : -18 };
  },
  // Festival: both paws in the air, waving.
  (b) => {
    const s = Math.sin(b * Math.PI * 0.5);
    const hop = Math.abs(Math.sin(b * Math.PI));
    return { y: -hop * 12, rot: s * 5, headRot: s * 10, lx: 20 + s * 14, ly: 66, rx: 180 + s * 14, ry: 66, flx: 78, frx: 122, squash: 1 - (1 - hop) * 0.05, tail: -s * 30 };
  },
  // Shimmy: arms out, head sweeping from side to side.
  (b) => {
    const s = Math.sin(b * Math.PI);
    return { y: -Math.abs(s) * 7, look: Math.sin(b * Math.PI * 0.5) * 1.7, rot: -s * 4, lx: 34, ly: 132 + s * 12, rx: 166, ry: 132 - s * 12, headY: 2, tail: 34 };
  },
];

/**
 * Drives the raccoon: walks to the cursor, dances when it rests, blows kisses and reacts to the shop.
 * root = positioned wrapper, bubble = speech bubble, canvas = full-screen heart layer.
 */
export function createRaccoon({ root, bubble, canvas }) {
  const p = {};
  root.querySelectorAll('[data-p]').forEach((el) => { p[el.dataset.p] = el; });
  const hearts = createHearts(canvas);

  const pose = { ...REST };
  const pos = { x: -120, y: 0 };
  const vel = { x: 0, y: 0 };
  const cursor = { x: 0, y: 0 };
  const gaze = { x: 0, y: 0 }; // which way the head is turned, -1 to 1
  let roam = 'floor';
  let state = 'idle'; // idle | run | dance | kiss | jump
  let clock = 0; // seconds in the current state
  let locked = false; // true while a requested dance, kiss or jump must play to the end
  let queue = [];
  let kissed = false;
  let sinceKiss = 0;
  let facing = 1;
  let blinkAt = 2;
  let life = 0;
  let stride = 0;
  let size = 92;
  let w = 0;
  let h = 0;
  let raf = 0;
  let last = 0;
  let running = false;
  let bubbleTimer = 0;

  const resize = () => {
    w = window.innerWidth;
    h = window.innerHeight;
    size = w < 640 ? 64 : 92;
    root.style.setProperty('--rc-size', `${size}px`);
    hearts.resize();
  };

  const say = (kind) => {
    bubble.textContent = pick(LINES[kind]);
    bubble.classList.add('is-on');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('is-on'), 2600);
  };

  const enter = (next, force = false) => {
    state = next;
    clock = 0;
    locked = force;
    kissed = false;
  };

  // Where he wants to stand. On the floor he steps aside when the pointer comes down to his level.
  function goal() {
    const pad = size * 0.5;
    const side = cursor.x > w - size * 1.4 ? -1 : 1;
    if (roam === 'follow') {
      return { x: Math.max(pad, Math.min(w - pad, cursor.x + side * size * 0.75)), y: Math.max(size + 90, Math.min(h - 12, cursor.y + size * 0.6)) };
    }
    const low = cursor.y > h - size * 1.5;
    return { x: Math.max(pad + 60, Math.min(w - pad, cursor.x + (low ? side * size * 0.9 : 0))), y: h - 8 };
  }

  const mouth = () => ({ x: pos.x + facing * size * 0.1, y: pos.y - size * 0.5 });

  // ---- Behaviour ----------------------------------------------------------------------------
  function think(dt) {
    clock += dt;
    sinceKiss += dt;
    const to = goal();
    const dx = to.x - pos.x;
    const dy = roam === 'follow' ? to.y - pos.y : 0;
    const dist = Math.hypot(dx, dy);

    if (!locked) {
      if (queue.length) enter(queue.shift(), true);
      else if (state !== 'run' && dist > (state === 'idle' ? 46 : 130)) enter('run');
      else if (state === 'run' && dist < 8) enter('idle');
      else if (state === 'idle' && clock > REST_S) {
        if (sinceKiss > 9) enter('kiss');
        else {
          enter('dance');
          if (Math.random() < 0.4) say(Math.random() < 0.5 ? 'dance' : 'idle');
        }
      }
    }
    if (state === 'dance' && clock > DANCE_S) enter(sinceKiss > 9 && !queue.length ? 'kiss' : 'idle');
    if (state === 'jump' && clock > JUMP_S) enter('idle');
    if (state === 'kiss') {
      if (!kissed && clock > KISS_RELEASE) {
        kissed = true;
        sinceKiss = 0;
        const from = mouth();
        hearts.blow(from.x + facing * size * 0.3, from.y, cursor);
        for (let i = 0; i < 3; i++) hearts.molecule(from.x, from.y, facing * (60 + i * 50), -140 - i * 40, 0.8);
      }
      if (clock > KISS_S) enter('idle');
    }

    // Movement
    const moving = state === 'run';
    const speed = moving ? Math.min(RUN_SPEED, dist * 5 + 40) : 0;
    const k = 1 - Math.exp(-9 * dt);
    vel.x += ((dist ? dx / dist : 0) * speed - vel.x) * k;
    vel.y += ((dist ? dy / dist : 0) * speed - vel.y) * k;
    pos.x += vel.x * dt;
    pos.y = roam === 'follow' ? pos.y + vel.y * dt : pos.y + (to.y - pos.y) * k;
    if (moving && Math.abs(dx) > 6) facing = Math.sign(dx);
    if (state === 'kiss') facing = cursor.x < pos.x ? -1 : 1;
    stride += dt * (6 + Math.hypot(vel.x, vel.y) * 0.035);
  }

  function targetPose() {
    if (state === 'run') {
      const s = Math.sin(stride);
      const c = Math.cos(stride);
      return { y: -Math.abs(c) * 7, rot: 9, headRot: -5 + s * 2, headX: 6, lx: 74 + s * 26, ly: 158 - Math.abs(s) * 8, rx: 126 - s * 26, ry: 158 - Math.abs(s) * 8, flx: 98 + s * 26, fly: 206 - Math.max(0, c) * 18, frx: 102 - s * 26, fry: 206 - Math.max(0, -c) * 18, tail: -14 + s * 8 };
    }
    if (state === 'dance') {
      const beats = (clock * BPM) / 60;
      return MOVES[Math.floor(beats / 4) % MOVES.length](beats);
    }
    if (state === 'jump') {
      const t = clock / JUMP_S;
      const air = Math.sin(Math.min(1, t) * Math.PI);
      return { y: -air * 52, squash: 1 + air * 0.08, lx: 24, ly: 78, rx: 176, ry: 78, flx: 76, fly: 206 - air * 40, frx: 124, fry: 206 - air * 40, tail: air * 30 };
    }
    if (state === 'kiss') {
      const out = clock > KISS_RELEASE;
      return out
        ? { rot: 6, headRot: 4, headX: 4, rx: 172, ry: 116, lx: 66, ly: 172, tail: 24, fly: 196, flx: 78 }
        : { rot: -4, headRot: -6, rx: 106, ry: 122, lx: 66, ly: 172, tail: -10, squash: 0.97 };
    }
    const breath = Math.sin(life * 2.4);
    return { squash: 1 + breath * 0.012, headY: breath * 1.2, headRot: Math.sin(life * 0.8) * 3, ly: 170 + breath, ry: 170 + breath, tail: Math.sin(life * 1.6) * 12 };
  }

  // ---- Drawing ------------------------------------------------------------------------------
  const show = (el, on) => { el.style.display = on ? '' : 'none'; };
  const f = (n) => n.toFixed(2);

  function draw(dt) {
    const want = targetPose();
    const k = 1 - Math.exp(-(state === 'run' || state === 'jump' ? 26 : 17) * dt);
    KEYS.forEach((key) => { pose[key] += ((want[key] ?? REST[key]) - pose[key]) * k; });

    root.style.transform = `translate3d(${f(pos.x)}px, ${f(pos.y)}px, 0)`;
    // Keep the bubble inside the window even when he stands at an edge.
    const half = bubble.offsetWidth / 2 + 10;
    bubble.style.setProperty('--shift', `${f(Math.max(half - pos.x, Math.min(0, w - half - pos.x)))}px`);

    p.flip.setAttribute('transform', facing < 0 ? 'translate(200 0) scale(-1 1)' : '');
    p.body.setAttribute('transform', `translate(0 ${f(pose.y)}) rotate(${f(pose.rot)} 100 200) translate(100 206) scale(${f(2 - pose.squash)} ${f(pose.squash)}) translate(-100 -206)`);
    p.head.setAttribute('transform', `translate(${f(pose.headX)} ${f(pose.headY)}) rotate(${f(pose.headRot)} 100 118)`);

    const hip = 182 + pose.y;
    p.legL.setAttribute('d', `M86 ${f(hip)} L${f(pose.flx)} ${f(pose.fly - 8)}`);
    p.legR.setAttribute('d', `M114 ${f(hip)} L${f(pose.frx)} ${f(pose.fry - 8)}`);
    p.footL.setAttribute('transform', `translate(${f(pose.flx)} ${f(pose.fly)})`);
    p.footR.setAttribute('transform', `translate(${f(pose.frx)} ${f(pose.fry)})`);

    const arm = (name, sx, hx, hy, out) => {
      const d = `M${sx} 142 Q${f((sx + hx) / 2 + out * 14)} ${f((142 + hy) / 2 + 6)} ${f(hx)} ${f(hy)}`;
      [...p[`arm${name}`].children].forEach((path) => path.setAttribute('d', d));
      p[`hand${name}`].setAttribute('cx', f(hx));
      p[`hand${name}`].setAttribute('cy', f(hy));
    };
    arm('L', 74, pose.lx, pose.ly, -1);
    arm('R', 126, pose.rx, pose.ry, 1);

    const sway = pose.tail + Math.sin(life * 3) * 4;
    const tail = tailPaths(pose.y, sway);
    p.tailBase.setAttribute('d', tail.fur);
    p.tailRings.setAttribute('d', tail.rings);
    tail.shades.forEach((d, i) => p.tailShades.children[i].setAttribute('d', d));

    // Face: blink now and then, watch the cursor, close the eyes for a kiss.
    if (life > blinkAt + 0.13) blinkAt = life + 1.6 + Math.random() * 3;
    const happy = state === 'kiss' || state === 'jump' || (state === 'dance' && Math.floor(clock / 2) % 2 === 1) || life > blinkAt;
    show(p.eyesOpen, !happy);
    show(p.eyesHappy, happy);
    show(p.pucker, state === 'kiss');
    show(p.grin, state === 'dance' || state === 'jump');
    show(p.smile, state === 'idle' || state === 'run');
    p.blush.setAttribute('opacity', state === 'kiss' ? 0.9 : state === 'dance' ? 0.4 : 0.15);
    const ex = cursor.x - pos.x;
    const ey = cursor.y - (pos.y - size * 0.6);
    const ed = Math.hypot(ex, ey) || 1;
    const look = Math.min(2, ed / 50);
    p.pupils.setAttribute('transform', `translate(${f((ex / ed) * look * facing)} ${f((ey / ed) * look)})`);

    // Turn the head: nearer parts slide further than the head, and the ears slide the other way.
    const ease = 1 - Math.exp(-7 * dt);
    gaze.x += (Math.max(-1, Math.min(1, ex / 320)) * facing + pose.look - gaze.x) * ease;
    gaze.y += (Math.max(-1, Math.min(1, ey / 320)) - gaze.y) * ease;
    const slide = (el, x, y) => el.setAttribute('transform', `translate(${f(gaze.x * x)} ${f(gaze.y * y)})`);
    slide(p.ears, -3.5, -2);
    slide(p.face, 6, 3.5);
    slide(p.muzzle, 4.5, 2.5);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); // the first frame can be stamped before `last`
    last = now;
    life += dt;
    think(dt);
    draw(dt);
    hearts.step(dt, now);
    raf = requestAnimationFrame(frame);
  }

  const onPointer = (e) => {
    cursor.x = e.clientX;
    cursor.y = e.clientY;
  };
  // He never blocks the page (pointer-events: none), so petting him is checked by position.
  const onDown = (e) => {
    onPointer(e);
    const hit = Math.abs(e.clientX - pos.x) < size * 0.38 && e.clientY < pos.y && e.clientY > pos.y - size;
    if (hit && !e.target.closest('a, button, input, select, textarea, label')) api.kiss();
  };

  // ---- Public API ---------------------------------------------------------------------------
  const api = {
    setRoam(next) {
      roam = next;
      root.classList.toggle('is-floating', next === 'follow');
    },
    dance() {
      if (!running) return;
      queue = [];
      enter('dance', true);
      say('dance');
    },
    kiss() {
      if (!running || state === 'kiss') return;
      queue = [];
      enter('kiss', true);
    },
    react(type) {
      if (!running || !LINES[type]) return;
      say(type);
      if (type === 'wish' || type === 'review' || type === 'sorry') {
        api.kiss();
        return;
      }
      enter('jump', true);
      queue = type === 'add' ? [] : ['dance'];
      hearts.burst(pos.x, pos.y - size * 0.6, 5, 240);
      if (type === 'order') hearts.rain(70);
    },
    start() {
      if (running) return;
      running = true;
      resize();
      cursor.x = w * 0.72;
      cursor.y = h * 0.5;
      pos.x = -size;
      pos.y = h - 8;
      sinceKiss = 5;
      enter('run');
      root.hidden = false;
      window.addEventListener('resize', resize);
      window.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('pointerdown', onDown, { passive: true });
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      root.hidden = true;
      queue = [];
      cancelAnimationFrame(raf);
      clearTimeout(bubbleTimer);
      bubble.classList.remove('is-on');
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onDown);
      hearts.clear();
    },
  };
  return api;
}
