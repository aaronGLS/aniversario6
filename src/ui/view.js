import { ending, experience as copy, movements, sculptureCopy as sculpture } from '../config/experience.js';
import { canResume } from '../core/state.js';
import { setTitle } from './title.js';

/** @param {string} selector @template {Element} T @param {{new(): T}} type @returns {T} */
function find(selector, type) {
  const element = document.querySelector(selector);
  if (!(element instanceof type)) throw new Error('Falta ' + selector);
  return element;
}

/** @param {string} id */
function node(id) { return find('#' + id, HTMLElement); }
/** @param {string} id */
function button(id) { return find('#' + id, HTMLButtonElement); }

export function createView() {
  const root = find('.escenario', HTMLElement);
  const cover = node('portada');
  const act = node('movimiento');
  const title = node('titulo-movimiento');
  const sceneDescription = node('descripcion-movimiento');
  const instruction = node('instruccion');
  const message = node('mensaje');
  const progress = node('progreso');
  const step = node('paso');
  const interaction = node('interaccion');
  const reflection = node('reflexion');
  const drawingHelp = node('ayuda-dibujo');
  const alternate = find('#alternativas', HTMLDetailsElement);
  const ringPanel = node('ajustar-anillos');
  const endingTitle = node('titulo-desenlace');
  const endingOccasion = node('ocasion-desenlace');
  const galleryTitle = node('titulo-galeria');
  const letterTitle = node('saludo');
  const settings = find('.ajustes', HTMLDetailsElement);
  const motion = find('#menos-movimiento', HTMLInputElement);
  const effects = find('#efectos-suaves', HTMLInputElement);
  const resetDialog = find('#confirmacion', HTMLDialogElement);
  const ring = find('#anillo', HTMLSelectElement);
  const replayList = find('#reproducciones', HTMLDetailsElement);
  const replayItems = node('movimientos-completados');
  const audioNotice = node('aviso-audio');
  const audioText = node('texto-audio');
  const audioSettings = node('ajustes-musica');
  const volume = find('#volumen-musica', HTMLInputElement);
  const mute = find('#silenciar-musica', HTMLInputElement);
  const dataNotice = node('aviso-datos');
  const graphicsNotice = node('aviso-grafico');
  const controls = {
    start: button('abrir'), restart: button('reiniciar'), pause: button('pausar'), resume: button('continuar'),
    audio: button('audio'), confirm: button('confirmar'), cancel: button('cancelar'),
    equivalent: button('accion-equivalente'), acceptRings: button('confirmar-armonia'), acceptDrawing: button('conservar-trazo'),
    redraw: button('redibujar'), ring, left: button('izquierda'), right: button('derecha'), angle: node('angulo'),
    next: button('siguiente'), playFinale: button('iniciar-desenlace'), skip: button('saltar-desenlace'),
    read: button('leer-carta'), gallery: button('abrir-galeria'), reread: button('releer-carta'),
    save: button('guardar-postal'), replayFinale: button('repetir-final'), endReplay: button('salir-repeticion'),
    openImage: find('#abrir-postal', HTMLAnchorElement), svgDownload: find('#guardar-svg', HTMLAnchorElement),
  };
  const art = {
    frame: node('obra'), veil: node('obra-velo'), sculpture: node('obra-escultura'),
    holder: node('obra-svg'), canvas: find('#obra-webgl', HTMLCanvasElement),
    core: node('gesto-nucleo'), lavender: node('gesto-lavanda'), rose: node('gesto-rosa'),
    ring: node('gesto-anillo'), drawing: node('gesto-dibujo'), draft: find('#borrador', SVGPathElement),
    outerRing: find('#aro-temporal', SVGSVGElement), ringHandle: node('gesto-union'), orbit: node('giro-de-vista'),
  };
  const panels = { cover, opening: cover, act, finale: node('desenlace'), letter: node('carta'), gallery: node('galeria') };
  const headings = { cover: controls.start, opening: controls.start, act: title, finale: endingTitle, letter: letterTitle, gallery: galleryTitle };
  /** @type {import('../core/state.js').Session['screen']} */
  let screen = 'cover';
  let previousIndex = -1;
  let reflectionVisible = false;
  let finaleNames = false;

  for (const [id, value] of Object.entries({
    dedicatoria: copy.dedication, ocasion: copy.occasion, apertura: copy.openingLine,
    ajustes: copy.settings, 'etiqueta-movimiento': copy.reducedMotion, 'etiqueta-efectos': copy.softEffects,
    'etiqueta-volumen': copy.musicVolume, 'etiqueta-silencio': copy.muteMusic,
    pausar: copy.pause, reiniciar: copy.restart,
    continuar: copy.continue, pregunta: copy.restartPrompt, confirmar: copy.confirmRestart, cancelar: copy.cancelRestart,
    'ver-alternativas': copy.alternatives, 'confirmar-armonia': sculpture.saveRings, 'conservar-trazo': sculpture.saveDrawing,
    redibujar: sculpture.redraw, 'iniciar-desenlace': ending.start, 'saltar-desenlace': ending.skip,
    'leer-carta': ending.read, 'ocasion-desenlace': copy.occasion, 'ocasion-carta': copy.occasion, saludo: ending.salutation,
    'abrir-galeria': ending.returnGallery, 'ocasion-galeria': copy.occasion, 'ayuda-galeria': ending.galleryHint,
    'guardar-postal': sculpture.save, 'abrir-postal': sculpture.openImage, 'guardar-svg': sculpture.downloadSvg,
    'repetir-final': ending.replayFinale, 'releer-carta': ending.reread, 'ver-reproducciones': ending.replayMovement,
    'salir-repeticion': ending.returnGallery,
  })) node(id).textContent = value;
  controls.left.setAttribute('aria-label', sculpture.left);
  controls.right.setAttribute('aria-label', sculpture.right);
  for (const [index, label] of sculpture.ringLabels.entries()) ring.add(new Option(label, String(index)));
  setTitle(node('titulo'), copy.title, 2);
  setTitle(galleryTitle, sculpture.title, 1);
  endingTitle.textContent = ending.line;
  const letter = node('cuerpo-carta');
  for (const paragraph of ending.letter) {
    const text = document.createElement('p');
    text.textContent = paragraph;
    letter.append(text);
  }
  const autograph = document.createElement('span');
  autograph.textContent = copy.author;
  node('firma-carta').append(ending.signature, document.createElement('br'), autograph);

  const replayButtons = movements.map(({ title }, index) => {
    const item = document.createElement('li');
    const replay = document.createElement('button');
    replay.type = 'button';
    replay.textContent = title;
    replay.value = String(index);
    item.append(replay);
    replayItems.append(item);
    return replay;
  });

  /** @param {boolean} visible */
  function showNames(visible) {
    if (finaleNames === visible) return;
    finaleNames = visible;
    if (visible) setTitle(endingTitle, sculpture.names, 2);
    else endingTitle.textContent = ending.line;
    endingOccasion.hidden = !visible;
    root.toggleAttribute('data-nombres', visible);
  }

  return {
    root, controls, art, motion, effects, volume, mute, resetDialog, replayButtons,
    postalNotice: node('aviso-postal'),
    showNames,
    /** @param {{fromTop?: boolean}} [options] */
    focus({ fromTop = false } = {}) {
      if (fromTop) window.scrollTo(0, 0);
      (reflectionVisible ? message : headings[screen]).focus({ preventScroll: fromTop });
    },
    /** @param {boolean} ready @param {boolean} editable */
    drawingReady(ready, editable) {
      controls.redraw.hidden = !ready;
      controls.acceptDrawing.disabled = !ready || !editable;
    },
    /** @param {number} angle */
    ringAngle(angle) { controls.angle.textContent = String(angle) + '°'; },
    /** @param {number} opacity */
    veilOpacity(opacity) {
      art.veil.hidden = opacity <= 0;
      art.veil.style.opacity = String(opacity);
      art.sculpture.style.opacity = String(1 - opacity);
    },
    /** @param {import('../core/state.js').Session} state @param {boolean} reduced */
    render(state, reduced) {
      const { snapshot, paused, pending, replay } = state;
      const check = snapshot?.checkpoint;
      const index = typeof replay?.movement === 'number' ? replay.movement : check?.route === 'act' ? check.index : -1;
      screen = replay ? replay.movement === 'finale' ? 'finale' : 'act' : state.screen;
      const finalReady = screen === 'finale' && !replay && Boolean(snapshot?.finaleSeen);
      reflectionVisible = screen === 'act' && !replay && check?.route === 'act' && check.substate === 'reflection';
      root.dataset.pantalla = screen;
      root.dataset.transicion = pending?.kind ?? '';
      root.dataset.movimiento = screen === 'act' ? String(index + 1) : '';
      root.toggleAttribute('data-pausado', paused);
      root.toggleAttribute('data-menos-movimiento', reduced);
      for (const panel of new Set(Object.values(panels))) {
        panel.hidden = panel !== panels[screen];
        panel.inert = panel.hidden || paused;
      }
      settings.hidden = screen === 'cover' || screen === 'opening' || paused;
      if (settings.hidden) settings.open = false;
      controls.start.textContent = canResume(snapshot) && screen === 'cover' ? copy.resume : copy.start;
      controls.start.disabled = screen === 'opening';
      controls.restart.hidden = screen !== 'cover' || !snapshot;
      controls.resume.hidden = !paused;
      motion.checked = snapshot?.settings.motion === 'reduced';
      effects.checked = snapshot?.settings.effects === 'soft';
      volume.valueAsNumber = Math.round((snapshot?.settings.volume ?? 0.35) * 100);
      mute.checked = snapshot?.settings.muted ?? false;
      art.orbit.hidden = screen !== 'gallery' || paused;

      const movement = movements[index];
      if (screen === 'act' && movement) {
        if (previousIndex !== index) {
          setTitle(title, movement.title, index === 5 ? 0 : 1);
          for (const [i, light] of Array.from(progress.querySelectorAll('i')).entries()) {
            light.toggleAttribute('data-encendida', i <= index);
            light.toggleAttribute('data-actual', i === index);
          }
          step.textContent = String(index + 1) + ' de 6';
          sceneDescription.textContent = movement.description;
          title.setAttribute('aria-describedby', 'paso descripcion-movimiento');
          controls.equivalent.textContent = movement.alternative;
          message.textContent = movement.message;
          drawingHelp.textContent = movement.help ?? '';
          alternate.open = index === 4 && reduced;
        }
        instruction.textContent = reduced && movement.reducedInstruction ? movement.reducedInstruction : movement.instruction;
        ringPanel.hidden = index !== 2;
        controls.equivalent.hidden = index === 2;
        controls.acceptRings.hidden = index !== 2;
        controls.acceptDrawing.hidden = index !== 3;
        drawingHelp.hidden = index !== 3;
        interaction.hidden = reflectionVisible || Boolean(replay);
        interaction.inert = interaction.hidden || Boolean(pending) || paused;
        reflection.hidden = !reflectionVisible;
        controls.next.textContent = index === 5 ? ending.start : copy.continue;
        if (index === 4 && reduced && !pending) alternate.open = true;
      }
      previousIndex = screen === 'act' ? index : -1;
      if (screen !== 'gallery') replayList.open = false;
      controls.playFinale.hidden = screen !== 'finale' || Boolean(replay || pending) || finalReady;
      controls.skip.hidden = screen !== 'finale' || finalReady;
      controls.read.hidden = !finalReady;
      controls.endReplay.hidden = !replay || paused;
      if (screen !== 'finale' || (!pending && !replay)) showNames(finalReady);
    },
    /** @param {import('../audio/music.js').Status} status @param {boolean} paused */
    renderAudio(status, paused) {
      controls.audio.hidden = paused || status === 'idle' || status === 'unavailable';
      audioSettings.hidden = controls.audio.hidden;
      const label = status === 'blocked' ? copy.enableMusic
        : status === 'playing' || status === 'starting' ? copy.pauseMusic : copy.playMusic;
      audioText.textContent = label;
      controls.audio.title = label;
      controls.audio.dataset.estado = status;
      audioNotice.textContent = status === 'unavailable' ? copy.unavailableMusic : '';
    },
    /** @param {boolean} invalid @param {boolean} unavailable */
    renderStorage(invalid, unavailable) {
      const notice = [invalid ? copy.invalidProgress : '', unavailable ? copy.unavailableStorage : '']
        .filter(Boolean).join(' ');
      if (dataNotice.textContent !== notice) dataNotice.textContent = notice;
    },
    /** @param {string} notice */
    renderGraphics(notice) {
      if (graphicsNotice.textContent !== notice) graphicsNotice.textContent = notice;
    },
  };
}
