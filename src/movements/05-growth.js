import { growthSeconds } from '../core/choreography.js';
import { defineMovement, place } from './movement.js';

export const growth = defineMovement(4, 1, ({ view, stage, enabled, reduced, dispatch, signal, capture, refresh }, saved) => {
  const { core } = view.art;
  let value = saved.growth;
  /** @type {'held' | 'automatic' | null} */
  let activity = null;

  function layout() {
    core.hidden = !enabled() || reduced();
    core.toggleAttribute('data-sostenido', activity !== null);
    core.style.setProperty('--crecimiento', String(value * 100) + '%');
    place(core, stage.project({ x: 0, y: 0, z: 0 }));
  }
  function saveGrowth() { dispatch({ type: 'GROW', value }); }
  function stopHold() {
    if (activity !== 'held') return;
    activity = null;
    saveGrowth();
    layout();
  }
  function settle() {
    activity = null;
    value = 1;
    saveGrowth();
    dispatch({ type: 'ACCEPT_GROWTH' });
    cancel();
  }

  const cancel = capture(core, {
    start() {
      if (!enabled() || activity || reduced()) return;
      if (value >= 1) settle();
      else { activity = 'held'; layout(); }
    },
    move() {},
    end: stopHold,
    cancel: stopHold,
  });
  view.controls.equivalent.addEventListener('click', () => {
    if (!enabled()) return;
    cancel();
    if (reduced() || value >= 1) settle();
    else { activity = 'automatic'; layout(); }
  }, { signal });

  return {
    edits: () => ({ growth: value }),
    handle(event) {
      switch (event.type) {
        case 'frame':
          if (!activity || !enabled()) return;
          value = Math.min(1, value + event.delta / (growthSeconds * 1000));
          if (value === 1) settle();
          else { refresh(); layout(); }
          break;
        case 'pause':
          cancel();
          saveGrowth();
          break;
        case 'motion':
          if (reduced()) {
            cancel();
            if (activity === 'automatic') settle();
          }
          layout();
          break;
        case 'sync':
        case 'layout':
          layout();
          break;
      }
    },
    exit() {
      activity = null;
      core.hidden = true;
      core.removeAttribute('data-sostenido');
      core.style.removeProperty('--crecimiento');
    },
  };
});
