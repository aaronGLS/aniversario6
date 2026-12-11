import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pixelRatio, profiles } from '../../src/config/visual.js';
import { decodeSnapshot } from '../../src/core/state.js';
import { fitSculpture, ringPoint, signaturePoint } from '../../src/graphics/shape.js';
import { appendSample, finishDrawing, preparedStar } from '../../src/interaction/drawing.js';
import { initialPreview, reducePreview } from '../../src/preview/state.js';

test('tilting each ring alters its projection without moving the shared frame', () => {
  for (const [width, height] of [[280, 224], [900, 310], [920, 760]]) {
    const { project } = fitSculpture(width, height);
    for (let ring = 0; ring < 3; ring++) {
      const base = project(ringPoint(ring, 0, Math.PI / 3));
      const moved = project(ringPoint(ring, 35, Math.PI / 3));
      assert.ok(Math.hypot(moved.x - base.x, moved.y - base.y) > 5);
      for (const offset of [-35, 0, 35]) {
        for (let point = 0; point < 64; point++) {
          const projected = project(ringPoint(ring, offset, point * Math.PI / 32));
          assert.ok(Math.abs(projected.x - width / 2) < width * 0.425);
          assert.ok(Math.abs(projected.y - height / 2) < height * 0.425);
        }
      }
    }
    const ink = project(signaturePoint({ x: 1, y: 0 }));
    assert.ok(ink.y > height * 0.075 && ink.x < width * 0.925);
  }
});

test('long strokes keep their endpoints and serialize as a bounded normalized drawing', () => {
  /** @type {import('../../src/interaction/drawing.js').Point[]} */
  const samples = [];
  for (let i = 0; i < 2200; i++) appendSample(samples, { x: i / 2199, y: 0.5 + 0.42 * Math.sin(i / 120) });
  assert.ok(samples.length <= 512);
  const drawing = finishDrawing(samples);
  assert.ok(drawing);
  assert.equal(drawing.points.length, 128);
  assert.deepEqual(drawing.points[0], { x: 0, y: 0.5 });
  assert.equal(drawing.points.at(-1)?.x, 1);
  const stable = reducePreview(initialPreview(), { type: 'SET_DRAWING', drawing });
  assert.deepEqual(decodeSnapshot(JSON.stringify(stable))?.drawing, drawing);
});

test('a tap at the edge keeps a closed circle inside the drawing plane', () => {
  const drawing = finishDrawing([{ x: 0.001, y: 1 }]);
  assert.ok(drawing);
  assert.equal(drawing.points.length, 32);
  assert.ok(drawing.points.every(({ x, y }) => x >= 0 && x <= 1 && y >= 0 && y <= 1));
  assert.deepEqual(drawing.points[0], drawing.points.at(-1));
  assert.notDeepEqual(drawing.points, preparedStar()?.points);
});

test('editing clamps only the target ring and rejects bad commands', () => {
  const before = initialPreview();
  const after = reducePreview(before, { type: 'SET_RING_OFFSET', index: 1, degrees: -72 });
  assert.deepEqual(after.ringOffsetsDeg, [0, -35, 0]);
  assert.deepEqual(before.ringOffsetsDeg, [0, 0, 0]);
  assert.equal(reducePreview(after, { type: 'SET_RING_OFFSET', index: -1, degrees: 22 }), after);
  assert.equal(reducePreview(after, { type: 'SET_RING_OFFSET', index: 1, degrees: Number.NaN }), after);
  assert.equal(reducePreview(after, { type: 'SET_RING_OFFSET', index: 1, degrees: -60 }), after);
});

test('the pixel budget takes precedence over the device ratio on dense displays', () => {
  for (const profile of /** @type {Array<keyof typeof profiles>} */ (Object.keys(profiles))) {
    const ratio = pixelRatio(2560, 1440, 3, profile);
    assert.ok(ratio <= profiles[profile].dpr);
    assert.ok(Math.floor(2560 * ratio) * Math.floor(1440 * ratio) <= profiles[profile].pixels);
  }
  assert.equal(pixelRatio(320, 240, 2, 'standard'), 1.25);
});
