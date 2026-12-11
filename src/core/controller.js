import { gsap } from 'gsap';
import { createMusic } from '../audio/music.js';
import { musicPath, sculptureCopy } from '../config/experience.js';
import { createLight } from '../graphics/fallback.js';
import { finalSculpture } from '../graphics/shape.js';
import { createStage } from '../graphics/stage.js';
import { movementModules } from '../movements/index.js';
import { createGallery } from '../ui/gallery.js';
import { createView } from '../ui/view.js';
import { arrivalModel, arrivalSeconds, fadeSeconds, finaleModel, finaleSeconds, growthSeconds, movementModel } from './choreography.js';
import { enterVisit, freshSnapshot, isInteraction, reduce } from './state.js';
import { createStorage } from './storage.js';

/** @typedef {import('./state.js').Action} Action */
/** @typedef {import('./state.js').Replay} Replay */
/** @typedef {import('./state.js').Transition} Transition */

export function mountExperience() {
  const view = createView();
  const { art, controls } = view;
  const light = createLight(art.veil);
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const listeners = { signal };
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const initial = freshSnapshot();
  /** @type {import('../interaction/pointer.js').PointerOwner} */
  const owner = { id: null };
  let storageUnavailable = false;
  let invalidProgress = false;
  let graphicsUnavailable = false;
  let resumeAudio = false;
  let disposed = false;
  let motionAtStart = false;
  /** @type {number | undefined} */
  let saveTimer;
  /** @type {gsap.core.Timeline | null} */
  let timeline = null;
  /** @type {{index: number, movement: ReturnType<(typeof movementModules)[number]['enter']>} | null} */
  let active = null;

  const storage = createStorage(() => window.localStorage, () => {
    storageUnavailable = true;
    view.renderStorage(invalidProgress, true);
  });
  const saved = storage.read();
  let state = enterVisit(saved.snapshot);
  invalidProgress = saved.invalid;

  /** @type {import('../audio/music.js').Status} */
  let audioStatus = 'idle';
  const musicUrl = musicPath === null ? null : new URL(import.meta.env.BASE_URL + musicPath, document.baseURI).href;
  const music = createMusic(musicUrl, (status) => {
    audioStatus = status;
    view.renderAudio(status, state.paused);
  });

  const stage = createStage(art, movementModel(0, initial, 0), {
    signal, visible: false, cancelGesture: cancelGestures,
    audioLevel: musicUrl === null ? undefined : music.sample,
    autoQuality: true, canChangeQuality: () => owner.id === null,
    onFallback() { graphicsUnavailable = true; renderGraphics(); },
    onResize() { active?.movement.handle({ type: 'layout' }); },
    onFrame(delta) { active?.movement.handle({ type: 'frame', delta }); },
  });
  const gallery = createGallery(view, stage, { snapshot, enabled: inGallery, owner, signal });
  if (new URLSearchParams(window.location.search).get('medir') === '1') {
    import('../graphics/diagnostics.js').then(({ mountDiagnostics }) => {
      if (!signal.aborted) mountDiagnostics(view.root, stage, signal);
    }).catch((error) => console.warn('Medición gráfica no disponible', error));
  }

  function snapshot() { return state.snapshot ?? initial; }
  function reduced() { return systemMotion.matches || state.snapshot?.settings.motion === 'reduced'; }
  function inGallery() { return state.screen === 'gallery' && !state.paused && !state.replay; }

  function cancelGestures() {
    active?.movement.cancelPointers();
    gallery.cancel();
  }

  function flushSettings() {
    if (saveTimer === undefined) return;
    window.clearTimeout(saveTimer);
    saveTimer = undefined;
    if (state.snapshot) storage.save(state.snapshot);
  }

  function renderGraphics() {
    const inArt = state.screen !== 'cover' && state.screen !== 'opening';
    view.renderGraphics(graphicsUnavailable && inArt ? sculptureCopy.svgMode : '');
  }

  function render() {
    view.render(state, reduced());
    view.renderStorage(invalidProgress, storageUnavailable);
    view.renderAudio(audioStatus, state.paused);
    if (state.snapshot) music.setPreferences(state.snapshot.settings);
    renderGraphics();
    stage.setReduced(reduced() || state.screen === 'letter');
    stage.setSoft(state.snapshot?.settings.effects === 'soft');
  }

  function playMusic() {
    if (!state.snapshot) return;
    music.setPreferences(state.snapshot.settings);
    music.play();
  }

  /** @param {import('../graphics/shape.js').Sculpture} model @param {number} [veil] */
  function paint(model, veil = 0) {
    stage.apply(model);
    stage.setVisible(veil < 1);
    view.veilOpacity(veil);
  }

  function bindMovement() {
    const check = state.snapshot?.checkpoint;
    const index = state.screen === 'act' && check?.route === 'act' && check.substate === 'interaction'
      ? check.index : -1;
    if (index === (active?.index ?? -1)) return;
    const previous = active;
    active = null;
    previous?.movement.exit();
    if (index < 0) return;
    active = {
      index,
      movement: movementModules[index].enter({
        view, stage, snapshot, dispatch, reduced, owner, show: paint, enabled: () => isInteraction(state, index),
      }, snapshot()),
    };
  }

  function paintStable() {
    const stable = snapshot();
    if (state.screen === 'cover' || state.screen === 'opening') {
      paint(movementModel(0, stable, 0), 1);
    } else if (state.screen === 'act' && stable.checkpoint.route === 'act') {
      if (active) active.movement.applyProgress(0);
      else paint(movementModel(stable.checkpoint.index, stable, 1));
    } else if (state.screen === 'finale' && !stable.finaleSeen) {
      paint(finaleModel(stable, 0));
    } else if (inGallery()) {
      gallery.paint();
      stage.setVisible(true);
      view.veilOpacity(0);
    } else {
      paint(finalSculpture(stable));
    }
  }

  function stopTimeline() {
    timeline?.kill();
    timeline = null;
    gsap.set(art.frame, { clearProps: 'opacity' });
  }

  /**
   * @param {number} seconds @param {(progress: number) => void} frame
   * @param {() => void} done @param {string} [ease]
   */
  function animate(seconds, frame, done, ease = 'power2.inOut') {
    const abbreviated = reduced();
    const position = { progress: 0 };
    frame(abbreviated ? 1 : 0);
    const next = gsap.timeline({ paused: true });
    timeline = next;
    if (abbreviated) next.fromTo(art.frame, { opacity: 0.65 }, { opacity: 1, duration: fadeSeconds, ease: 'power2.out' });
    else next.to(position, { progress: 1, duration: seconds, ease, onUpdate: () => frame(position.progress) });
    next.eventCallback('onComplete', () => {
      if (timeline !== next) return;
      timeline = null;
      gsap.set(art.frame, { clearProps: 'opacity' });
      done();
    });
    next.play();
  }

  /** @param {import('./state.js').Snapshot} stable @param {() => void} done */
  function playFinale(stable, done) {
    animate(finaleSeconds, (progress) => {
      paint(finaleModel(stable, progress * finaleSeconds));
      view.showNames(progress >= 0.8);
    }, done, 'none');
  }

  /** @param {Transition} pending */
  function runTransition(pending) {
    const complete = () => dispatch({ type: 'COMPLETE_TRANSITION', token: pending.token });
    const stable = snapshot();
    motionAtStart = reduced();
    switch (pending.kind) {
      case 'opening':
        light.open(motionAtStart, complete);
        break;
      case 'arrival':
        if (stable.checkpoint.route === 'act') {
          const { index } = stable.checkpoint;
          animate(arrivalSeconds, (progress) => paint(arrivalModel(index, stable, progress)), complete);
        }
        break;
      case 'movement':
        if (active) {
          const { index, movement } = active;
          const accepted = movement.getStableParameters();
          animate(movementModules[index].seconds, (progress) => movement.applyProgress(progress, accepted), complete);
        }
        break;
      case 'finale':
        playFinale(stable, complete);
        break;
    }
  }

  /** @param {Replay} replay */
  function runReplay(replay) {
    const { movement, token } = replay;
    const done = () => dispatch({ type: 'END_REPLAY', token });
    const stable = snapshot();
    motionAtStart = reduced();
    if (movement === 'finale') {
      playFinale(stable, done);
      return;
    }
    const seconds = movementModules[movement].seconds;
    if (movement === 4) {
      const duration = growthSeconds + seconds;
      animate(duration, (progress) => {
        const elapsed = progress * duration;
        paint(movementModel(movement, stable, Math.max(0, (elapsed - growthSeconds) / seconds),
          { growth: Math.min(1, elapsed / growthSeconds) }));
      }, done, 'none');
    } else {
      animate(seconds, (progress) => {
        paint(movementModel(movement, stable, progress), movement === 0 ? 1 - progress : 0);
      }, done);
    }
  }

  function respectMotion() {
    active?.movement.handle({ type: 'motion' });
    if (!reduced() || motionAtStart || state.paused) return false;
    if (state.pending || state.replay) {
      stopTimeline();
      if (state.pending) runTransition(state.pending);
      else if (state.replay) runReplay(state.replay);
      return true;
    }
    return false;
  }

  /** @param {Action} action */
  function dispatch(action) {
    if (disposed) return;
    if (action.type === 'PAUSE' && state.screen !== 'cover' && !state.paused) {
      active?.movement.handle({ type: 'pause' });
      cancelGestures();
      flushSettings();
    }
    const previous = state;
    const next = reduce(previous, action);
    if (next === previous) return;
    state = next;
    if (previous.screen === 'gallery' && !previous.replay && (next.screen !== 'gallery' || next.replay)) gallery.leave();

    if (action.type === 'OPEN' || action.type === 'RESET') invalidProgress = false;
    if (action.type === 'RESET') storage.clear();
    if (action.type === 'SET_SETTING' || action.type === 'SET_AUDIO') {
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(flushSettings, 250);
    } else if (next.snapshot && next.snapshot !== previous.snapshot) {
      window.clearTimeout(saveTimer);
      saveTimer = undefined;
      storage.save(next.snapshot);
    }

    if (action.type === 'OPEN' || action.type === 'RESUME') {
      playMusic();
      if (!document.hidden) stage.resume();
      if (action.type === 'RESUME') light.show();
    }
    if (action.type === 'PAUSE') {
      light.pause();
      timeline?.pause();
      stage.pause();
      resumeAudio = music.pause();
    }
    if (action.type === 'UNPAUSE') {
      if (resumeAudio) playMusic();
      resumeAudio = false;
      stage.resume();
    }

    const workChanged = next.pending !== previous.pending || next.replay !== previous.replay;
    if (workChanged) stopTimeline();
    render();
    bindMovement();
    if (!next.paused) {
      if (workChanged && next.pending) runTransition(next.pending);
      else if (workChanged && next.replay) runReplay(next.replay);
      else if (!next.pending && !next.replay) paintStable();
    }
    active?.movement.handle({ type: 'sync' });
    if (action.type === 'UNPAUSE' && !respectMotion()) {
      if (next.screen === 'opening') light.resume();
      timeline?.resume();
    }
    if (action.type === 'SET_SETTING') respectMotion();

    if (action.type === 'PAUSE' && !document.hidden) controls.resume.focus();
    if (action.type === 'RESET' || action.type === 'RESUME' || action.type === 'UNPAUSE'
      || action.type === 'NEXT' || action.type === 'OPEN_LETTER' || action.type === 'OPEN_GALLERY'
      || action.type === 'REPLAY' || action.type === 'END_REPLAY') {
      view.focus({ fromTop: action.type !== 'UNPAUSE' && next.screen !== previous.screen });
    }
    if (action.type === 'COMPLETE_TRANSITION' || action.type === 'SKIP_FINALE') view.focus();
  }

  controls.start.addEventListener('click', () => dispatch({ type: state.snapshot ? 'RESUME' : 'OPEN' }), listeners);
  controls.restart.addEventListener('click', () => view.resetDialog.showModal(), listeners);
  controls.cancel.addEventListener('click', () => view.resetDialog.close(), listeners);
  controls.confirm.addEventListener('click', () => {
    view.resetDialog.close();
    dispatch({ type: 'RESET' });
  }, listeners);
  controls.pause.addEventListener('click', () => dispatch({ type: 'PAUSE' }), listeners);
  controls.resume.addEventListener('click', () => dispatch({ type: 'UNPAUSE' }), listeners);
  controls.audio.addEventListener('click', () => {
    if (!state.paused && !music.pause()) playMusic();
  }, listeners);
  controls.next.addEventListener('click', () => dispatch({ type: 'NEXT' }), listeners);
  controls.playFinale.addEventListener('click', () => {
    dispatch({ type: 'PLAY_FINALE' });
    if (state.pending?.kind === 'finale') view.focus();
  }, listeners);
  controls.skip.addEventListener('click', () => {
    const replay = state.replay;
    dispatch(replay ? { type: 'END_REPLAY', token: replay.token } : { type: 'SKIP_FINALE' });
  }, listeners);
  controls.read.addEventListener('click', () => dispatch({ type: 'OPEN_LETTER' }), listeners);
  controls.reread.addEventListener('click', () => dispatch({ type: 'OPEN_LETTER' }), listeners);
  controls.gallery.addEventListener('click', () => dispatch({ type: 'OPEN_GALLERY' }), listeners);
  controls.replayFinale.addEventListener('click', () => dispatch({ type: 'REPLAY', movement: 'finale' }), listeners);
  for (const [index, replay] of view.replayButtons.entries()) {
    replay.addEventListener('click', () => dispatch({ type: 'REPLAY', movement: index }), listeners);
  }
  controls.endReplay.addEventListener('click', () => {
    if (state.replay) dispatch({ type: 'END_REPLAY', token: state.replay.token });
  }, listeners);
  view.motion.addEventListener('change', () => {
    dispatch({ type: 'SET_SETTING', motion: view.motion.checked ? 'reduced' : 'system' });
  }, listeners);
  view.effects.addEventListener('change', () => {
    dispatch({ type: 'SET_EFFECTS', effects: view.effects.checked ? 'soft' : 'auto' });
  }, listeners);
  function changeAudio() {
    dispatch({ type: 'SET_AUDIO', volume: view.volume.valueAsNumber / 100, muted: view.mute.checked });
  }
  view.volume.addEventListener('input', changeAudio, listeners);
  view.mute.addEventListener('change', changeAudio, listeners);
  systemMotion.addEventListener('change', () => {
    render();
    respectMotion();
  }, listeners);
  window.addEventListener('blur', cancelGestures, listeners);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) dispatch({ type: 'PAUSE' });
    else if (state.paused) controls.resume.focus();
  }, listeners);
  window.addEventListener('pagehide', (event) => {
    dispatch({ type: 'PAUSE' });
    flushSettings();
    if (!event.persisted) dispose();
  }, listeners);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && state.paused) controls.resume.focus();
  }, listeners);

  function dispose() {
    if (disposed) return;
    active?.movement.handle({ type: 'pause' });
    disposed = true;
    flushSettings();
    lifetime.abort();
    active?.movement.exit();
    stopTimeline();
    gallery.leave();
    stage.dispose();
    music.dispose();
    light.dispose();
  }

  render();
  paintStable();
  return dispose;
}
