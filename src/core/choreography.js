import { finalSculpture, frontPose, mix } from '../graphics/shape.js';

/** @typedef {import('./state.js').Snapshot} Snapshot */
/** @typedef {import('../graphics/shape.js').Sculpture} Sculpture */
/** @typedef {{growth?: number, rings?: Snapshot['ringOffsetsDeg'], hideDrawing?: boolean,
 * joining?: import('../graphics/shape.js').Pose['joining']}} Edits */

export const growthSeconds = 3;
export const finaleSeconds = 10;
export const arrivalSeconds = 0.8;
export const fadeSeconds = 0.2;

/** @param {number} value @param {number} start @param {number} end */
function section(value, start, end) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

/** @param {number} index @param {Snapshot} snapshot @param {number} progress @param {Edits} [edits] @returns {Sculpture} */
export function movementModel(index, snapshot, progress, edits = {}) {
  const signatureTravel = index === 3 ? progress : index > 3 ? 1 : 0;
  return {
    seed: snapshot.seed,
    ringOffsetsDeg: edits.rings ?? snapshot.ringOffsetsDeg,
    drawing: index >= 3 && !edits.hideDrawing ? snapshot.drawing : null,
    growth: index === 4 ? edits.growth ?? snapshot.growth : index > 4 ? 1 : 0,
    opening: 0,
    pose: {
      ...frontPose,
      envelope: index === 0 ? progress : 1,
      threads: index === 1 ? progress : index > 1 ? 1 : 0,
      loops: index >= 2 ? 1 : 0,
      signatureTravel,
      lights: index === 5 ? progress : 0,
      joining: edits.joining ?? frontPose.joining,
      shimmer: Math.sin(Math.PI * progress) * (index === 0 || index === 5 ? 1 : 0.55),
      threadSwing: index === 1 ? -0.37 * Math.sin(Math.PI * progress) : 0,
      framing: signatureTravel,
    },
  };
}

/** @param {number} index @param {Snapshot} snapshot @param {number} progress */
export function arrivalModel(index, snapshot, progress) {
  const next = movementModel(index, snapshot, 0);
  if (next.pose) {
    if (index === 2) next.pose.loops = progress;
    next.pose.shimmer = 0.42 * Math.sin(progress * Math.PI);
  }
  return next;
}

/** @param {Snapshot} snapshot @param {number} seconds @returns {Sculpture} */
export function finaleModel(snapshot, seconds) {
  const winding = section(seconds, 0, 2);
  const frame = winding * (1 - section(seconds, 8, 10));
  return {
    ...finalSculpture(snapshot),
    opening: Math.min(1, Math.max(0, (seconds - 2) / 4)),
    pose: {
      ...frontPose,
      signature: 1 - section(seconds, 0, 1.25) + section(seconds, 6, 8),
      inkLength: seconds < 2 ? 1 : section(seconds, 6, 8),
      shimmer: 0.62 * Math.sin(Math.PI * winding) + 0.74 * Math.sin(Math.PI * section(seconds, 3.8, 6.5)),
      yaw: mix(0, -13, frame) + 16 * section(seconds, 2, 6.5) * frame,
      pitch: mix(0, 7, frame) - 10 * section(seconds, 2, 6.5) * frame,
      threadSwing: -0.58 * Math.sin(Math.PI * winding),
    },
  };
}
