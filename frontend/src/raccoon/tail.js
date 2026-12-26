// The bushy tail: a curve with a changing width, so it starts slim, swells and ends in a point.
const STEPS = 36;
const RINGS = [[0.3, 0.42], [0.54, 0.67], [0.8, 1]];
// Overlapping strips across the tail: the first four darken the far side, the rest light the near side.
const SHADES = [[0.1, 1], [0.35, 1], [0.58, 1], [0.8, 1], [-0.85, -0.05], [-0.72, -0.2], [-0.58, -0.35]];
const f = (n) => n.toFixed(1);
const width = (t) => (t < 0.62 ? 8 + 12 * Math.sin((t / 0.62) * (Math.PI / 2)) : 20 * Math.sqrt(Math.max(0, 1 - ((t - 0.62) / 0.38) ** 2.4)));

/** y = body bounce, sway = sideways swing of the tip. Returns path data for the fur, the dark rings, and strips that shade it like a tube. */
export function tailPaths(y = 0, sway = 0) {
  const pts = [[116, 184 + y], [160, 200 + y], [190 + sway * 0.3, 162 + y], [170 + sway, 112 + y - Math.abs(sway) * 0.2]];
  // from/to run across the tail: -1 is the lit edge, 1 is the edge in shadow.
  const edge = (t, lo, hi) => {
    const u = 1 - t;
    const at = (i) => u ** 3 * pts[0][i] + 3 * u * u * t * pts[1][i] + 3 * u * t * t * pts[2][i] + t ** 3 * pts[3][i];
    const slope = (i) => u * u * (pts[1][i] - pts[0][i]) + 2 * u * t * (pts[2][i] - pts[1][i]) + t * t * (pts[3][i] - pts[2][i]);
    const len = Math.hypot(slope(0), slope(1)) || 1;
    const nx = (-slope(1) / len) * width(t);
    const ny = (slope(0) / len) * width(t);
    return [`${f(at(0) + nx * hi)} ${f(at(1) + ny * hi)}`, `${f(at(0) + nx * lo)} ${f(at(1) + ny * lo)}`];
  };
  const band = (from, to, lo = -1, hi = 1) => {
    const n = Math.max(4, Math.round((to - from) * STEPS));
    const left = [];
    const right = [];
    for (let i = 0; i <= n; i++) {
      const x = i / n;
      const [a, b] = edge(from + (to - from) * (to === 1 ? 1 - (1 - x) ** 2 : x), lo, hi); // extra points where the tip curves
      left.push(a);
      right.unshift(b);
    }
    return `M${left.concat(right).join('L')}Z`;
  };
  return {
    fur: band(0, 1),
    rings: RINGS.map(([a, b]) => band(a, b)).join(''),
    shades: SHADES.map(([lo, hi]) => band(0, 1, lo, hi)),
  };
}
