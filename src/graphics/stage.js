import { gsap } from 'gsap';
import { fitSculpture, frontPose, reframed } from './shape.js';
import { createSvgSculpture } from './svg-sculpture.js';
import { createQuality } from './quality.js';

/** @typedef {import('./shape.js').Sculpture} Sculpture */
/** @typedef {import('../config/visual.js').Profile | 'svg'} Profile */
/** @typedef {ReturnType<typeof import('./engine.js').createEngine>} Engine */
/** @typedef {import('./engine.js').Frame} Frame */
/** @typedef {(frame: Frame & {time: number, interval: number, cost: number, profile: Profile}) => void} FrameObserver */

/**
 * @param {{frame: HTMLElement, holder: HTMLElement, canvas: HTMLCanvasElement}} elements
 * @param {Sculpture} initial
 * @param {{onFallback: () => void, cancelGesture: () => void, signal: AbortSignal, visible?: boolean,
 * onFrame?: (delta: number) => void, onResize?: () => void, autoQuality?: boolean,
 * canChangeQuality?: () => boolean, audioLevel?: (delta: number) => number}} options
 */
export function createStage({ frame, holder, canvas }, initial, options) {
  const { onFallback, cancelGesture, signal, onFrame, onResize } = options;
  const fallback = createSvgSculpture(initial, `${frame.id || 'escultura'}-plana`);
  holder.append(fallback.element);
  /** @type {Engine | null} */
  let engine = null;
  /** @type {typeof import('./engine.js').createEngine | undefined} */
  let makeEngine;
  /** @type {Profile} */
  let profile = 'standard';
  let model = initial;
  let width = 1;
  let height = 1;
  let fit = fitSculpture(width, height, model.pose);
  let reduced = false;
  let visible = options.visible ?? true;
  let paused = document.hidden;
  let subscribed = false;
  let failed = false;
  let restoreUsed = false;
  /** @type {number | undefined} */
  let restoreTimer;
  const quality = options.autoQuality ? createQuality() : null;
  let softEffects = false;
  /** @type {Profile | null} */
  let queuedProfile = null;
  /** @type {FrameObserver | null} */
  let observe = null;
  let previousDraw = 0;
  let updateCost = 0;
  const cutoff = window.setTimeout(fail, 8000);

  gsap.ticker.fps(60);
  gsap.ticker.lagSmoothing(500, 33);

  /** @param {number} _time @param {number} delta */
  function draw(_time, delta) {
    if (!visible || paused) return;
    const started = performance.now();
    onFrame?.(Math.min(delta, 50));
    if (!visible || paused) return;
    const light = reduced ? 0 : options.audioLevel?.(Math.min(delta, 50)) ?? 0;
    if (profile === 'svg' || !engine) {
      fallback.setAudioLight(light);
      return;
    }
    const graphics = engine;
    graphics.tick(delta, light);
    if (graphics !== engine || reduced) return;
    const interval = previousDraw ? started - previousDraw : 0;
    previousDraw = started;
    const cost = performance.now() - started + updateCost;
    updateCost = 0;
    if (interval > 0) {
      if (observe) observe({ ...graphics.stats(), time: started, interval, cost, profile });
      if (quality && queuedProfile === null) {
        const next = quality.sample(interval, cost);
        if (next !== profile) queuedProfile = next;
      }
    }
    if (queuedProfile === null || options.canChangeQuality?.() === false) return;
    const next = queuedProfile;
    queuedProfile = null;
    if (next === 'svg') fail();
    else {
      profile = next;
      present();
    }
  }

  function resetTiming() {
    previousDraw = updateCost = 0;
    quality?.interrupt();
  }

  function updateTicker() {
    const active = visible && !paused && (Boolean(onFrame) || (engine !== null && profile !== 'svg'));
    if (active === subscribed) return;
    subscribed = active;
    if (active) gsap.ticker.add(draw);
    else gsap.ticker.remove(draw);
  }

  function showFallback() {
    holder.hidden = !visible;
    canvas.hidden = true;
    if (visible) {
      fallback.resize(width, height);
      fallback.apply(model, fit);
    }
    frame.dataset.renderer = 'svg';
    frame.dataset.profile = 'svg';
    updateTicker();
  }

  function fail() {
    if (failed || signal.aborted) return;
    failed = true;
    window.clearTimeout(cutoff);
    window.clearTimeout(restoreTimer);
    restoreTimer = undefined;
    engine?.dispose();
    engine = null;
    profile = 'svg';
    showFallback();
    frame.setAttribute('data-fallback', '');
    cancelGesture();
    onFallback();
  }

  /** @param {Event} event */
  function contextLost(event) {
    if (failed) return;
    if (restoreUsed || !engine) {
      fail();
      return;
    }
    event.preventDefault();
    restoreUsed = true;
    engine.dispose();
    engine = null;
    resetTiming();
    restoreTimer = window.setTimeout(fail, 2000);
    showFallback();
    cancelGesture();
  }

  function contextRestored() {
    if (restoreTimer === undefined || failed || signal.aborted || !makeEngine) return;
    window.clearTimeout(restoreTimer);
    restoreTimer = undefined;
    try {
      engine = makeEngine(canvas, model, profile === 'svg' ? 'standard' : profile, fail);
      present();
    } catch {
      fail();
    }
  }

  function present() {
    resetTiming();
    if (!visible || !engine || profile === 'svg') {
      showFallback();
      return;
    }
    if (paused) return;
    try {
      engine.setProfile(profile);
      engine.resize(width, height);
      engine.apply(model);
      engine.setReduced(reduced);
      engine.firstFrame();
      holder.hidden = true;
      canvas.hidden = false;
      frame.dataset.renderer = 'webgl';
      frame.dataset.profile = profile;
      updateTicker();
    } catch {
      fail();
    }
  }

  /** @param {boolean} [notify] */
  function resize(notify = true) {
    const box = frame.getBoundingClientRect();
    const nextWidth = Math.max(1, Math.floor(box.width));
    const nextHeight = Math.max(1, Math.floor(box.height));
    const changed = width !== nextWidth || height !== nextHeight;
    if (changed) {
      width = nextWidth;
      height = nextHeight;
      fit = fitSculpture(width, height, model.pose);
      if (visible && !holder.hidden) fallback.resize(width, height);
      if (notify) cancelGesture();
    }
    if (engine && profile !== 'svg' && !paused && visible) {
      try { engine.resize(width, height); } catch { fail(); }
    }
    if (notify && changed) onResize?.();
  }

  const sizes = new ResizeObserver(() => resize());
  sizes.observe(frame);
  window.addEventListener('resize', () => resize(), { signal });
  canvas.addEventListener('webglcontextlost', contextLost, { signal });
  canvas.addEventListener('webglcontextrestored', contextRestored, { signal });
  frame.addEventListener('observar-fotogramas', (event) => {
    if (event instanceof CustomEvent && (event.detail === null || typeof event.detail === 'function')) {
      observe = event.detail;
    }
  }, { signal });

  resize(false);
  showFallback();
  import('./engine.js').then(({ createEngine }) => {
    if (signal.aborted || failed) return;
    makeEngine = createEngine;
    engine = makeEngine(canvas, model, profile === 'svg' ? 'standard' : profile, fail);
    window.clearTimeout(cutoff);
    present();
  }).catch(fail);

  return {
    /** @param {Sculpture} next */
    apply(next) {
      const moved = reframed(model.pose ?? frontPose, next.pose ?? frontPose);
      model = next;
      // Use one camera fit for picking and rendering throughout a moving shot.
      if (moved) fit = fitSculpture(width, height, next.pose);
      if (!visible) return;
      if (frame.dataset.renderer !== 'webgl' || !engine) {
        fallback.apply(next, fit);
        return;
      }
      const started = reduced ? 0 : performance.now();
      engine.apply(next, fit);
      if (started) updateCost += performance.now() - started;
    },
    /** @param {import('./shape.js').Point3} point */
    project(point) { return fit.project(point); },
    /** @param {Profile} next */
    select(next) {
      if (failed || profile === next) return;
      cancelGesture();
      profile = next;
      present();
    },
    /** @param {boolean} value */
    setSoft(value) {
      if (!quality || failed || value === softEffects) return;
      softEffects = value;
      const next = quality.setSoft(value);
      if (next === 'svg') return;
      queuedProfile = null;
      if (next === profile) return;
      profile = next;
      present();
    },
    /** @param {FrameObserver | null} listener */
    observe(listener) { observe = listener; },
    /** @param {boolean} value */
    setVisible(value) {
      if (visible === value) return;
      visible = value;
      if (visible) resize(false);
      present();
      updateTicker();
    },
    /** @param {boolean} value */
    setReduced(value) {
      if (reduced === value) return;
      reduced = value;
      resetTiming();
      engine?.setReduced(value);
    },
    /** @param {Sculpture} postcard */
    copyFrame(postcard) {
      const current = engine;
      if (!current || frame.dataset.renderer !== 'webgl' || paused || !visible) return undefined;
      /** @type {import('./export.js').CopyFrame} */
      const copy = (target, w, h, top) => {
        resetTiming();
        current.copyFrame(target, w, h, top, postcard);
      };
      return copy;
    },
    pause() {
      paused = true;
      resetTiming();
      updateTicker();
    },
    resume() {
      paused = false;
      resize(false);
      present();
      updateTicker();
    },
    dispose() {
      gsap.ticker.remove(draw);
      window.clearTimeout(cutoff);
      window.clearTimeout(restoreTimer);
      observe = null;
      sizes.disconnect();
      engine?.dispose();
      engine = null;
      holder.replaceChildren();
    },
  };
}
