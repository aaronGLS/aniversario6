import { palette } from '../config/visual.js';
import { clampRingOffset } from '../core/state.js';
import { ringPoint, tau } from '../graphics/shape.js';
import { pathData, svg } from '../graphics/svg-sculpture.js';
import { defineMovement, distance } from './movement.js';

/** @typedef {import('../core/state.js').Snapshot['ringOffsetsDeg']} Offsets */

export const harmony = defineMovement(2, 1, ({ view, stage, snapshot, enabled, dispatch, signal, capture, refresh }) => {
  const { ring } = view.art;
  const { ring: selector, left, right, acceptRings } = view.controls;
  const guide = svg('svg', { 'aria-hidden': 'true', fill: 'none', stroke: 'var(--anillo)' });
  const marks = svg('path', { 'stroke-linecap': 'round', opacity: 0.88 });
  const arc = svg('path', { 'stroke-width': 3, 'stroke-linecap': 'round', class: 'anillo-elegido' });
  const handle = svg('g');
  handle.append(svg('circle', { r: 11, fill: 'var(--panel)' }),
    svg('path', { fill: 'var(--anillo)', stroke: 'none', d: 'M0-8Q1-1 7 0Q1 1 0 8Q-1 1-7 0Q-1-1 0-8Z' }));
  guide.append(marks, arc, handle);
  ring.append(guide);
  selector.value = '0';
  /** @type {{index: number, startX: number, angle: number} | null} */
  let drag = null;
  /** @type {Offsets | undefined} */
  let draft;

  function present() {
    const index = Number(selector.value);
    view.ringAngle((draft ?? snapshot().ringOffsetsDeg)[index]);
    view.root.style.setProperty('--anillo', [palette.gold, palette.lavender, palette.rose][index]);
    ring.hidden = !enabled();
    if (ring.hidden) return;
    const offset = (draft ?? snapshot().ringOffsetsDeg)[index];
    const center = stage.project({ x: 0, y: 0, z: 0 });
    const ticks = [];
    const track = [];
    for (let i = -8; i <= 8; i++) {
      const a = (0.91 + i * 0.012) * tau;
      const p = stage.project(ringPoint(index, offset, a));
      track.push(p);
      if (i === 0) {
        handle.setAttribute('transform', `translate(${p.x} ${p.y})`);
        continue;
      }
      const dx = p.x - center.x;
      const dy = p.y - center.y;
      const radius = Math.hypot(dx, dy) || 1;
      const length = i % 4 === 0 ? 9 : i % 2 === 0 ? 5 : 2;
      ticks.push(`M${p.x + dx * 6 / radius} ${p.y + dy * 6 / radius}l${dx * length / radius} ${dy * length / radius}`);
    }
    arc.setAttribute('d', pathData(track));
    marks.setAttribute('d', ticks.join(''));
  }

  /** @param {import('../interaction/pointer.js').Point} point */
  function selectRing(point) {
    const box = ring.getBoundingClientRect();
    const target = { x: point.x * box.width, y: point.y * box.height };
    const offsets = snapshot().ringOffsetsDeg;
    let found = Number(selector.value);
    let closest = 24;
    for (const [index, angle] of offsets.entries()) {
      for (let step = 0; step < 48; step++) {
        const gap = distance(target, stage.project(ringPoint(index, angle, step * tau / 48)));
        if (gap >= closest) continue;
        found = index;
        closest = gap;
      }
    }
    return found;
  }

  /** @param {number} x */
  function degreesAt(x) {
    return drag ? Math.round(10 * clampRingOffset(drag.angle + (x - drag.startX) * 70)) / 10 : 0;
  }
  function discard() {
    drag = null;
    draft = undefined;
    if (enabled()) refresh();
    present();
  }

  const cancel = capture(ring, {
    start(point) {
      if (!enabled()) return;
      const index = selectRing(point);
      selector.value = String(index);
      drag = { index, startX: point.x, angle: snapshot().ringOffsetsDeg[index] };
      present();
    },
    move(point) {
      if (!drag) return;
      draft = [...snapshot().ringOffsetsDeg];
      draft[drag.index] = degreesAt(point.x);
      refresh();
      present();
    },
    end(point) {
      if (!drag) return;
      const { index } = drag;
      const degrees = degreesAt(point.x);
      discard();
      dispatch({ type: 'SET_RING_OFFSET', index, degrees });
    },
    cancel: discard,
  });
  selector.addEventListener('change', () => { cancel(); present(); }, { signal });
  for (const [control, step] of /** @type {[HTMLButtonElement, number][]} */ ([[left, -5], [right, 5]])) {
    control.addEventListener('click', () => {
      cancel();
      const index = Number(selector.value);
      dispatch({ type: 'SET_RING_OFFSET', index, degrees: snapshot().ringOffsetsDeg[index] + step });
    }, { signal });
  }
  acceptRings.addEventListener('click', () => {
    cancel();
    dispatch({ type: 'ACCEPT_RINGS' });
  }, { signal });

  return {
    edits: () => ({ rings: draft }),
    handle(event) { if (event.type === 'sync' || event.type === 'layout') present(); },
    exit() {
      ring.hidden = true;
      guide.remove();
      view.root.style.removeProperty('--anillo');
    },
  };
});
