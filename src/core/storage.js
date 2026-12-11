import { decodeSnapshot, storageKey } from './state.js';

/** @param {() => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>} getStorage @param {() => void} onUnavailable @param {string} [key] */
export function createStorage(getStorage, onUnavailable, key = storageKey) {
  let unavailable = false;
  /** @type {import('./state.js').Snapshot | null} */
  let snapshot = null;

  /** @param {() => void} operation */
  function attempt(operation) {
    if (unavailable) return;
    try {
      operation();
    } catch {
      unavailable = true;
      onUnavailable();
    }
  }

  return {
    read() {
      let invalid = false;
      attempt(() => {
        const raw = getStorage().getItem(key);
        if (raw === null) return;
        snapshot = decodeSnapshot(raw);
        invalid = snapshot === null;
      });
      return { snapshot, invalid };
    },
    /** @param {import('./state.js').Snapshot} value */
    save(value) {
      snapshot = value;
      attempt(() => getStorage().setItem(key, JSON.stringify(value)));
    },
    clear() {
      snapshot = null;
      attempt(() => getStorage().removeItem(key));
    },
  };
}
