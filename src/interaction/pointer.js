/** @typedef {{x: number, y: number}} Point */
/** @typedef {Point & {clientX: number, clientY: number}} PointerPoint */
/** @typedef {{start: (point: PointerPoint) => void, move: (point: PointerPoint) => void,
 * end: (point: PointerPoint) => void, cancel: () => void}} Gesture */
/** @typedef {{id: number | null}} PointerOwner */

/** @param {HTMLElement} target @param {Gesture} gesture @param {AbortSignal} signal @param {PointerOwner} [owner] */
export function captureGesture(target, gesture, signal, owner = { id: null }) {
  /** @type {number | null} */
  let pointer = null;

  /** @param {PointerEvent} event */
  function position(event) {
    const box = target.getBoundingClientRect();
    const { clientX, clientY } = event;
    return { x: (clientX - box.left) / Math.max(1, box.width), y: (clientY - box.top) / Math.max(1, box.height), clientX, clientY };
  }

  function release() {
    const id = pointer;
    pointer = null;
    if (id !== null && owner.id === id) owner.id = null;
    if (id !== null && target.hasPointerCapture(id)) target.releasePointerCapture(id);
  }

  function cancel() {
    if (pointer === null) return;
    release();
    gesture.cancel();
  }

  target.addEventListener('pointerdown', (event) => {
    if (owner.id !== null || !event.isPrimary || event.button !== 0) return;
    pointer = event.pointerId;
    try {
      target.setPointerCapture(pointer);
    } catch {
      pointer = null;
      return;
    }
    owner.id = pointer;
    gesture.start(position(event));
  }, { signal });
  target.addEventListener('pointermove', (event) => {
    if (pointer === event.pointerId) gesture.move(position(event));
  }, { signal });
  target.addEventListener('pointerup', (event) => {
    if (pointer !== event.pointerId) return;
    release();
    gesture.end(position(event));
  }, { signal });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    target.addEventListener(type, (event) => {
      if (event instanceof PointerEvent && pointer === event.pointerId) cancel();
    }, { signal });
  }
  signal.addEventListener('abort', cancel, { once: true });
  return cancel;
}
