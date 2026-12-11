import { clampRingOffset, freshSnapshot, normalizeDrawing } from '../core/state.js';
import { preparedStar } from '../interaction/drawing.js';

export const previewStorageKey = 'sinfonia-nosotros:6m:escultura:v1';

/** @typedef {import('../core/state.js').Snapshot} Snapshot */
/** @typedef {{type: 'SET_RING_OFFSET', index: number, degrees: number} | {type: 'SET_DRAWING', drawing: Snapshot['drawing']} | {type: 'SET_MOTION', reduced: boolean}} Edit */

export function initialPreview() {
  return { ...freshSnapshot(), drawing: preparedStar() };
}

/** @param {Snapshot} stable @param {Edit} action @returns {Snapshot} */
export function reducePreview(stable, action) {
  switch (action.type) {
    case 'SET_RING_OFFSET': {
      const { index, degrees } = action;
      if (!Number.isInteger(index) || index < 0 || index > 2 || !Number.isFinite(degrees)) return stable;
      const offset = Math.round(10 * clampRingOffset(degrees)) / 10;
      if (stable.ringOffsetsDeg[index] === offset) return stable;
      /** @type {Snapshot['ringOffsetsDeg']} */
      const ringOffsetsDeg = [...stable.ringOffsetsDeg];
      ringOffsetsDeg[index] = offset;
      return { ...stable, ringOffsetsDeg };
    }
    case 'SET_DRAWING': {
      const drawing = normalizeDrawing(action.drawing);
      return drawing === undefined ? stable : { ...stable, drawing };
    }
    case 'SET_MOTION': {
      const motion = action.reduced ? 'reduced' : 'system';
      if (motion === stable.settings.motion) return stable;
      return { ...stable, settings: { ...stable.settings, motion } };
    }
  }
}
