import { memo, useId } from 'react';
import { tailPaths } from '../raccoon/tail';

/**
 * The raccoon drawing: a small, furry, true-to-life raccoon face on a soft rounded body, with the light
 * coming from the top left. Colours come from CSS variables (see coatVars) and every moving part carries a data-p name,
 * which is how the engine finds it. Without the engine it is a plain standing raccoon.
 */
const TAIL = tailPaths();
// Wide face with shaggy cheek tufts, like a real raccoon.
const HEAD = 'M100 26 C132 26 156 40 165 66 L176 70 L170 75 L184 86 L172 88 L183 102 L170 101 L176 114 L160 111 L162 121 L146 118 C134 128 119 133 100 133 C81 133 66 128 54 118 L38 121 L40 111 L24 114 L30 101 L17 102 L28 88 L16 86 L30 75 L24 70 L35 66 C44 40 68 26 100 26Z';
const BODY = 'M100 112 C126 112 137 136 140 160 C144 187 130 199 100 199 C70 199 56 187 60 160 C63 136 74 112 100 112Z';
const EARS = [
  ['M38 66 C26 46 23 17 35 11 C48 5 72 21 82 40Z', 'M44 54 C36 40 34 23 41 20 C50 18 63 28 70 40Z'],
  ['M162 66 C174 46 177 17 165 11 C152 5 128 21 118 40Z', 'M156 54 C164 40 166 23 159 20 C150 18 137 28 130 40Z'],
];
const EYES = [73, 127];
// Short hairs combed away from the nose, so patches have furry edges. Seeded: the same drawing every time.
function hairs(seed, count, cx, cy, rx, ry, length) {
  let n = seed;
  const rand = () => (n = (n * 16807) % 2147483647) / 2147483647;
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand());
    const x = cx + Math.cos(a) * r * rx;
    const y = cy + Math.sin(a) * r * ry;
    const dist = Math.hypot(x - 100, y - 104) || 1;
    const len = length * (0.6 + rand() * 0.8);
    d += `M${x.toFixed(1)} ${y.toFixed(1)}l${(((x - 100) / dist) * len).toFixed(1)} ${(((y - 104) / dist) * len).toFixed(1)}`;
  }
  return d;
}
const COAT_HAIR = { dark: hairs(7, 230, 100, 70, 74, 52, 7), pale: hairs(11, 230, 100, 76, 76, 54, 6) };
const BROW_HAIR = hairs(23, 70, 68, 70, 24, 8, 6) + hairs(29, 70, 132, 70, 24, 8, 6);
const CHEEK_HAIR = hairs(31, 90, 46, 111, 24, 12, 8) + hairs(37, 90, 154, 111, 24, 12, 8);
const MASK_HAIR = hairs(41, 55, 66, 93, 24, 14, 5) + hairs(43, 55, 134, 93, 24, 14, 5);
const MUZZLE_HAIR = hairs(47, 90, 100, 112, 21, 14, 4);
const mix = (color, other, pct) => `color-mix(in srgb, ${color}, ${other} ${pct}%)`;

// A round limb is a stack of strokes on one curve, each thinner, lighter and closer to the light.
const FUR = [mix('var(--fur)', '#000', 48), mix('var(--fur)', '#000', 24), 'var(--fur)', mix('var(--fur)', '#fff', 14), mix('var(--fur)', '#fff', 28)];
const Tube = ({ part, d, width }) => (
  <g data-p={part} className="rc-tube">
    {FUR.map((stroke, i) => (
      <path key={stroke} d={d} style={{ stroke }} strokeWidth={width * (1 - i / (FUR.length + 0.6))} transform={`translate(${-i * 0.8} ${-i * 0.6})`} />
    ))}
  </g>
);

const Stops = ({ list }) => list.map(([offset, stopColor, stopOpacity = 1]) => <stop key={offset} offset={offset} style={{ stopColor, stopOpacity }} />);

function RaccoonArt({ className = '' }) {
  const id = useId().replace(/\W/g, '');
  const url = (name) => `url(#${id}${name})`;
  // A ball lit from the top left.
  const ball = (name, list) => <radialGradient id={id + name} cx="0.34" cy="0.24" r="0.86"><Stops list={list} /></radialGradient>;

  const foot = (part, x) => (
    <g data-p={part} transform={`translate(${x} 206)`}>
      <path d="M-15 3 C-16 -7 -8 -11 0 -11 C8 -11 16 -7 15 3 C14 8 -14 8 -15 3Z" fill={url('dark')} />
      <path d="M-5 1.5 V6 M5 1.5 V6" className="rc-toes" />
    </g>
  );

  return (
    <svg className={`rc ${className}`} viewBox="0 0 200 220" aria-hidden="true" focusable="false">
      <defs>
        {ball('fur', [[0, mix('var(--fur)', '#fff', 46)], [0.38, 'var(--fur)'], [1, mix('var(--fur)', '#000', 50)]])}
        {ball('dark', [[0, mix('var(--fur-dark)', '#fff', 34)], [0.45, 'var(--fur-dark)'], [1, mix('var(--fur-dark)', '#000', 50)]])}
        {ball('light', [[0, '#fff'], [0.55, 'var(--fur-light)'], [1, mix('var(--fur-light)', '#4a4660', 38)]])}
        {ball('eye', [[0, '#fff'], [0.6, '#f4f5fa'], [1, '#a4a9bc']])}
        {ball('tag', [[0, '#fff'], [0.35, 'var(--gear)'], [1, mix('var(--gear)', '#000', 55)]])}
        <radialGradient id={`${id}iris`} cx="0.5" cy="0.98" r="0.8">
          <Stops list={[[0, '#c98a5a'], [0.3, '#7a4a2c'], [0.62, '#24150f'], [0.85, '#0b090c']]} />
        </radialGradient>
        <radialGradient id={`${id}earpink`} cx="0.5" cy="0.75" r="0.7">
          <Stops list={[[0, mix('var(--fur-dark)', '#b98f8a', 45)], [1, 'var(--fur-dark)']]} />
        </radialGradient>
        <radialGradient id={`${id}soft`}><Stops list={[[0, '#000', 0.5], [1, '#000', 0]]} /></radialGradient>
        <radialGradient id={`${id}glow`}><Stops list={[[0, '#fff', 0.5], [1, '#fff', 0]]} /></radialGradient>
        <radialGradient id={`${id}pink`}><Stops list={[[0, '#ff7d9f', 1], [0.4, '#ff7d9f', 0.75], [1, '#ff7d9f', 0]]} /></radialGradient>
        <clipPath id={`${id}head`}><path d={HEAD} /></clipPath>
        <clipPath id={`${id}body`}><path d={BODY} /></clipPath>
      </defs>

      <g data-p="flip">
        <g data-p="tail">
          <path data-p="tailBase" d={TAIL.fur} fill="var(--fur)" />
          <path data-p="tailRings" d={TAIL.rings} className="rc-dark" />
          <g data-p="tailShades" className="rc-tail-shades">{TAIL.shades.map((d, i) => <path key={i} d={d} />)}</g>
        </g>

        <Tube part="legL" d="M86 182 L84 198" width={18} />
        <Tube part="legR" d="M114 182 L116 198" width={18} />
        {foot('footL', 84)}
        {foot('footR', 116)}

        <g data-p="body">
          <path d={BODY} fill={url('fur')} />
          <g clipPath={url('body')}>
            <ellipse cx="100" cy="170" rx="27" ry="31" fill={url('light')} />
            <ellipse cx="100" cy="130" rx="46" ry="20" fill={url('soft')} />
          </g>
          {/* collar and tag */}
          <path d="M71 131 Q100 149 129 131" className="rc-collar" stroke={mix('var(--gear)', '#000', 48)} strokeWidth="7" />
          <path d="M71 130.5 Q100 148.5 129 130.5" className="rc-collar" stroke="var(--gear)" strokeWidth="5" />
          <path d="M74 130.5 Q100 146 122 132.5" className="rc-collar" stroke={mix('var(--gear)', '#fff', 65)} strokeWidth="1.3" />
          <circle cx="100" cy="146" r="6" fill={url('tag')} />

          <g data-p="head">
            <g data-p="ears">
              {EARS.map(([outer, inner]) => (
                <g key={outer}>
                  <path d={outer} fill={url('fur')} />
                  <path d={outer} className="rc-rim" />
                  <path d={inner} fill={url('earpink')} />
                </g>
              ))}
            </g>
            <path d={HEAD} fill={url('fur')} />
            <g clipPath={url('head')}>
              <g data-p="face">
                {/* grizzled coat, white brows and cheeks, the drooping black mask and the forehead stripe */}
                <path d={COAT_HAIR.dark} className="rc-hair" stroke="var(--fur-dark)" opacity="0.4" />
                <path d={COAT_HAIR.pale} className="rc-hair" stroke="var(--fur-light)" opacity="0.5" />
                <path d="M96 76 C86 58 60 56 44 72 L36 84 C50 76 74 76 94 92Z M104 76 C114 58 140 56 156 72 L164 84 C150 76 126 76 106 92Z" fill={url('light')} />
                <path d={BROW_HAIR} className="rc-hair" stroke="var(--fur-light)" />
                <path d="M30 104 C44 98 62 112 84 110 L96 126 C78 134 50 130 34 118Z M170 104 C156 98 138 112 116 110 L104 126 C122 134 150 130 166 118Z" fill={url('light')} />
                <path d={CHEEK_HAIR} className="rc-hair" stroke="var(--fur-light)" />
                <path d="M93 90 C88 76 70 70 56 78 C44 85 38 98 28 110 C40 116 54 115 64 110 C76 106 88 108 95 100Z M107 90 C112 76 130 70 144 78 C156 85 162 98 172 110 C160 116 146 115 136 110 C124 106 112 108 105 100Z" fill={url('dark')} />
                <path d={MASK_HAIR} className="rc-hair" stroke="var(--fur-dark)" />
                <path d="M100 30 C108 48 106 74 104 92 L103 102 H97 L96 92 C94 74 92 48 100 30Z" className="rc-dark" opacity="0.7" />
                <g data-p="eyesOpen">
                  {EYES.map((x) => <ellipse key={x} cx={x} cy="92" rx="9.6" ry="9.2" fill="#0b0809" />)}
                  <g data-p="pupils">
                    {EYES.map((x) => <ellipse key={x} cx={x} cy="92" rx="8" ry="7.8" fill={url('iris')} />)}
                  </g>
                  {EYES.map((x) => (
                    <g key={x} fill="#fff">
                      <circle cx={x - 2.8} cy="88.8" r="2.4" />
                      <circle cx={x + 3.2} cy="95" r="1.1" opacity="0.7" />
                    </g>
                  ))}
                </g>
                <g data-p="eyesHappy" className="rc-happy" style={{ display: 'none' }}>
                  <path d="M64 95 Q73 84 82 95" />
                  <path d="M118 95 Q127 84 136 95" />
                </g>
                <g data-p="blush" opacity="0.15">
                  <ellipse cx="54" cy="113" rx="11" ry="7" fill={url('pink')} />
                  <ellipse cx="146" cy="113" rx="11" ry="7" fill={url('pink')} />
                </g>
                {/* the muzzle sticks out, so it slides further than the face when the head turns */}
                <g data-p="muzzle">
                  <ellipse cx="101" cy="115" rx="25" ry="16" fill={url('soft')} opacity="0.6" />
                  <ellipse cx="100" cy="112" rx="21" ry="16" fill={url('light')} />
                  <path d={MUZZLE_HAIR} className="rc-hair" stroke="var(--fur-light)" />
                  <path d="M96 92 H104 L106 102 H94Z" className="rc-dark" opacity="0.55" />
                  <path d="M100 111.5 C94 111 89 106 90 102.5 C92 98 108 98 110 102.5 C111 106 106 111 100 111.5Z" fill="#141014" />
                  <ellipse cx="96.5" cy="101.8" rx="3.6" ry="1.5" fill="#fff" opacity="0.55" />
                  <path d="M80 112 L52 108 M80 116 L54 119 M120 112 L148 108 M120 116 L146 119" className="rc-whisker" />
                  <path data-p="smile" d="M100 111.5 V116 M92.5 116 Q96.5 120 100 116 Q103.5 120 107.5 116" className="rc-mouth" />
                  <path data-p="grin" d="M91 115 Q100 118 109 115 Q108.5 127 100 127 Q91.5 127 91 115Z" fill="#8a1f3a" style={{ display: 'none' }} />
                  <path data-p="pucker" d="M100 124 C94 119 94 114 97.5 114 C99 114 100 115.5 100 116.5 C100 115.5 101 114 102.5 114 C106 114 106 119 100 124Z" fill="#ff4f7d" style={{ display: 'none' }} />
                </g>
              </g>
            </g>
            <ellipse cx="70" cy="42" rx="27" ry="11" transform="rotate(-28 70 42)" fill={url('glow')} />
          </g>

          <Tube part="armL" d="M74 142 Q54 162 62 170" width={18} />
          <Tube part="armR" d="M126 142 Q146 162 138 170" width={18} />
          <circle data-p="handL" cx="62" cy="170" r="9.5" fill={url('dark')} />
          <circle data-p="handR" cx="138" cy="170" r="9.5" fill={url('dark')} />
        </g>
      </g>
    </svg>
  );
}

export default memo(RaccoonArt);
