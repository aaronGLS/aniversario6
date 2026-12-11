import { defineMovement, place } from './movement.js';

export const beginning = defineMovement(0, 2, ({ view, stage, enabled, dispatch, signal }) => {
  const { core } = view.art;
  const ignite = () => dispatch({ type: 'IGNITE' });
  core.addEventListener('click', ignite, { signal });
  view.controls.equivalent.addEventListener('click', ignite, { signal });
  return {
    handle(event) {
      if (event.type !== 'sync' && event.type !== 'layout') return;
      core.hidden = !enabled();
      place(core, stage.project({ x: 0, y: 0, z: 0 }));
    },
    exit() { core.hidden = true; },
  };
});
