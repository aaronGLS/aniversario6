import { gsap } from 'gsap';
import { experience, sculptureCopy as copy } from '../config/experience.js';
import { palette, profileLabels } from '../config/visual.js';
import { createStorage } from '../core/storage.js';
import { finalSculpture } from '../graphics/shape.js';
import { pathData } from '../graphics/svg-sculpture.js';
import { createPostcard } from '../graphics/export.js';
import { appendSample, finishDrawing, preparedStar } from '../interaction/drawing.js';
import { captureGesture } from '../interaction/pointer.js';
import { createStage } from '../graphics/stage.js';
import { setTitle } from '../ui/title.js';
import { initialPreview, previewStorageKey, reducePreview } from './state.js';
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/sculpture.css';

/** @typedef {'rings' | 'drawing' | null} Editor */

/** @template {HTMLElement} T @param {string} selector @param {{new(): T}} type @returns {T} */
function find(selector, type) {
  const element = document.querySelector(selector);
  if (!(element instanceof type)) throw new Error(`Falta el elemento ${selector}`);
  return element;
}

/** @param {string} id */
function element(id) { return find(`#${id}`, HTMLElement); }
/** @param {string} id */
function button(id) { return find(`#${id}`, HTMLButtonElement); }

function mountPreview() {
  gsap.ticker.fps(60);
  gsap.ticker.lagSmoothing(500, 33);

  for (const [id, text] of Object.entries({
    para: experience.dedication, ocasion: experience.occasion, descripcion: copy.sceneDescription,
    ajustes: experience.settings, 'etiqueta-movimiento': experience.reducedMotion, continuar: experience.continue,
    armonia: copy.harmony, complicidad: copy.drawing, 'instruccion-anillos': copy.ringsHint,
    'instruccion-dibujo': copy.drawingHint,
    'conservar-anillos': copy.saveRings, estrella: copy.star, redibujar: copy.redraw,
    'conservar-dibujo': copy.saveDrawing, guardar: copy.save, 'guardar-svg': copy.downloadSvg,
  })) element(id).textContent = text;
  setTitle(element('titulo'), copy.title, 1);

  button('izquierda').setAttribute('aria-label', copy.left);
  button('derecha').setAttribute('aria-label', copy.right);

  const root = find('.laboratorio', HTMLElement);
  const frame = find('.escultura', HTMLElement);
  const settings = find('.laboratorio__ajustes', HTMLDetailsElement);
  const profileControl = find('#perfil', HTMLSelectElement);
  const ringControl = find('#anillo', HTMLSelectElement);
  const motion = find('#menos-movimiento', HTMLInputElement);
  const ringTarget = element('gesto-anillo');
  const drawingTarget = element('gesto-dibujo');
  const ringPanel = element('anillos');
  const drawingPanel = element('dibujo');
  const editors = element('edicion');
  const harmony = button('armonia');
  const drawing = button('complicidad');
  const save = button('guardar');
  const saveDrawing = button('conservar-dibujo');
  const redraw = button('redibujar');
  const resume = button('continuar');
  const draft = document.querySelector('#borrador');
  const svgDownload = find('#guardar-svg', HTMLAnchorElement);
  const baselineMotion = matchMedia('(prefers-reduced-motion: reduce)');

  for (const [value, label] of Object.entries(profileLabels)) profileControl.add(new Option(label, value));
  profileControl.value = 'standard';
  for (const [index, label] of copy.ringLabels.entries()) ringControl.add(new Option(label, String(index)));

  const lifetime = new AbortController();
  const { signal } = lifetime;
  let storeUnavailable = false;
  const storage = createStorage(() => window.localStorage, () => {
    storeUnavailable = true;
    element('aviso-datos').textContent = experience.unavailableStorage;
  }, previewStorageKey);
  const saved = storage.read();
  let stable = saved.snapshot ?? initialPreview();
  if (saved.invalid && !storeUnavailable) element('aviso-datos').textContent = experience.invalidProgress;
  /** @type {Editor} */
  let editor = 'rings';
  let drawingReady = false;
  let paused = document.hidden;
  let exporting = false;
  /** @type {string | null} */
  let downloadUrl = null;
  /** @type {{origin: number, index: number, degrees: number} | null} */
  let drag = null;
  /** @type {import('../interaction/drawing.js').Point[]} */
  const samples = [];
  /** @type {(() => void)[]} */
  const cancellations = [];

  function cancelGestures() {
    for (const cancel of cancellations) cancel();
  }

  const stage = createStage({ frame, holder: element('obra-svg'), canvas: find('#obra-webgl', HTMLCanvasElement) },
    finalSculpture(stable), {
      onFallback() {
        profileControl.value = 'svg';
        for (const option of profileControl.options) option.disabled = option.value !== 'svg';
        element('aviso-grafico').textContent = copy.svgMode;
      },
      cancelGesture: cancelGestures, signal,
    });

  /** @param {typeof stable} [value] */
  function show(value = stable) {
    stage.apply(finalSculpture(value));
    const index = Number(ringControl.value);
    element('angulo').textContent = `${value.ringOffsetsDeg[index]}°`;
    ringPanel.style.setProperty('--anillo', [palette.gold, palette.lavender, palette.rose][index]);
    saveDrawing.disabled = value.drawing === null;
  }

  /** @param {import('./state.js').Edit} action */
  function commit(action) {
    const next = reducePreview(stable, action);
    if (next === stable) return;
    stable = next;
    storage.save(stable);
    if (!storeUnavailable) element('aviso-datos').textContent = '';
    show();
  }

  function renderControls() {
    harmony.setAttribute('aria-pressed', String(editor === 'rings'));
    drawing.setAttribute('aria-pressed', String(editor === 'drawing'));
    ringPanel.hidden = editor !== 'rings';
    drawingPanel.hidden = editor !== 'drawing';
    save.hidden = editor !== null;
    ringTarget.hidden = paused || editor !== 'rings';
    drawingTarget.hidden = paused || editor !== 'drawing' || drawingReady;
    redraw.hidden = !drawingReady;
    settings.inert = paused;
    editors.hidden = paused;
    resume.hidden = !paused;
    motion.checked = stable.settings.motion === 'reduced';
    const reduced = baselineMotion.matches || motion.checked;
    root.toggleAttribute('data-menos-movimiento', reduced);
    stage.setReduced(reduced);
  }

  /** @param {Editor} next */
  function edit(next) {
    cancelGestures();
    editor = next;
    if (editor === 'drawing') drawingReady = false;
    renderControls();
  }

  /** @param {number} x */
  function angleAt(x) {
    return drag ? drag.degrees + (x - drag.origin) * 70 : 0;
  }

  cancellations.push(captureGesture(ringTarget, {
    start(point) {
      const index = Number(ringControl.value);
      drag = { origin: point.x, index, degrees: stable.ringOffsetsDeg[index] };
    },
    move(point) {
      if (drag) show(reducePreview(stable, { type: 'SET_RING_OFFSET', index: drag.index, degrees: angleAt(point.x) }));
    },
    end(point) {
      if (drag) commit({ type: 'SET_RING_OFFSET', index: drag.index, degrees: angleAt(point.x) });
      drag = null;
      show();
    },
    cancel() { drag = null; show(); },
  }, signal));

  /** @param {import('../interaction/drawing.js').Point} point */
  function sample(point) {
    appendSample(samples, { x: Math.min(1, Math.max(0, point.x)), y: Math.min(1, Math.max(0, point.y)) });
    draft?.setAttribute('d', pathData(samples.map(({ x, y }) => ({ x: x * 1000, y: y * 1000 }))));
  }

  function clearDraft() {
    samples.length = 0;
    draft?.setAttribute('d', '');
  }

  /** @param {NonNullable<typeof stable.drawing>} value */
  function keepDrawing(value) {
    commit({ type: 'SET_DRAWING', drawing: value });
    drawingReady = true;
    renderControls();
  }

  cancellations.push(captureGesture(drawingTarget, {
    start(point) { clearDraft(); sample(point); },
    move: sample,
    end(point) {
      sample(point);
      const finished = finishDrawing(samples);
      clearDraft();
      if (finished) keepDrawing(finished);
    },
    cancel: clearDraft,
  }, signal));

  harmony.addEventListener('click', () => edit(editor === 'rings' ? null : 'rings'), { signal });
  drawing.addEventListener('click', () => edit(editor === 'drawing' ? null : 'drawing'), { signal });
  button('conservar-anillos').addEventListener('click', () => { edit(null); harmony.focus(); }, { signal });
  saveDrawing.addEventListener('click', () => { edit(null); drawing.focus(); }, { signal });
  button('estrella').addEventListener('click', () => {
    cancelGestures();
    const star = preparedStar();
    if (star) keepDrawing(star);
  }, { signal });
  redraw.addEventListener('click', () => {
    cancelGestures();
    clearDraft();
    drawingReady = false;
    renderControls();
    button('estrella').focus();
  }, { signal });
  ringControl.addEventListener('change', () => { cancelGestures(); show(); }, { signal });
  for (const [id, step] of /** @type {[string, number][]} */ ([['izquierda', -5], ['derecha', 5]])) {
    button(id).addEventListener('click', () => {
      cancelGestures();
      const index = Number(ringControl.value);
      commit({ type: 'SET_RING_OFFSET', index, degrees: stable.ringOffsetsDeg[index] + step });
    }, { signal });
  }
  profileControl.addEventListener('change', () => {
    const value = profileControl.value;
    if (value === 'high' || value === 'standard' || value === 'light' || value === 'svg') stage.select(value);
  }, { signal });
  motion.addEventListener('change', () => { commit({ type: 'SET_MOTION', reduced: motion.checked }); renderControls(); }, { signal });
  baselineMotion.addEventListener('change', renderControls, { signal });
  window.addEventListener('blur', cancelGestures, { signal });

  function pause() {
    cancelGestures();
    paused = true;
    stage.pause();
    renderControls();
  }

  resume.addEventListener('click', () => {
    paused = false;
    renderControls();
    stage.resume();
    element('titulo').focus();
  }, { signal });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else if (paused) resume.focus();
  }, { signal });
  window.addEventListener('pagehide', (event) => { if (event.persisted) pause(); else dispose(); }, { signal });
  window.addEventListener('pageshow', (event) => { if (event.persisted && paused) resume.focus(); }, { signal });

  function releaseDownload() {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = null;
    svgDownload.hidden = true;
    svgDownload.removeAttribute('href');
  }

  save.addEventListener('click', async () => {
    if (exporting || paused) return;
    cancelGestures();
    exporting = true;
    save.disabled = true;
    releaseDownload();
    const notice = element('aviso-postal');
    notice.textContent = copy.preparing;
    try {
      const model = finalSculpture(stable);
      const postcard = await createPostcard(model, stage.copyFrame(model));
      if (signal.aborted) return;
      downloadUrl = URL.createObjectURL(postcard.blob);
      if (postcard.format === 'svg') {
        svgDownload.href = downloadUrl;
        svgDownload.download = postcard.filename;
        svgDownload.hidden = false;
        notice.textContent = copy.svgExport;
      } else {
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = postcard.filename;
        document.body.append(link);
        link.click();
        link.remove();
        notice.textContent = '';
      }
    } catch {
      if (!signal.aborted) notice.textContent = copy.exportFailed;
    } finally {
      exporting = false;
      save.disabled = false;
    }
  }, { signal });

  function dispose() {
    lifetime.abort();
    releaseDownload();
    stage.dispose();
  }

  show();
  renderControls();
  return dispose;
}

const dispose = mountPreview();
import.meta.hot?.dispose(dispose);
