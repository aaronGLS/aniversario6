import { movementModel } from '../core/choreography.js';
import { captureGesture } from '../interaction/pointer.js';

/** @typedef {import('../core/state.js').Snapshot} Snapshot */
/** @typedef {import('../core/state.js').Action} Action */
/** @typedef {import('../interaction/pointer.js').Point} Point */
/** @typedef {import('../interaction/pointer.js').Gesture} Gesture */
/** @typedef {import('../graphics/shape.js').Sculpture} Sculpture */
/** @typedef {{type: 'layout' | 'sync' | 'motion' | 'pause'} | {type: 'frame', delta: number}} MovementEvent */
/** @typedef {{view: ReturnType<typeof import('../ui/view.js').createView>, stage: ReturnType<typeof import('../graphics/stage.js').createStage>,
 * snapshot: () => Snapshot, dispatch: (action: Action) => void, enabled: () => boolean, reduced: () => boolean,
 * show: (model: Sculpture, veilOpacity?: number) => void, owner: import('../interaction/pointer.js').PointerOwner}} Context */
/** @typedef {Context & {signal: AbortSignal, capture: (target: HTMLElement, gesture: Gesture) => () => void,
 * refresh: () => void}} InteractionContext */
/** @typedef {{handle?: (event: MovementEvent) => void, edits?: () => import('../core/choreography.js').Edits, exit?: () => void}} Interaction */

/** @param {number} index @param {number} seconds @param {(context: InteractionContext, snapshot: Snapshot) => Interaction} setup */
export function defineMovement(index, seconds, setup) {
  return {
    index, seconds,
    /** @param {Context} context @param {Snapshot} snapshot */
    enter(context, snapshot) {
      const lifetime = new AbortController();
      const { signal } = lifetime;
      /** @type {(() => void)[]} */
      const cancellations = [];
      const effects = setup({
        ...context, signal,
        capture(target, gesture) {
          const cancel = captureGesture(target, gesture, signal, context.owner);
          cancellations.push(cancel);
          return cancel;
        },
        refresh() { applyProgress(0); },
      }, snapshot);

      /** @param {number} progress @param {Snapshot} [stable] */
      function applyProgress(progress, stable = context.snapshot()) {
        const view = movementModel(index, stable, progress, effects.edits?.());
        context.show(view, index === 0 ? 1 - progress : 0);
      }
      function cancelPointers() {
        for (const cancel of cancellations) cancel();
      }

      return {
        applyProgress,
        cancelPointers,
        /** @param {MovementEvent} event */
        handle(event) { effects.handle?.(event); },
        getStableParameters: context.snapshot,
        exit() {
          lifetime.abort();
          effects.exit?.();
        },
      };
    },
  };
}

/** @param {HTMLElement | SVGElement} target @param {Point} point */
export function place(target, point) {
  target.style.left = point.x + 'px';
  target.style.top = point.y + 'px';
}

/** @param {Point} first @param {Point} second */
export function distance(first, second) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

/** @param {import('../interaction/pointer.js').PointerPoint} point */
export function clientPoint(point) { return { x: point.clientX, y: point.clientY }; }
