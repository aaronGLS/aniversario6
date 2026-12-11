import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canResume, decodeSnapshot, enterVisit, freshSnapshot, reduce, storageKey } from '../../src/core/state.js';
import { createStorage } from '../../src/core/storage.js';

test('open commits a resumable checkpoint before the transition and ignores repeated commands', () => {
  const opening = reduce(enterVisit(), { type: 'OPEN' });
  assert.equal(opening.screen, 'opening');
  assert.ok(opening.snapshot);
  assert.ok(opening.pending);
  assert.equal(opening.snapshot.completedCount, 0);
  assert.equal(reduce(opening, { type: 'OPEN' }), opening);
  assert.equal(reduce(opening, { type: 'RESUME' }), opening);
  const active = reduce(opening, { type: 'COMPLETE_TRANSITION', token: opening.pending.token });
  assert.equal(active.screen, 'act');
  assert.equal(reduce(active, { type: 'COMPLETE_TRANSITION', token: opening.pending.token }), active);
  const reloaded = enterVisit(decodeSnapshot(JSON.stringify(opening.snapshot)));
  assert.equal(reduce(reloaded, { type: 'RESUME' }).screen, 'act');
});

test('valid supported and later checkpoints decode without folding stages into the first one', () => {
  const initial = freshSnapshot();
  assert.deepEqual(decodeSnapshot(JSON.stringify(initial)), initial);
  const saved = {
    ...initial,
    completedCount: 4,
    checkpoint: { route: 'act', index: 3, substate: 'reflection' },
    ringOffsetsDeg: [-12.5, 18, 0],
    drawing: { kind: 'custom', points: [{ x: 0.2, y: 0.3 }, { x: 0.6, y: 0.7 }] },
  };
  const decoded = decodeSnapshot(JSON.stringify(saved));
  assert.deepEqual(decoded, saved);
  assert.equal(canResume(decoded), true);
  const visit = enterVisit(decoded);
  assert.equal(reduce(visit, { type: 'OPEN' }), visit);
  const resumed = reduce(visit, { type: 'RESUME' });
  assert.equal(resumed.screen, 'act');
  assert.equal(resumed.snapshot, decoded);
});

test('rejects malformed or incoherent snapshots and oversized UTF-8 input', () => {
  const valid = freshSnapshot();
  for (const raw of [
    '{',
    JSON.stringify({ ...valid, schemaVersion: 2 }),
    JSON.stringify({ ...valid, experienceId: 'other' }),
    JSON.stringify({ ...valid, growth: null }).replace('"growth":null', '"growth":1e999'),
    JSON.stringify({ ...valid, checkpoint: { route: 'act', index: 6, substate: 'interaction' } }),
    JSON.stringify({ ...valid, checkpoint: { route: 'letter' } }),
    JSON.stringify({ ...valid, completedCount: 1 }),
    JSON.stringify({ ...valid, finaleSeen: true }),
    JSON.stringify({ ...valid, ringOffsetsDeg: [1, 2] }),
    JSON.stringify({ ...valid, drawing: { kind: 'star', points: Array(129).fill({ x: 0, y: 0 }) } }),
    JSON.stringify({ ...valid, extra: 'é'.repeat(8200) }),
  ]) assert.equal(decodeSnapshot(raw), null, raw.slice(0, 120));
});

test('normalizes recoverable numeric bounds and retains only recognized drawing data', () => {
  const initial = freshSnapshot();
  const decoded = decodeSnapshot(JSON.stringify({
    ...initial,
    ringOffsetsDeg: [-40, 20, 60],
    growth: 5,
    settings: { ...initial.settings, volume: -1 },
    drawing: { kind: 'custom', points: [{ x: 0.125441, y: -0.2, extra: '<svg>' }] },
  }));
  assert.ok(decoded);
  assert.deepEqual(decoded.ringOffsetsDeg, [-35, 20, 35]);
  assert.equal(decoded.growth, 1);
  assert.equal(decoded.settings.volume, 0);
  assert.deepEqual(decoded.drawing?.points, [{ x: 0.1254, y: 0 }]);
});

test('storage failure retains the in-memory snapshot and announces only once', () => {
  let notices = 0;
  const storage = createStorage(() => ({
    getItem: () => null,
    setItem: () => { throw new Error('quota'); },
    removeItem: () => { throw new Error('denied'); },
  }), () => notices++);
  const snapshot = freshSnapshot();
  storage.save(snapshot);
  assert.deepEqual(storage.read(), { snapshot, invalid: false });
  storage.clear();
  assert.equal(storage.read().snapshot, null);
  assert.equal(notices, 1);
});

test('reset removes only the experience key', () => {
  const data = new Map([['other', 'keep']]);
  const storage = createStorage(() => ({
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  }), () => assert.fail());
  storage.save(freshSnapshot());
  assert.ok(data.has(storageKey));
  storage.clear();
  assert.deepEqual([...data], [['other', 'keep']]);
});

test('paused transition cannot complete until continuation', () => {
  const opening = reduce(enterVisit(), { type: 'OPEN' });
  assert.ok(opening.pending);
  const paused = reduce(opening, { type: 'PAUSE' });
  const complete = /** @type {const} */ ({ type: 'COMPLETE_TRANSITION', token: opening.pending.token });
  assert.equal(reduce(paused, complete), paused);
  assert.equal(reduce(reduce(paused, { type: 'UNPAUSE' }), complete).screen, 'act');
});

/** @param {import('../../src/core/state.js').Session} state */
function finish(state) {
  assert.ok(state.pending);
  return reduce(state, { type: 'COMPLETE_TRANSITION', token: state.pending.token });
}

test('six accepted interactions commit a prefix, reject stale callbacks and recover stable checkpoints', () => {
  const draw = { kind: /** @type {const} */ ('custom'), points: [{ x: 0.22, y: 0.5 }, { x: 0.75, y: 0.31 }] };
  const commands = /** @type {const} */ (['IGNITE', 'CONNECT', 'ACCEPT_RINGS', 'ACCEPT_DRAWING', 'ACCEPT_GROWTH', 'ASSEMBLE']);
  let state = finish(reduce(enterVisit(), { type: 'OPEN' }));
  for (const [index, type] of commands.entries()) {
    assert.ok(state.snapshot);
    assert.equal(reduce(state, { type: 'NEXT' }), state);
    if (index === 2) {
      assert.equal(reduce(state, { type: 'SET_RING_OFFSET', index: 3, degrees: 4 }), state);
      assert.equal(reduce(state, { type: 'SET_RING_OFFSET', index: 1, degrees: Infinity }), state);
      state = reduce(state, { type: 'SET_RING_OFFSET', index: 1, degrees: 49 });
    }
    if (index === 3) {
      assert.equal(reduce(state, { type }), state);
      state = reduce(state, { type: 'SET_DRAWING', drawing: draw });
    }
    if (index === 4) {
      assert.equal(reduce(state, { type }), state);
      state = reduce(state, { type: 'GROW', value: 0.45 });
      assert.equal(reduce(state, { type: 'GROW', value: 0.2 }), state);
      state = reduce(state, { type: 'GROW', value: 1 });
    }
    const locked = reduce(state, { type });
    assert.equal(locked.snapshot, state.snapshot);
    assert.equal(reduce(locked, { type }), locked);
    assert.equal(reduce(locked, { type: 'NEXT' }), locked);
    assert.ok(locked.pending);
    assert.equal(reduce(locked, { type: 'COMPLETE_TRANSITION', token: locked.pending.token - 1 }), locked);
    const resumed = reduce(enterVisit(decodeSnapshot(JSON.stringify(locked.snapshot))), { type: 'RESUME' });
    assert.deepEqual(resumed.snapshot?.checkpoint, { route: 'act', index, substate: 'interaction' });
    state = finish(locked);
    assert.equal(state.snapshot?.completedCount, index + 1);
    assert.deepEqual(state.snapshot?.checkpoint, { route: 'act', index, substate: 'reflection' });
    assert.equal(reduce(state, { type: 'COMPLETE_TRANSITION', token: locked.pending.token }), state);
    if (index < 5) state = finish(reduce(state, { type: 'NEXT' }));
  }
  assert.deepEqual(state.snapshot?.ringOffsetsDeg, [0, 35, 0]);
  assert.deepEqual(state.snapshot?.drawing, draw);

  const playing = reduce(state, { type: 'NEXT' });
  assert.equal(playing.snapshot?.checkpoint.route, 'finale');
  assert.equal(playing.snapshot?.finaleSeen, false);
  assert.ok(playing.pending);
  const recovered = reduce(enterVisit(decodeSnapshot(JSON.stringify(playing.snapshot))), { type: 'RESUME' });
  assert.equal(recovered.screen, 'finale');
  assert.equal(recovered.pending, null);
  const skipped = reduce(playing, { type: 'SKIP_FINALE' });
  assert.deepEqual(skipped.snapshot, finish(playing).snapshot);
  assert.equal(reduce(skipped, { type: 'COMPLETE_TRANSITION', token: playing.pending.token }), skipped);
  const letter = reduce(skipped, { type: 'OPEN_LETTER' });
  const gallery = reduce(letter, { type: 'OPEN_GALLERY' });
  for (const [route, session] of /** @type {const} */ ([['letter', letter], ['gallery', gallery]])) {
    const restored = reduce(enterVisit(decodeSnapshot(JSON.stringify(session.snapshot))), { type: 'RESUME' });
    assert.equal(restored.screen, route);
    assert.deepEqual(restored.snapshot, session.snapshot);
  }
  for (const movement of /** @type {const} */ (['finale', 2, 3])) {
    const replaying = reduce(gallery, { type: 'REPLAY', movement });
    assert.ok(replaying.replay);
    assert.equal(replaying.snapshot, gallery.snapshot);
    assert.equal(reduce(replaying, { type: 'OPEN_LETTER' }), replaying);
    assert.equal(reduce(replaying, { type: 'END_REPLAY', token: replaying.replay.token - 1 }), replaying);
    const returned = reduce(replaying, { type: 'END_REPLAY', token: replaying.replay.token });
    assert.equal(returned.replay, null);
    assert.equal(returned.snapshot, gallery.snapshot);
  }
});
