import { prefersReducedMotion } from './bus';

// Sends a copy of the product photo spiralling into the bag button, as if the bag had its own gravity.
export default function flyToBag(img) {
  const bag = document.querySelector('.bag-btn');
  if (!img || !bag || prefersReducedMotion()) return;

  const from = img.getBoundingClientRect();
  const to = bag.getBoundingClientRect();
  const size = Math.min(from.width, 180);
  const startX = from.left + from.width / 2 - size / 2;
  const startY = from.top + from.height / 2 - size / 2;
  const dx = to.left + to.width / 2 - (startX + size / 2);
  const dy = to.top + to.height / 2 - (startY + size / 2);

  const ghost = img.cloneNode();
  ghost.removeAttribute('loading');
  ghost.alt = '';
  ghost.className = 'fly-ghost';
  Object.assign(ghost.style, { left: `${startX}px`, top: `${startY}px`, width: `${size}px`, height: `${size}px` });
  document.body.appendChild(ghost);

  const at = (x, y, scale, turn) => `translate(${x}px, ${y}px) scale(${scale}) rotate(${turn}deg)`;
  const flight = ghost.animate(
    [
      { transform: at(0, 0, 1, 0), opacity: 1, borderRadius: '18px' },
      { transform: at(dx * 0.25, dy * 0.25 - 70, 0.8, 40), opacity: 1, borderRadius: '50%', offset: 0.35 },
      { transform: at(dx, dy, 0.06, 540), opacity: 0.6, borderRadius: '50%' },
    ],
    { duration: 750, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)' },
  );
  flight.onfinish = () => ghost.remove();
  flight.oncancel = () => ghost.remove();
}
