import { camera } from '../config/visual.js';

/** @typedef {{x: number, y: number, z: number}} Point3 */
/** @typedef {{envelope: number, threads: number, loops: number, signature: number, signatureTravel: number,
 * lights: number, shimmer: number, framing: number, yaw: number, pitch: number, threadSwing: number, inkLength: number,
 * joining: {x: number, y: number, radius: number}}} Pose */
/** @typedef {{seed: string, ringOffsetsDeg: [number, number, number], drawing: import('../core/state.js').Drawing | null,
 * growth: number, opening: number, pose?: Pose}} Sculpture */

export const tau = 2 * Math.PI;
export const radians = Math.PI / 180;
export const coreRadius = 0.18;
export const envelopeRadius = 0.62;
export const rings = [
  { radius: 0.82, rotation: [65, 0, 0] },
  { radius: 1.02, rotation: [20, 55, 0] },
  { radius: 1.22, rotation: [0, 20, 55] },
];
/** @param {number} index @param {number} [opening] */
export function petalAngle(index, opening = 0) {
  return index * tau / 6 + 0.24 * Math.sin(Math.PI * opening);
}

export const ringTube = 0.012;
export const signaturePlane = { side: 0.94, x: 0.04, y: 1.78, z: -0.32 };
export const drawingPlane = { side: 1.54, x: 0, y: 0, z: 0.84 };

// Open, interlaced ribbons engraved around the original cloud of particles.
// Both renderers sample the same resting curves once.
export const envelopeStrands = Array.from({ length: 24 }, (_, index) => {
  const family = Math.floor(index / 12);
  const strand = (index % 12) / 11;
  return Array.from({ length: 73 }, (_, step) => {
    const t = step / 72;
    const arc = (-0.32 + 0.91 * t + 0.50 * family) * tau;
    const latitude = 0.46 * Math.sin(1.9 * arc + 0.35)
      + (strand - 0.5) * (0.14 + 0.57 * Math.sin(arc + 0.3) ** 2);
    const radius = envelopeRadius * (0.98 + 0.03 * Math.sin(2 * arc));
    return rotateZ({
      x: radius * Math.cos(latitude) * Math.cos(arc),
      y: radius * Math.sin(latitude),
      z: radius * Math.cos(latitude) * Math.sin(arc),
    }, (family ? -0.56 : 0.42));
  });
});

/** @param {number} growth @param {number} index */
export function petalGrowth(growth, index) {
  // Opposite petals unfold in pairs. The gesture still controls total growth.
  const delay = (index % 3) * 0.17;
  const t = Math.max(0, Math.min(1, (growth - delay) / (1 - delay)));
  return t * (2 - t);
}
/** @type {Readonly<Pose>} */
export const frontPose = Object.freeze({
  envelope: 1, threads: 1, loops: 1, signature: 1, signatureTravel: 1, lights: 1, shimmer: 0, framing: 1, yaw: 0, pitch: 0,
  threadSwing: 0, inkLength: 1,
  joining: Object.freeze({ x: 0, y: 0, radius: 1.56 }),
});

/** @param {import('../core/state.js').Snapshot} snapshot @returns {Sculpture} */
export function finalSculpture({ seed, ringOffsetsDeg, drawing }) {
  return { seed, ringOffsetsDeg, drawing, growth: 1, opening: 1 };
}

/** @param {Point3} point @param {number} angle @returns {Point3} */
export function rotateZ({ x, y, z }, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: x * cos - y * sin, y: x * sin + y * cos, z };
}

/** @param {number} index @param {number} offset @param {number} angle @returns {Point3} */
export function ringPoint(index, offset, angle) {
  const { radius, rotation } = rings[index];
  const [xAngle, yAngle, zAngle] = rotation.map((degrees) => degrees * radians);
  const xz = { x: radius * Math.cos(angle), y: 0, z: radius * Math.sin(angle) };
  const point = rotateZ(xz, offset * radians + zAngle);
  const x = point.x * Math.cos(yAngle) + point.z * Math.sin(yAngle);
  const z = -point.x * Math.sin(yAngle) + point.z * Math.cos(yAngle);
  return { x, y: point.y * Math.cos(xAngle) - z * Math.sin(xAngle), z: point.y * Math.sin(xAngle) + z * Math.cos(xAngle) };
}

/** @param {number} u @param {number} v @param {number} opening @param {number} [growth] @returns {Point3} */
export function petalPoint(u, v, opening, growth = 1) {
  const arch = Math.sin(Math.PI * u);
  const blade = Math.sin(Math.PI * u ** 1.26) ** 0.78;
  const sweep = 0.19 * u ** 2 - 0.12 * arch + 0.08 * Math.sin(2 * Math.PI * u);
  const lip = Math.abs(v) ** 2.4;
  const flute = 0.023 * Math.cos((v + 0.19 * arch) * 3.5 * Math.PI);
  const fold = 0.11 * (1 - Math.abs(v)) + lip * (0.15 + 0.11 * v)
    + 0.16 * v * Math.sin(4.5 * u) + flute;
  const curl = 0.31 * u ** 3 - 0.15 * Math.sin(2 * Math.PI * u);
  const edge = 1 + 0.14 * v * Math.sin(1.6 * Math.PI * u) + 0.085 * lip * Math.sin(4 * Math.PI * u);
  return {
    x: (0.13 + (0.57 + 0.63 * opening) * u - 0.045 * lip * blade) * growth,
    y: ((0.19 + 0.17 * opening) * blade * v * edge + sweep) * growth,
    z: (blade * fold + curl + 0.54 * (1 - opening) * u ** 2) * growth,
  };
}

// Fine ridges fan out from the spine and bend back towards the tip.
export const petalRibs = Array.from({ length: 13 }, (_, rib) => {
  const side = Math.sign(rib - 6);
  const rank = Math.abs(rib - 6) / 6;
  return Array.from({ length: 25 }, (_, step) => {
    const t = step / 24;
    const u = 0.055 + 0.3 * rank + t * (0.925 - 0.46 * rank);
    const v = -0.1 * Math.sin(Math.PI * u)
      + side * Math.sin(t * Math.PI * (1 - rank * 0.46)) * (0.17 + 0.74 * rank);
    return { u, v };
  });
});

/** @param {number} t @param {number} index @returns {Point3} */
export function filamentPoint(t, index) {
  const angle = (1.4 * t + index * 0.5) * tau;
  const arch = Math.sin(Math.PI * t);
  return {
    x: (t - 0.5) * 2.13,
    y: Math.sin(angle) * (0.18 + arch * 0.16) + (t - 0.5) * 0.52,
    z: Math.cos(angle) * 0.29,
  };
}

/** @param {number} from @param {number} to @param {number} progress */
export function mix(from, to, progress) {
  return from + (to - from) * progress;
}

/** @param {number} progress */
export function inkPlane(progress) {
  return {
    side: mix(drawingPlane.side, signaturePlane.side, progress),
    x: mix(drawingPlane.x, signaturePlane.x, progress),
    y: mix(drawingPlane.y, signaturePlane.y, progress),
    z: mix(drawingPlane.z, signaturePlane.z, progress),
  };
}

/** @param {{x: number, y: number}} point @param {number} [travel] @returns {Point3} */
export function signaturePoint(point, travel = 1) {
  const { side, x, y, z } = travel === 1 ? signaturePlane : inkPlane(travel);
  return { x: x + (point.x - 0.5) * side, y: y + (0.5 - point.y) * side, z };
}

/** @param {number} opening @param {number} index */
export function petalOpening(opening, index) {
  const value = Math.min(1, Math.max(0, (opening - index * 0.086) / 0.57));
  return value * value * (3 - 2 * value);
}

/** @param {number} index @param {number} opening @param {number} growth @param {Pose} pose */
export function petalGleam(index, opening, growth, pose) {
  if (opening > 0 && opening < 1) {
    const edge = petalPoint(0.12 + 0.83 * opening, -0.84, opening, growth);
    edge.z += 0.014;
    return { point: rotateZ(edge, petalAngle(index, opening)), strength: Math.sin(Math.PI * opening) };
  }
  return { point: accentPoint(index, opening, growth, pose), strength: 0.49 * pose.lights + 0.64 * Math.sin(Math.PI * pose.lights) };
}

/** @param {number} index @param {number} opening @param {number} growth @param {Pose} pose */
export function accentPoint(index, opening, growth, pose) {
  const { lights, joining } = pose;
  const travel = Math.min(1, Math.max(0, (lights - index * 0.045) / 0.775));
  const angle = petalAngle(index, opening);
  const tip = rotateZ(petalPoint(0.94, 0, opening, growth), angle);
  const launch = index * tau / 6;
  const fromX = joining.x + joining.radius * Math.cos(launch);
  const fromY = joining.y + joining.radius * 0.77 * Math.sin(launch);
  const arc = Math.sin(Math.PI * travel);
  return {
    x: mix(fromX, tip.x, travel) + arc * 0.58 * Math.sin(launch),
    y: mix(fromY, tip.y, travel) - arc * 0.58 * Math.cos(launch),
    z: (tip.z + 0.045) * travel + arc * 0.65,
  };
}

/** @param {Pose} before @param {Pose} after */
export function reframed(before, after) {
  return before.framing !== after.framing || before.yaw !== after.yaw || before.pitch !== after.pitch;
}

/** @param {string} seed */
export function seededRandom(seed) {
  let state = 2166136261;
  for (const character of seed) state = Math.imul(state ^ character.charCodeAt(0), 16777619);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** @param {number} fraction @param {() => number} random @returns {Point3} */
export function dustPoint(fraction, random) {
  if (fraction >= 0.30 && fraction < 0.63) {
    const a = (-0.43 + 1.76 * random()) * Math.PI;
    const spread = random() + random() - 1;
    const radius = 1.66 + 0.21 * Math.sin(2 * a) + spread * 0.21;
    const x = radius * Math.cos(a);
    return { x, y: 0.74 * radius * Math.sin(a) + 0.30 * x, z: -0.66 + 0.24 * Math.sin(a) };
  }
  const angle = random() * tau;
  const vertical = random() * 2 - 1;
  const equator = Math.sqrt(1 - vertical * vertical);
  const near = fraction < 0.30;
  const radius = near ? envelopeRadius * (0.81 + random() * 0.34) : 0.96 + 2.66 * random() ** 0.72;
  return {
    x: Math.cos(angle) * equator * radius,
    y: Math.sin(angle) * equator * radius * (near ? 1 : 0.75),
    z: near ? vertical * radius : -0.5 - 2.18 * random(),
  };
}

// Bounds of both petal poses, the complete drawing plane and every allowed ring tilt.
const fullInk = [signaturePoint({ x: 0, y: 0 }), signaturePoint({ x: 1, y: 0 }),
  signaturePoint({ x: 0, y: 1 }), signaturePoint({ x: 1, y: 1 })];
/** @type {Point3[]} */
const envelope = [];
for (let i = 0; i < 6; i++) {
  for (let step = 0; step <= 16; step++) {
    for (const side of [-1, 0, 1]) {
      envelope.push(rotateZ(petalPoint(step / 16, side, 0), petalAngle(i)));
      envelope.push(rotateZ(petalPoint(step / 16, side, 1), petalAngle(i)));
    }
  }
}
for (let i = 0; i < rings.length; i++) {
  for (let offset = -35; offset <= 35; offset += 5) {
    for (let step = 0; step < 48; step++) envelope.push(ringPoint(i, offset, step * tau / 48));
  }
}

/** @param {number} width @param {number} height @param {Pose} [pose] */
export function fitSculpture(width, height, pose = frontPose) {
  const tangent = Math.tan(camera.fov * radians / 2);
  const horizontal = tangent * width / height;
  const centerY = camera.centerY * pose.framing;
  const cy = Math.cos(pose.yaw * radians);
  const sy = Math.sin(pose.yaw * radians);
  const cx = Math.cos(pose.pitch * radians);
  const sx = Math.sin(pose.pitch * radians);
  /** @param {Point3} point */
  function distanceFor(point) {
    const depth = point.y * sx + point.z * cx;
    const x = point.x * cy + depth * sy;
    const y = point.y * cx - point.z * sx;
    const z = -point.x * sy + depth * cy;
    return z + Math.max(Math.abs(x) / horizontal, Math.abs(y - centerY) / tangent) / camera.coverage;
  }
  let distance = 0;
  for (const point of envelope) distance = Math.max(distance, distanceFor(point));
  let outer = distance;
  for (const point of fullInk) outer = Math.max(outer, distanceFor(point));
  const paddedDistance = mix(distance, outer, pose.framing) + 0.075;
  return {
    distance: paddedDistance,
    centerY,
    /** @param {Point3} point @param {{x: number, y: number}} [target] */
    project(point, target = { x: 0, y: 0 }) {
      const depth = point.y * sx + point.z * cx;
      const z = -point.x * sy + depth * cy;
      const scale = height / (2 * tangent * (paddedDistance - z));
      target.x = width / 2 + (point.x * cy + depth * sy) * scale;
      target.y = height / 2 - (point.y * cx - point.z * sx - centerY) * scale;
      return target;
    },
  };
}
