import { clientPoint, defineMovement, distance, place } from './movement.js';
import { svg } from '../graphics/svg-sculpture.js';

/** @typedef {import('../interaction/pointer.js').Point} Point */
const snapDistance = 42;

/** @param {HTMLElement} lamp */
function attachSilk(lamp) {
  const plume = svg('svg', { viewBox: '0 -40 120 80', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  plume.classList.add('hebra-suelta');
  const gradient = svg('linearGradient', { id: lamp.id + '-seda', x2: '100%', y2: '0%' });
  for (const [offset, opacity] of [[0, 0.85], [0.55, 0.76], [1, 0]]) {
    gradient.append(svg('stop', { offset, 'stop-color': 'currentColor', 'stop-opacity': opacity }));
  }
  const defs = svg('defs');
  defs.append(gradient);
  plume.append(defs);
  for (let i = 0; i < 12; i++) {
    plume.append(svg('path', { fill: 'none', stroke: `url(#${gradient.id})`, 'stroke-width': i === 0 ? 1.1 : 0.65,
      'vector-effect': 'non-scaling-stroke', d: `M0 0C20 ${-12 - i * 4} 37 ${-35 + i * 3} 61 -13S93 ${27 - i * 4} 120 -3` }));
  }
  const glint = svg('path', { d: 'M0 0C20 -32 37 -25 61 -13S93 7 120 -3', fill: 'none',
    stroke: 'var(--marfil)', 'stroke-width': 1.5, 'stroke-linecap': 'round',
    pathLength: 1, 'stroke-dasharray': '0.085 1', 'vector-effect': 'non-scaling-stroke' });
  plume.append(glint);
  lamp.prepend(plume);
  return {
    /** @param {Point} at @param {Point} toward @param {number} proximity */
    aim(at, toward, proximity) {
      const dx = toward.x - at.x;
      const dy = toward.y - at.y;
      plume.style.width = Math.max(12, Math.hypot(dx, dy) * 0.96) + 'px';
      plume.style.transform = `translateY(-50%) rotate(${Math.atan2(dy, dx)}rad)`;
      glint.setAttribute('stroke-dashoffset', String(-0.12 - 0.72 * proximity));
      glint.setAttribute('opacity', String(0.15 + 0.8 * proximity));
    },
    remove() { plume.remove(); },
  };
}

export const connection = defineMovement(1, 1.6, ({ view, stage, enabled, dispatch, signal, capture }) => {
  const { lavender, rose } = view.art;
  /** @type {Set<'lavender' | 'rose'>} */
  const touched = new Set();
  /** @type {Point | null} */
  let drag = null;
  /** @type {Point | null} */
  let tap = null;
  let destination = { x: 0, y: 0 };
  let origin = { x: 0, y: 0 };
  const leftSilk = attachSilk(lavender);
  const rightSilk = attachSilk(rose);
  const connect = () => dispatch({ type: 'CONNECT' });

  function layout() {
    lavender.hidden = rose.hidden = !enabled();
    destination = stage.project({ x: -0.98, y: 0.23, z: 0.08 });
    origin = stage.project({ x: 0.98, y: -0.23, z: 0.08 });
    place(lavender, destination);
    positionRose(origin);
  }

  /** @param {Point} point */
  function positionRose(point) {
    const middle = { x: (destination.x + point.x) / 2, y: (destination.y + point.y) / 2 };
    const gap = distance(point, destination);
    const proximity = Math.max(0, 1 - gap / Math.max(1, distance(origin, destination)));
    lavender.toggleAttribute('data-al-alcance', drag !== null && gap <= snapDistance);
    place(rose, point);
    leftSilk.aim(destination, middle, proximity);
    rightSilk.aim(point, middle, proximity);
  }

  /** @param {'lavender' | 'rose'} name */
  function select(name) {
    touched.add(name);
    view.art[name].setAttribute('data-elegido', '');
    if (touched.size === 2) connect();
  }

  /** @param {Point} point */
  function shifted(point) {
    return drag ? { x: origin.x + point.x - drag.x, y: origin.y + point.y - drag.y } : origin;
  }
  function resetRose() {
    drag = null;
    rose.removeAttribute('data-arrastrando');
    positionRose(origin);
  }

  capture(lavender, {
    start(point) { if (enabled()) tap = clientPoint(point); },
    move() {},
    end(point) {
      if (tap && distance(tap, clientPoint(point)) <= 10) select('lavender');
      tap = null;
    },
    cancel() { tap = null; },
  });
  capture(rose, {
    start(point) {
      if (!enabled()) return;
      drag = clientPoint(point);
      rose.setAttribute('data-arrastrando', '');
    },
    move(point) { if (drag) positionRose(shifted(clientPoint(point))); },
    end(point) {
      if (!drag) return;
      const client = clientPoint(point);
      const joined = distance(shifted(client), destination) <= snapDistance;
      const tapped = distance(client, drag) <= 10;
      resetRose();
      if (joined && !tapped) connect();
      else if (tapped) select('rose');
    },
    cancel: resetRose,
  });
  view.controls.equivalent.addEventListener('click', connect, { signal });

  return {
    handle(event) { if (event.type === 'sync' || event.type === 'layout') layout(); },
    exit() {
      lavender.hidden = rose.hidden = true;
      lavender.removeAttribute('data-elegido');
      lavender.removeAttribute('data-al-alcance');
      rose.removeAttribute('data-elegido');
      leftSilk.remove();
      rightSilk.remove();
    },
  };
});
