import { memo, useId } from 'react';
import { tailPaths } from '../raccoon/tail';

/**
 * The raccoon drawing: a chubby baby raccoon, shaded like a soft 3D toy with the light coming from the
 * top left. Colours come from CSS variables (see coatVars) and every moving part carries a data-p name,
 * which is how the engine finds it. Without the engine it is a plain standing raccoon.
 */
const TAIL = tailPaths();
const HEAD = 'M100 24 C137 24 161 45 165 73 Q168 82 177 87 Q172 91 167 91 Q168 99 174 105 Q165 108 157 105 C146 123 126 131 100 131 C74 131 54 123 43 105 Q35 108 26 105 Q32 99 33 91 Q28 91 23 87 Q32 82 35 73 C39 45 63 24 100 24Z';
const BODY = 'M100 112 C126 112 137 136 140 160 C144 187 130 199 100 199 C70 199 56 187 60 160 C63 136 74 112 100 112Z';
const EARS = [
  ['M42 60 C27 34 28 10 42 8 C59 7 79 22 88 40Z', 'M47 49 C38 33 38 20 46 19 C56 19 68 28 75 39Z'],
  ['M158 60 C173 34 172 10 158 8 C141 7 121 22 112 40Z', 'M153 49 C162 33 162 20 154 19 C144 19 132 28 125 39Z'],
];
const EYES = [71, 129];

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
          <Stops list={[[0, '#ffb3c4'], [1, mix('var(--fur-dark)', '#e58aa0', 40)]]} />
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
                  <path d={inner} fill={url('earpink')} />
                </g>
              ))}
            </g>
            <path d={HEAD} fill={url('fur')} />

            <g clipPath={url('head')}>
              <g data-p="face">
                {/* pale brows and cheeks, dark mask, forehead stripe */}
                <path d="M94 82 C90 58 60 52 38 74 C24 90 26 112 50 122 C72 128 92 116 95 98Z M106 82 C110 58 140 52 162 74 C176 90 174 112 150 122 C128 128 108 116 105 98Z" fill={url('light')} />
                <path d="M94 86 C88 66 64 62 45 80 C34 92 38 108 54 112 C74 115 92 104 95 95Z" fill={url('dark')} />
                <path d="M106 86 C112 66 136 62 155 80 C166 92 162 108 146 112 C126 115 108 104 105 95Z" fill={url('dark')} />
                <path d="M100 20 C107 40 106 60 102 74 H98 C94 60 93 40 100 20Z" className="rc-dark" opacity="0.55" />

                <g data-p="eyesOpen">
                  {EYES.map((x) => <ellipse key={x} cx={x} cy="89" rx="14.5" ry="15.5" fill={url('eye')} />)}
                  <g data-p="pupils">
                    {EYES.map((x) => <ellipse key={x} cx={x} cy="89.5" rx="12.8" ry="13.8" fill={url('iris')} />)}
                  </g>
                  {EYES.map((x) => (
                    <g key={x} fill="#fff">
                      <ellipse cx={x - 4.5} cy="83" rx="5" ry="4.3" transform={`rotate(-30 ${x - 4.5} 83)`} />
                      <circle cx={x + 5} cy="93.5" r="2.1" opacity="0.9" />
                      <circle cx={x - 3} cy="96" r="1.1" opacity="0.7" />
                    </g>
                  ))}
                </g>
                <g data-p="eyesHappy" className="rc-happy" style={{ display: 'none' }}>
                  <path d="M59 93 Q71 78 83 93" />
                  <path d="M117 93 Q129 78 141 93" />
                </g>

                <g data-p="blush" opacity="0.6">
                  <ellipse cx="56" cy="113" rx="13" ry="8" fill={url('pink')} />
                  <ellipse cx="144" cy="113" rx="13" ry="8" fill={url('pink')} />
                </g>

                {/* the muzzle sticks out, so it slides further than the face when the head turns */}
                <g data-p="muzzle">
                  <ellipse cx="101" cy="113" rx="24" ry="15" fill={url('soft')} opacity="0.6" />
                  <ellipse cx="100" cy="110" rx="21" ry="15" fill={url('light')} />
                  <path d="M100 107.5 C95 106.5 92 103 93 100.5 C94.5 97.5 105.5 97.5 107 100.5 C108 103 105 106.5 100 107.5Z" fill="#17131a" />
                  <ellipse cx="97.5" cy="100.8" rx="3" ry="1.4" fill="#fff" opacity="0.8" />
                  <path data-p="smile" d="M92.5 111 Q96.5 116 100 111.5 Q103.5 116 107.5 111" className="rc-mouth" />
                  <path data-p="grin" d="M91 110 Q100 113 109 110 Q108.5 122 100 122 Q91.5 122 91 110Z" fill="#8a1f3a" style={{ display: 'none' }} />
                  <path data-p="pucker" d="M100 121 C94 116 94 111 97.5 111 C99 111 100 112.5 100 113.5 C100 112.5 101 111 102.5 111 C106 111 106 116 100 121Z" fill="#ff4f7d" style={{ display: 'none' }} />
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
