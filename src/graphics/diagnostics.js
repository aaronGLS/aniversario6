import { medianFps, percentile } from './quality.js';

/** @typedef {import('./engine.js').Frame & {interval: number, cost: number, profile: string}} Sample */

/**
 * @param {HTMLElement} root
 * @param {ReturnType<typeof import('./stage.js').createStage>} stage
 * @param {AbortSignal} signal
 */
export function mountDiagnostics(root, stage, signal) {
  const frame = root.querySelector('#obra');
  if (!(frame instanceof HTMLElement)) return;
  const panel = document.createElement('details');
  panel.className = 'medicion';
  const label = document.createElement('summary');
  label.textContent = 'Medición gráfica';
  const status = document.createElement('p');
  status.role = 'status';
  const start = document.createElement('button');
  const save = document.createElement('button');
  start.type = save.type = 'button';
  start.textContent = 'Iniciar medición';
  save.textContent = 'Guardar informe';
  save.disabled = true;
  status.textContent = 'Mide 120 segundos activos con movimiento normal.';
  panel.append(label, status, start, save);
  document.body.append(panel);
  /** @type {Array<Sample & {viewport: string, scene: string}>} */
  const samples = [];
  let warmup = 0;
  let measured = 0;
  let running = false;
  let lastSecond = -1;

  /** @param {string} message */
  function finish(message) {
    running = false;
    stage.observe(null);
    start.textContent = 'Iniciar medición';
    save.disabled = !samples.length;
    status.textContent = message;
  }

  /** @param {Sample} sample */
  function collect(sample) {
    if (warmup < 2000) {
      warmup += sample.interval;
      return;
    }
    measured += sample.interval;
    samples.push({ ...sample, viewport: `${innerWidth}x${innerHeight}`,
      scene: root.dataset.movimiento || root.dataset.pantalla || '' });
    const second = Math.floor(measured / 1000);
    if (second !== lastSecond) {
      lastSecond = second;
      status.textContent = `${Math.min(120, second)} de 120 segundos activos`;
    }
    if (measured >= 120000) finish('Medición completa.');
  }

  const changes = new MutationObserver(() => {
    if (running && frame.hasAttribute('data-fallback')) finish('La obra pasó a SVG. El informe recoge el tramo en WebGL.');
  });
  changes.observe(frame, { attributes: true, attributeFilter: ['data-fallback'] });
  start.addEventListener('click', () => {
    if (running) {
      finish('Medición detenida.');
      return;
    }
    if (frame.hasAttribute('data-fallback')) {
      status.textContent = 'Esta visita usa SVG.';
      return;
    }
    samples.length = warmup = measured = 0;
    lastSecond = -1;
    running = true;
    save.disabled = true;
    start.textContent = 'Detener medición';
    status.textContent = 'Esperando la escena activa y 2 segundos de calentamiento.';
    stage.observe(collect);
  }, { signal });
  save.addEventListener('click', () => {
    const groups = new Map();
    for (const sample of samples) {
      const id = [sample.profile, sample.viewport, sample.width, sample.height, sample.dpr].join('/');
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(sample);
    }
    const perfiles = [...groups.values()].map((/** @type {typeof samples} */ group) => {
      const { profile, viewport, width, height, dpr } = group[0];
      const intervals = group.map((sample) => sample.interval);
      return { profile, viewport, width, height, dpr,
        frames: group.length, medianFps: medianFps(intervals), p95Ms: percentile(intervals, 0.95),
        p95JsMs: percentile(group.map((sample) => sample.cost), 0.95),
        maxDrawCalls: Math.max(...group.map((sample) => sample.calls)),
        maxTriangles: Math.max(...group.map((sample) => sample.triangles)),
        maxPoints: Math.max(...group.map((sample) => sample.points)),
        geometries: group.at(-1)?.geometries, textures: group.at(-1)?.textures,
        scenes: [...new Set(group.map((sample) => sample.scene))] };
    });
    const informe = { seconds: measured / 1000, complete: measured >= 120000, browser: navigator.userAgent,
      finalRenderer: frame.dataset.renderer, perfiles };
    const url = URL.createObjectURL(new Blob([JSON.stringify(informe, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sinfonia-medicion.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, { signal });
  signal.addEventListener('abort', () => {
    changes.disconnect();
    stage.observe(null);
    panel.remove();
  }, { once: true });
}
