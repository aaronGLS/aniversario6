import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createQuality } from '../../src/graphics/quality.js';

/** @param {ReturnType<typeof createQuality>} quality @param {number} duration @param {number} interval @param {number} [cost] */
function render(quality, duration, interval, cost = 2) {
  let profile;
  for (let elapsed = 0; elapsed < duration; elapsed += interval) profile = quality.sample(interval, cost);
  return profile;
}

test('persistent load moves through the lighter profiles and honors the cooldown', () => {
  const quality = createQuality();
  assert.equal(render(quality, 4000, 70), 'standard');
  assert.equal(render(quality, 2250, 70), 'light');
  assert.equal(render(quality, 5600, 70), 'light');
  assert.equal(render(quality, 700, 70), 'svg');
  assert.equal(quality.setSoft(true), 'svg');
});

test('a high profile that cannot sustain 50 FPS returns to standard only once', () => {
  const quality = createQuality();
  assert.equal(render(quality, 8100, 17), 'high');
  assert.equal(render(quality, 6050, 21), 'standard');
  assert.equal(render(quality, 18000, 17), 'standard');
});

test('slow JS prevents promotion and interrupted windows do not count as consecutive', () => {
  const quality = createQuality();
  assert.equal(render(quality, 8100, 17, 7), 'standard');
  assert.equal(render(quality, 2500, 30), 'standard');
  quality.interrupt();
  assert.equal(render(quality, 2200, 30), 'standard');
  assert.equal(render(quality, 2000, 30), 'light');
  const manual = createQuality();
  assert.equal(manual.setSoft(true), 'light');
  assert.equal(render(manual, 15000, 17), 'light');
  assert.equal(manual.setSoft(false), 'standard');
  assert.equal(render(manual, 15000, 17), 'standard');
});

test('long frames in the tail can lower the profile despite a healthy median', () => {
  const quality = createQuality();
  render(quality, 2000, 20);
  let profile;
  for (let i = 0; i < 260 && profile !== 'light'; i++) {
    profile = quality.sample(i % 12 === 0 ? 48 : 17, 2);
  }
  assert.equal(profile, 'light');
});
