/** @typedef {{route: 'act', index: number, substate: 'interaction' | 'reflection'} | {route: 'finale' | 'letter' | 'gallery'}} Checkpoint */
/** @typedef {{volume: number, muted: boolean, motion: 'system' | 'reduced', effects: 'auto' | 'soft'}} Settings */
/** @typedef {{kind: 'custom' | 'star', points: {x: number, y: number}[]}} Drawing */
/** @typedef {{schemaVersion: 1, contentVersion: 1, experienceId: string, completedCount: number, checkpoint: Checkpoint, ringOffsetsDeg: [number, number, number], drawing: Drawing | null, growth: number, finaleSeen: boolean, settings: Settings, seed: string}} Snapshot */
/** @typedef {{kind: 'opening' | 'arrival' | 'movement' | 'finale', token: number}} Transition */
/** @typedef {{movement: number | 'finale', token: number}} Replay */
/** @typedef {{screen: 'cover' | 'opening' | Checkpoint['route'], paused: boolean,
 * snapshot: Snapshot | null, pending: Transition | null, replay: Replay | null, serial: number}} Session */
/** @typedef {{type: 'OPEN' | 'RESUME' | 'PAUSE' | 'UNPAUSE' | 'RESET' | 'NEXT' | 'IGNITE' | 'CONNECT'
 * | 'ACCEPT_RINGS' | 'ACCEPT_DRAWING' | 'ACCEPT_GROWTH' | 'ASSEMBLE' | 'PLAY_FINALE'
 * | 'SKIP_FINALE' | 'OPEN_LETTER' | 'OPEN_GALLERY'}
 * | {type: 'SET_SETTING', motion: Settings['motion']}
 * | {type: 'SET_AUDIO', volume: number, muted: boolean}
 * | {type: 'SET_EFFECTS', effects: Settings['effects']}
 * | {type: 'SET_RING_OFFSET', index: number, degrees: number}
 * | {type: 'SET_DRAWING', drawing: Drawing}
 * | {type: 'GROW', value: number}
 * | {type: 'COMPLETE_TRANSITION' | 'END_REPLAY', token: number}
 * | {type: 'REPLAY', movement: Replay['movement']}} Action */

export const storageKey = 'sinfonia-nosotros:6m:v1';
const experienceId = 'sinfonia-nosotros-6m';
const seed = 'aaron-auriana-seis-meses-v1';
const sizeLimit = 16 * 1024;

/** @returns {Snapshot} */
export function freshSnapshot() {
  return {
    schemaVersion: 1,
    contentVersion: 1,
    experienceId,
    completedCount: 0,
    checkpoint: { route: 'act', index: 0, substate: 'interaction' },
    ringOffsetsDeg: [0, 0, 0],
    drawing: null,
    growth: 0,
    finaleSeen: false,
    settings: { volume: 0.35, muted: false, motion: 'system', effects: 'auto' },
    seed,
  };
}

/** @param {unknown} value @returns {value is Record<string, unknown>} */
function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** @param {unknown} value @returns {value is number} */
function finite(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/** @param {number} value @param {number} low @param {number} high */
function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

/** @param {unknown} value @param {number} count @returns {Checkpoint | null} */
function readCheckpoint(value, count) {
  if (!record(value)) return null;
  const { route, index, substate } = value;
  if (route === 'act') {
    if (!finite(index) || !Number.isInteger(index) || index < 0 || index > 5) return null;
    if (substate === 'interaction' && index === count) return { route, index, substate };
    if (substate === 'reflection' && index + 1 === count) return { route, index, substate };
    return null;
  }
  if (count === 6 && (route === 'finale' || route === 'letter' || route === 'gallery')) return { route };
  return null;
}

/** @param {unknown} value @returns {Drawing | null | undefined} */
export function normalizeDrawing(value) {
  if (value === null) return null;
  if (!record(value) || (value.kind !== 'custom' && value.kind !== 'star')) return undefined;
  const { points } = value;
  if (!Array.isArray(points) || points.length < 1 || points.length > 128) return undefined;
  const normalized = [];
  for (const point of points) {
    if (!record(point) || !finite(point.x) || !finite(point.y)) return undefined;
    normalized.push({
      x: Math.round(clamp(point.x, 0, 1) * 10000) / 10000,
      y: Math.round(clamp(point.y, 0, 1) * 10000) / 10000,
    });
  }
  return { kind: value.kind, points: normalized };
}

/** @param {number} value */
export function clampRingOffset(value) {
  return clamp(value, -35, 35);
}

/** @param {string} raw @returns {Snapshot | null} */
export function decodeSnapshot(raw) {
  if (raw.length > sizeLimit || new TextEncoder().encode(raw).byteLength > sizeLimit) return null;
  /** @type {unknown} */
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!record(data) || data.schemaVersion !== 1 || data.contentVersion !== 1
    || data.experienceId !== experienceId || data.seed !== seed) return null;
  const { completedCount, growth, finaleSeen, settings, ringOffsetsDeg } = data;
  if (!finite(completedCount) || !Number.isInteger(completedCount) || completedCount < 0 || completedCount > 6
    || !finite(growth) || typeof finaleSeen !== 'boolean' || (finaleSeen && completedCount !== 6)) return null;
  const checkpoint = readCheckpoint(data.checkpoint, completedCount);
  const drawing = normalizeDrawing(data.drawing);
  if (!checkpoint || drawing === undefined || !Array.isArray(ringOffsetsDeg) || ringOffsetsDeg.length !== 3
    || !ringOffsetsDeg.every(finite)) return null;
  if ((completedCount >= 4 && !drawing) || (completedCount >= 5 && growth < 1)
    || ((checkpoint.route === 'letter' || checkpoint.route === 'gallery') && !finaleSeen)) return null;
  if (!record(settings) || !finite(settings.volume) || typeof settings.muted !== 'boolean'
    || (settings.motion !== 'system' && settings.motion !== 'reduced')
    || (settings.effects !== 'auto' && settings.effects !== 'soft')) return null;
  return {
    schemaVersion: 1,
    contentVersion: 1,
    experienceId,
    completedCount,
    checkpoint,
    ringOffsetsDeg: [
      clampRingOffset(ringOffsetsDeg[0]),
      clampRingOffset(ringOffsetsDeg[1]),
      clampRingOffset(ringOffsetsDeg[2]),
    ],
    drawing,
    growth: clamp(growth, 0, 1),
    finaleSeen,
    settings: { volume: clamp(settings.volume, 0, 1), muted: settings.muted, motion: settings.motion, effects: settings.effects },
    seed,
  };
}

/** @param {Snapshot | null} snapshot */
export function canResume(snapshot) {
  return snapshot !== null;
}

/** @param {Snapshot | null} [snapshot] @returns {Session} */
export function enterVisit(snapshot = null) {
  return { screen: 'cover', paused: false, snapshot, pending: null, replay: null, serial: 0 };
}

/** @param {Session} state @param {Transition['kind']} kind @returns {Session} */
function transition(state, kind) {
  const token = state.serial + 1;
  return { ...state, serial: token, pending: { kind, token } };
}

/** @param {Session} state @param {number} index */
export function isInteraction(state, index) {
  const checkpoint = state.snapshot?.checkpoint;
  return state.screen === 'act' && !state.paused && !state.pending && checkpoint?.route === 'act'
    && checkpoint.index === index && checkpoint.substate === 'interaction';
}

/** @param {Snapshot} snapshot @param {Checkpoint} checkpoint @returns {Snapshot} */
function at(snapshot, checkpoint) {
  return { ...snapshot, checkpoint };
}

/** @param {Session} state @param {Transition} pending @param {Snapshot} snapshot @returns {Session} */
function complete(state, pending, snapshot) {
  const next = { ...state, pending: null };
  switch (pending.kind) {
    case 'opening':
      return { ...next, screen: 'act' };
    case 'arrival':
      return next;
    case 'movement': {
      const { checkpoint } = snapshot;
      if (state.screen !== 'act' || checkpoint.route !== 'act' || checkpoint.substate !== 'interaction') return state;
      return { ...next, snapshot: {
        ...snapshot, completedCount: checkpoint.index + 1,
        checkpoint: { ...checkpoint, substate: 'reflection' },
      } };
    }
    case 'finale':
      return { ...next, snapshot: { ...snapshot, finaleSeen: true } };
  }
}

/** @param {Session} state @param {Action} action @returns {Session} */
export function reduce(state, action) {
  const { snapshot, screen, pending, replay } = state;
  switch (action.type) {
    case 'OPEN':
      return screen === 'cover' && !snapshot
        ? transition({ ...state, screen: 'opening', snapshot: freshSnapshot() }, 'opening')
        : state;
    case 'RESUME':
      return screen === 'cover' && snapshot ? { ...state, screen: snapshot.checkpoint.route } : state;
    case 'PAUSE':
      return screen !== 'cover' && !state.paused ? { ...state, paused: true } : state;
    case 'UNPAUSE':
      return state.paused ? { ...state, paused: false } : state;
    case 'SET_SETTING':
      return screen !== 'cover' && snapshot && snapshot.settings.motion !== action.motion && !state.paused
        && (action.motion === 'system' || action.motion === 'reduced')
        ? { ...state, snapshot: { ...snapshot, settings: { ...snapshot.settings, motion: action.motion } } }
        : state;
    case 'SET_EFFECTS':
      return screen !== 'cover' && snapshot && snapshot.settings.effects !== action.effects && !state.paused
        && (action.effects === 'auto' || action.effects === 'soft')
        ? { ...state, snapshot: { ...snapshot, settings: { ...snapshot.settings, effects: action.effects } } }
        : state;
    case 'SET_AUDIO': {
      if (screen === 'cover' || !snapshot || state.paused || !finite(action.volume) || typeof action.muted !== 'boolean') return state;
      const volume = clamp(action.volume, 0, 1);
      const { muted } = action;
      if (volume === snapshot.settings.volume && muted === snapshot.settings.muted) return state;
      return { ...state, snapshot: { ...snapshot, settings: { ...snapshot.settings, volume, muted } } };
    }
    case 'RESET':
      return screen === 'cover' && snapshot ? { ...enterVisit(), serial: state.serial } : state;
  }

  if (!snapshot || state.paused) return state;
  if (action.type === 'END_REPLAY') return replay?.token === action.token ? { ...state, replay: null } : state;
  if (replay) return state;

  switch (action.type) {
    case 'COMPLETE_TRANSITION':
      return pending && pending.token === action.token ? complete(state, pending, snapshot) : state;
    case 'IGNITE':
      return isInteraction(state, 0) ? transition(state, 'movement') : state;
    case 'CONNECT':
      return isInteraction(state, 1) ? transition(state, 'movement') : state;
    case 'ACCEPT_RINGS':
      return isInteraction(state, 2) ? transition(state, 'movement') : state;
    case 'ACCEPT_DRAWING':
      return isInteraction(state, 3) && snapshot.drawing ? transition(state, 'movement') : state;
    case 'ACCEPT_GROWTH':
      return isInteraction(state, 4) && snapshot.growth === 1 ? transition(state, 'movement') : state;
    case 'ASSEMBLE':
      return isInteraction(state, 5) ? transition(state, 'movement') : state;
    case 'SET_RING_OFFSET': {
      const { degrees, index } = action;
      if (!isInteraction(state, 2) || !Number.isInteger(index) || index < 0 || index > 2 || !finite(degrees)) return state;
      const offset = Math.round(clampRingOffset(degrees) * 10) / 10;
      if (offset === snapshot.ringOffsetsDeg[index]) return state;
      /** @type {Snapshot['ringOffsetsDeg']} */
      const ringOffsetsDeg = [...snapshot.ringOffsetsDeg];
      ringOffsetsDeg[index] = offset;
      return { ...state, snapshot: { ...snapshot, ringOffsetsDeg } };
    }
    case 'SET_DRAWING': {
      if (!isInteraction(state, 3)) return state;
      const drawing = normalizeDrawing(action.drawing);
      return drawing ? { ...state, snapshot: { ...snapshot, drawing } } : state;
    }
    case 'GROW': {
      if (!isInteraction(state, 4) || !finite(action.value)) return state;
      const growth = clamp(action.value, snapshot.growth, 1);
      return growth > snapshot.growth ? { ...state, snapshot: { ...snapshot, growth } } : state;
    }
    case 'NEXT': {
      const { checkpoint } = snapshot;
      if (pending || screen !== 'act' || checkpoint.route !== 'act' || checkpoint.substate !== 'reflection') return state;
      if (checkpoint.index === 5) {
        return transition({ ...state, screen: 'finale', snapshot: at(snapshot, { route: 'finale' }) }, 'finale');
      }
      return transition({ ...state, snapshot: at(snapshot,
        { route: 'act', index: checkpoint.index + 1, substate: 'interaction' }) }, 'arrival');
    }
    case 'PLAY_FINALE':
      return screen === 'finale' && !pending && !snapshot.finaleSeen ? transition(state, 'finale') : state;
    case 'SKIP_FINALE':
      return screen === 'finale' && !snapshot.finaleSeen
        ? { ...state, pending: null, snapshot: { ...snapshot, finaleSeen: true } }
        : state;
    case 'OPEN_LETTER':
      return ((screen === 'finale' && snapshot.finaleSeen) || screen === 'gallery')
        ? { ...state, screen: 'letter', snapshot: at(snapshot, { route: 'letter' }) }
        : state;
    case 'OPEN_GALLERY':
      return screen === 'letter'
        ? { ...state, screen: 'gallery', snapshot: at(snapshot, { route: 'gallery' }) }
        : state;
    case 'REPLAY': {
      const { movement } = action;
      if (screen !== 'gallery' || (movement !== 'finale'
        && (!Number.isInteger(movement) || movement < 0 || movement >= snapshot.completedCount))) return state;
      const token = state.serial + 1;
      return { ...state, serial: token, replay: { movement, token } };
    }
  }
}
