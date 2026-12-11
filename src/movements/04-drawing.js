import { signaturePoint } from '../graphics/shape.js';
import { pathData } from '../graphics/svg-sculpture.js';
import { appendSample, finishDrawing, preparedStar } from '../interaction/drawing.js';
import { defineMovement, place } from './movement.js';

export const drawing = defineMovement(3, 1.5, ({ view, stage, enabled, dispatch, signal, snapshot, capture, refresh }, saved) => {
  const { drawing: frame, draft } = view.art;
  const { equivalent, redraw, acceptDrawing } = view.controls;
  let editing = saved.drawing === null;
  /** @type {import('../interaction/drawing.js').Point[]} */
  const samples = [];

  function layout() {
    const ready = !editing && snapshot().drawing !== null;
    view.drawingReady(ready, enabled());
    frame.hidden = ready || !enabled();
    if (frame.hidden) return;
    const topLeft = stage.project(signaturePoint({ x: 0, y: 0 }, 0));
    const bottomRight = stage.project(signaturePoint({ x: 1, y: 1 }, 0));
    place(frame, { x: (topLeft.x + bottomRight.x) / 2, y: (topLeft.y + bottomRight.y) / 2 });
    frame.style.width = (bottomRight.x - topLeft.x) + 'px';
    frame.style.height = (bottomRight.y - topLeft.y) + 'px';
  }

  /** @param {import('../interaction/drawing.js').Point} point */
  function sample(point) {
    appendSample(samples, { x: Math.min(1, Math.max(0, point.x)), y: Math.min(1, Math.max(0, point.y)) });
    draft.setAttribute('d', pathData(samples.map(({ x, y }) => ({ x: x * 1000, y: y * 1000 }))));
  }
  function clear() {
    samples.length = 0;
    draft.setAttribute('d', '');
  }
  /** @param {ReturnType<typeof finishDrawing>} value */
  function keep(value) {
    if (!value || !enabled()) return;
    editing = false;
    dispatch({ type: 'SET_DRAWING', drawing: value });
    layout();
  }

  const cancel = capture(frame, {
    start(point) { if (enabled()) { clear(); sample(point); } },
    move(point) { if (samples.length) sample(point); },
    end(point) {
      if (!samples.length) return;
      sample(point);
      const finished = finishDrawing(samples);
      clear();
      keep(finished);
    },
    cancel: clear,
  });
  equivalent.addEventListener('click', () => {
    cancel();
    keep(preparedStar());
  }, { signal });
  redraw.addEventListener('click', () => {
    if (!enabled()) return;
    cancel();
    editing = true;
    refresh();
    layout();
    view.focus();
  }, { signal });
  acceptDrawing.addEventListener('click', () => {
    if (!editing) dispatch({ type: 'ACCEPT_DRAWING' });
  }, { signal });

  return {
    edits: () => ({ hideDrawing: editing }),
    handle(event) { if (event.type === 'sync' || event.type === 'layout') layout(); },
    exit() { frame.hidden = true; clear(); view.drawingReady(false, false); },
  };
});
