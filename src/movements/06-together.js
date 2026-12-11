import { tau } from '../graphics/shape.js';
import { svg } from '../graphics/svg-sculpture.js';
import { clientPoint, defineMovement, place } from './movement.js';

const captureRadius = 48;

/** @typedef {import('../interaction/pointer.js').Point} Point */

export const together = defineMovement(5, 2, ({ view, stage, enabled, dispatch, signal, capture }) => {
  const { outerRing, ringHandle, frame } = view.art;
  let center = { x: 0, y: 0 };
  let radius = 0;
  let scale = 1;
  /** @type {import('../graphics/shape.js').Pose['joining'] | undefined} */
  let joining;
  /** @type {Point | null} */
  let drag = null;
  const assemble = () => dispatch({ type: 'ASSEMBLE' });

  outerRing.append(svg('circle', { cx: 50, cy: 50, r: 47, fill: 'none', stroke: 'currentColor', opacity: 0.86,
    'stroke-width': 1.2, 'vector-effect': 'non-scaling-stroke' }),
  svg('circle', { cx: 50, cy: 50, r: 49, fill: 'none', stroke: 'currentColor', opacity: 0.66,
    'stroke-dasharray': '0.1 1.6', 'stroke-linecap': 'round', 'stroke-width': 0.29 }));
  for (let index = 0; index < 6; index++) {
    const angle = index * tau / 6;
    const x = 50 + 47 * Math.cos(angle);
    const y = 50 + 47 * Math.sin(angle);
    outerRing.append(svg('path', { d: 'M0-4.6Q.2-.4 3 0Q.2.4 0 4.6Q-.2.4-3 0Q-.2-.4 0-4.6Z',
      transform: `translate(${x} ${y})`, fill: 'currentColor' }));
  }

  /** @param {Point} shift */
  function move(shift) {
    const x = center.x + shift.x;
    const y = center.y + shift.y;
    const close = drag !== null && Math.hypot(radius + shift.x, shift.y) <= captureRadius;
    ringHandle.toggleAttribute('data-al-alcance', close);
    outerRing.toggleAttribute('data-al-alcance', close);
    place(outerRing, { x, y });
    place(ringHandle, { x: x + radius, y });
  }
  function layout() {
    ringHandle.hidden = !enabled();
    outerRing.toggleAttribute('hidden', !enabled());
    center = stage.project({ x: 0, y: 0, z: 0 });
    const side = stage.project({ x: 1.56, y: 0, z: 0 });
    const box = frame.getBoundingClientRect();
    scale = (side.x - center.x) / 1.56;
    radius = Math.min(side.x - center.x, box.width - center.x - 25);
    outerRing.style.setProperty('--diametro', (2 * radius / 0.94) + 'px');
    move({ x: 0, y: 0 });
  }
  /** @param {Point} point */
  function offset(point) {
    return drag ? { x: point.x - drag.x, y: point.y - drag.y } : { x: 0, y: 0 };
  }
  function reset() {
    drag = null;
    ringHandle.removeAttribute('data-arrastrando');
    outerRing.removeAttribute('data-arrastrando');
    move({ x: 0, y: 0 });
  }

  capture(ringHandle, {
    start(point) {
      if (!enabled()) return;
      drag = clientPoint(point);
      ringHandle.setAttribute('data-arrastrando', '');
      outerRing.setAttribute('data-arrastrando', '');
    },
    move(point) { if (drag) move(offset(clientPoint(point))); },
    end(point) {
      if (!drag) return;
      const shift = offset(clientPoint(point));
      const joined = Math.hypot(radius + shift.x, shift.y) <= captureRadius && Math.hypot(shift.x, shift.y) > 8;
      if (joined) {
        joining = { x: shift.x / scale, y: -shift.y / scale, radius: radius / scale };
        drag = null;
        assemble();
      } else reset();
    },
    cancel: reset,
  });
  view.controls.equivalent.addEventListener('click', assemble, { signal });

  return {
    edits: () => ({ joining }),
    handle(event) { if (event.type === 'sync' || event.type === 'layout') layout(); },
    exit() {
      ringHandle.hidden = true;
      ringHandle.removeAttribute('data-arrastrando');
      ringHandle.removeAttribute('data-al-alcance');
      outerRing.removeAttribute('data-al-alcance');
      outerRing.setAttribute('hidden', '');
      outerRing.removeAttribute('data-arrastrando');
      outerRing.replaceChildren();
    },
  };
});
