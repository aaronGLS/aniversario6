import { normalizeDrawing } from '../core/state.js';

/** @typedef {{x: number, y: number}} Point */
const maxSamples = 512;
const maxPoints = 128;

/** @param {Point[]} samples @param {Point} point */
export function appendSample(samples, point) {
  const last = samples.at(-1);
  if (last && last.x === point.x && last.y === point.y) return;
  if (samples.length === maxSamples) {
    for (let i = 2; i < maxSamples; i += 2) samples[i / 2] = samples[i];
    samples[maxSamples / 2] = samples[maxSamples - 1];
    samples.length = maxSamples / 2 + 1;
  }
  samples.push(point);
}

/** @param {Point} point @param {number} low @param {number} high */
function bound(point, low = 0, high = 1) {
  return { x: Math.min(high, Math.max(low, point.x)), y: Math.min(high, Math.max(low, point.y)) };
}

/** @param {Point} point */
function littleCircle(point) {
  const r = 0.027;
  const center = bound(point, r, 1 - r);
  return Array.from({ length: 32 }, (_, i) => {
    const t = 2 * Math.PI * i / 31;
    return { x: center.x + r * Math.cos(t), y: center.y + r * Math.sin(t) };
  });
}

/** @param {Point[]} points @param {number[]} lengths */
function resample(points, lengths) {
  const count = Math.min(maxPoints, Math.max(points.length, 2));
  const total = lengths[lengths.length - 1];
  let segment = 1;
  return Array.from({ length: count }, (_, index) => {
    if (index === 0) return points[0];
    if (index === count - 1) return points[points.length - 1];
    const distance = total * index / (count - 1);
    while (lengths[segment] < distance) segment++;
    const fraction = (distance - lengths[segment - 1]) / (lengths[segment] - lengths[segment - 1]);
    const [a, b] = [points[segment - 1], points[segment]];
    return { x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction };
  });
}

/** @param {Point[]} samples @param {'star' | 'custom'} [kind] */
export function finishDrawing(samples, kind = 'custom') {
  /** @type {Point[]} */
  const points = [];
  const lengths = [0];
  for (const sample of samples) {
    if (!Number.isFinite(sample.x) || !Number.isFinite(sample.y)) return null;
    const point = bound(sample);
    const prev = points.at(-1);
    const segment = prev ? Math.hypot(point.x - prev.x, point.y - prev.y) : 0;
    if (prev && segment === 0) continue;
    if (prev) lengths.push(lengths[lengths.length - 1] + segment);
    points.push(point);
  }
  if (!points.length) return null;
  const total = lengths[lengths.length - 1];
  if (total < 0.015) return normalizeDrawing({ kind, points: littleCircle(points[0]) }) ?? null;
  const sampled = resample(points, lengths);
  const smoothed = sampled.map((point, index) => {
    const before = sampled[index - 1];
    const after = sampled[index + 1];
    if (!before || !after) return point;
    const turn = (point.x - before.x) * (after.x - point.x) + (point.y - before.y) * (after.y - point.y);
    if (turn <= 0) return point;
    return { x: (before.x + 6 * point.x + after.x) / 8, y: (before.y + 6 * point.y + after.y) / 8 };
  });
  return normalizeDrawing({ kind, points: smoothed }) ?? null;
}

export function preparedStar() {
  const points = Array.from({ length: 11 }, (_, i) => {
    const angle = i * Math.PI / 5 - Math.PI / 2;
    const radius = i % 2 === 0 ? 0.36 : 0.15;
    return { x: 0.5 + radius * Math.cos(angle), y: 0.5 + radius * Math.sin(angle) };
  });
  // Evenly spaced subdivisions let the star retain its tips through resampling.
  const path = points.slice(0, -1).flatMap((a, i) => Array.from({ length: 8 }, (_, step) => {
    const b = points[i + 1];
    return { x: a.x + (b.x - a.x) * step / 8, y: a.y + (b.y - a.y) * step / 8 };
  }));
  path.push(points[0]);
  return finishDrawing(path, 'star');
}
