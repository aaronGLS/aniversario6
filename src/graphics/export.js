import { experience, sculptureCopy } from '../config/experience.js';
import { palette } from '../config/visual.js';
import wreath from '../styles/corona.svg?inline';
import { createSvgSculpture, svg } from './svg-sculpture.js';

/** @typedef {import('./shape.js').Sculpture} Sculpture */
/** @typedef {(context: CanvasRenderingContext2D, width: number, height: number, top: number) => void} CopyFrame */

const width = 1080;
const height = 1350;
const artworkHeight = 1012;
const artworkTop = 135;
const wreathTop = 114;
const name = 'Nuestra_sinfonia_6_meses';
const flourish = 'M382 1142 Q464 1140 518 1142 Q471 1144 382 1142Z M698 1142 Q616 1140 562 1142 Q609 1144 698 1142Z M540 1133 Q541 1141 548 1142 Q541 1143 540 1151 Q539 1143 532 1142 Q539 1141 540 1133Z';
/** @type {[string, number, number, string, string, number][]} */
const labels = [
  [experience.occasion, 78, 25, 'Manrope', palette.gold, 500],
  [experience.title, 167, 76, 'Cormorant Garamond', palette.ivory, 600],
  [sculptureCopy.names, 1246, 72, 'Cormorant Garamond', '#ffdbdf', 600],
];

/** @param {Sculpture} snapshot */
function svgArtwork(snapshot) {
  const artwork = createSvgSculpture(snapshot, 'postal');
  artwork.resize(width, artworkHeight);
  artwork.element.setAttribute('width', String(width));
  artwork.element.setAttribute('height', String(artworkHeight));
  return artwork.element;
}

/** @param {SVGSVGElement} element */
function svgBlob(element) {
  return new Blob([new XMLSerializer().serializeToString(element)], { type: 'image/svg+xml;charset=utf-8' });
}

/** @param {Sculpture} snapshot */
function flatPostcard(snapshot) {
  const card = svg('svg', { width, height, viewBox: `0 0 ${width} ${height}` });
  const artwork = svgArtwork(snapshot);
  artwork.setAttribute('y', String(artworkTop));
  card.append(svg('rect', { width, height, fill: palette.night }),
    svg('image', { href: wreath, x: 0, y: wreathTop, width, height: width }), artwork,
    svg('path', { d: flourish, fill: palette.gold }));
  for (const [label, baseline, size, font, color, weight] of labels) {
    const text = svg('text', { x: width / 2, y: baseline, fill: color, 'font-family': `${font}, ${font === 'Manrope' ? 'sans-serif' : 'Georgia, serif'}`,
      'font-style': label === sculptureCopy.names ? 'italic' : 'normal',
      'letter-spacing': label === experience.occasion ? 4 : 0,
      'font-size': size, 'font-weight': weight, 'text-anchor': 'middle' });
    text.textContent = label;
    card.append(text);
  }
  return { blob: svgBlob(card), filename: `${name}.svg`, format: /** @type {const} */ ('svg') };
}

/** @param {CanvasRenderingContext2D} context */
function background(context) {
  context.fillStyle = palette.night;
  context.fillRect(0, 0, width, height);
  const mist = context.createRadialGradient(width / 2, height * 0.51, 26, width / 2, height * 0.51, 637);
  mist.addColorStop(0, '#4e2949');
  mist.addColorStop(0.62, '#241937');
  mist.addColorStop(1, '#15112700');
  context.fillStyle = mist;
  context.fillRect(0, 0, width, height);
}

/** @param {CanvasRenderingContext2D} context */
async function gild(context) {
  const branches = new Image();
  branches.src = wreath;
  try {
    await branches.decode();
    context.save();
    context.globalCompositeOperation = 'screen';
    context.drawImage(branches, 0, wreathTop, width, width);
  } catch {
    // The personalized art is still exportable if the ornament cannot decode.
  } finally {
    context.restore();
  }
}

/** @param {Sculpture} snapshot @param {CanvasRenderingContext2D} context */
async function drawFlat(snapshot, context) {
  const url = URL.createObjectURL(svgBlob(svgArtwork(snapshot)));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    context.drawImage(image, 0, artworkTop, width, artworkHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function loadFonts() {
  /** @type {number | undefined} */
  let timer;
  try {
    await Promise.race([
      Promise.all([document.fonts.load('600 76px "Cormorant Garamond"'),
        document.fonts.load('italic 600 72px "Cormorant Garamond"'), document.fonts.load('500 25px Manrope')]),
      new Promise((resolve) => { timer = window.setTimeout(resolve, 2000); }),
    ]);
  } catch {
    // Canvas selects the declared fallback if a local font fails.
  } finally {
    window.clearTimeout(timer);
  }
}

/** @param {HTMLCanvasElement} canvas @returns {Promise<Blob>} */
function encodePng(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('No se pudo codificar el PNG'));
    }, 'image/png');
  });
}

/** @param {Sculpture} snapshot @param {CopyFrame | undefined} [copyFrame] */
export async function createPostcard(snapshot, copyFrame) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) return flatPostcard(snapshot);
  try {
    background(context);
    if (copyFrame) {
      try {
        copyFrame(context, width, artworkHeight, artworkTop);
      } catch {
        background(context);
        await drawFlat(snapshot, context);
      }
    } else {
      await drawFlat(snapshot, context);
    }
    await Promise.all([loadFonts(), gild(context)]);
    context.fillStyle = palette.gold;
    context.fill(new Path2D(flourish));
    context.textAlign = 'center';
    for (const [label, baseline, size, font, color, weight] of labels) {
      const style = label === sculptureCopy.names ? 'italic' : 'normal';
      context.font = `${style} ${weight} ${size}px "${font}", ${font === 'Manrope' ? 'sans-serif' : 'Georgia, serif'}`;
      context.letterSpacing = label === experience.occasion ? '4px' : '0px';
      context.fillStyle = color;
      context.fillText(label, width / 2, baseline);
    }
    const blob = await encodePng(canvas);
    return { blob, filename: `${name}.png`, format: /** @type {const} */ ('png') };
  } catch {
    return flatPostcard(snapshot);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
