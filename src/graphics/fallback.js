import { gsap } from 'gsap';

const middle = 360;
const svgNS = 'http://www.w3.org/2000/svg';

/**
 * @template {keyof SVGElementTagNameMap} T
 * @param {T} name
 * @param {Record<string, string | number>} [attributes]
 * @returns {SVGElementTagNameMap[T]}
 */
function svgNode(name, attributes = {}) {
  const node = document.createElementNS(svgNS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

/**
 * @param {SVGDefsElement} defs
 * @param {'radialGradient' | 'linearGradient'} kind
 * @param {string} id
 * @param {[string, string, number][]} stops
 * @param {Record<string, string>} [attributes]
 */
function gradient(defs, kind, id, stops, attributes = {}) {
  const paint = svgNode(kind, { id, ...attributes });
  for (const [offset, color, opacity] of stops) {
    paint.append(svgNode('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }));
  }
  defs.append(paint);
  return `url(#${id})`;
}

// The two open ends of each ribbon are shared by all its fibres. The signed
// widths switch sides at each twist, so the highlights follow the fabric.
/** @param {number} v @param {number} side */
function silkRail(v, side) {
  const hand = (/** @type {number} */ x) => middle + side * (x - middle);
  const bow = 9 * (1 - v * v);
  const start = [hand(430), 321];
  const curves = [
    [hand(385), 310 + 13 * v, hand(334 + 18 * v), 143 - 39 * v, hand(232 + 6 * v), 192 - 19 * v + bow],
    [hand(122 - 12 * v), 245 + 26 * v, hand(147 - 36 * v), 368 + 36 * v, hand(238 - 30 * v), 429 + 13 * v],
    [hand(329 - 24 * v), 490 - 10 * v, hand(351 + 21 * v), 514 - 24 * v, hand(390 + 8 * v), 549 - 18 * v],
    [hand(426 - 5 * v), 581 - 13 * v, hand(462), 573 - 5 * v, hand(488), 551],
  ];
  let forward = 'M' + start.join(' ');
  let reverse = '';
  let previous = start;
  for (const curve of curves) {
    forward += 'C' + curve.join(' ');
    reverse = 'C' + [...curve.slice(2, 4), ...curve.slice(0, 2), ...previous].join(' ') + reverse;
    previous = curve.slice(4);
  }
  return { forward, reverse };
}

/** @param {SVGDefsElement} defs @param {number} side */
function createSilk(defs, side) {
  const tint = side > 0 ? '#b69cff' : '#f2a5ba';
  const shade = side > 0 ? '#614b98' : '#a85975';
  const pearl = side > 0 ? '#e6dcff' : '#fff1da';
  const satin = gradient(defs, 'linearGradient', 'seda' + side, [
    ['0%', shade, 0.67], ['12%', tint, 0.99], ['25%', pearl, 0.98], ['40%', shade, 0.7],
    ['52%', tint, 0.94], ['69%', pearl, 1], ['86%', tint, 0.75], ['100%', shade, 0.12],
  ], { gradientUnits: 'userSpaceOnUse', x1: side > 0 ? '340' : '380', y1: '163',
    x2: side > 0 ? '183' : '537', y2: '548' });
  const gilding = gradient(defs, 'linearGradient', 'ribete' + side, [
    ['0%', pearl, 0.4], ['23%', '#fff3cf', 1], ['46%', tint, 0.6],
    ['68%', '#fff7e3', 1], ['88%', '#f7ce93', 0.85], ['100%', tint, 0.14],
  ], { gradientUnits: 'userSpaceOnUse', x1: '360', y1: '165', x2: '360', y2: '576' });
  const ribbon = svgNode('g', { fill: 'none', 'stroke-linejoin': 'round' });
  const rails = Array.from({ length: 41 }, (_, i) => silkRail(i / 20 - 1, side));
  const lustre = [0.88, 0.59, 0.3, 0.43, 0.63, 0.91, 0.6, 0.33, 0.16, 0.36];
  lustre.forEach((opacity, i) => {
    ribbon.append(svgNode('path', { d: rails[i * 4].forward + rails[i * 4 + 4].reverse + 'Z',
      fill: satin, opacity }));
  });
  for (const [index, rail] of rails.entries()) {
    const edge = index === 0 || index === 40;
    ribbon.append(svgNode('path', {
      d: rail.forward, stroke: edge || index === 22 ? gilding : satin,
      'stroke-width': edge ? 1.9 : index === 22 ? 1.2 : 0.8,
      opacity: edge ? 1 : 0.18 + 0.39 * Math.cos(index * 0.14) ** 2,
    }));
  }
  const glint = svgNode('path', { d: rails[0].forward, pathLength: 1, stroke: '#fff6dc',
    'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-dasharray': '0.075 1', opacity: 0 });
  const beads = svgNode('path', { d: silkRail(-1.16, side).forward, stroke: gilding, opacity: 0.88,
    'stroke-width': 2.5, 'stroke-dasharray': '0.15 9.5', 'stroke-linecap': 'round' });
  const thread = svgNode('path', { d: silkRail(1.33, side).forward, stroke: gilding,
    'stroke-width': 1.1, opacity: 0.8 });
  const reflection = svgNode('path', {
    class: 'luz-de-seda', d: rails[22].forward, pathLength: 1, stroke: '#fff7db',
    'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-dasharray': '0.048 0.952',
    'stroke-dashoffset': 'var(--reflejo)', opacity: 0.76,
  });
  reflection.style.setProperty('--reflejo', side > 0 ? '0.4' : '0.78');
  ribbon.append(thread, beads, glint, reflection);
  return { ribbon, glint };
}

/** @param {SVGDefsElement} defs */
function createAtmosphere(defs) {
  const lavender = 'var(--lavanda)';
  const rose = 'var(--rosa)';
  const gold = 'var(--calido)';
  const haze = gradient(defs, 'radialGradient', 'niebla', [
    ['0%', lavender, 0.23], ['40%', lavender, 0.115], ['74%', rose, 0.036], ['100%', lavender, 0],
  ]);
  const reflection = gradient(defs, 'radialGradient', 'reflejo', [
    ['0%', gold, 0.16], ['44%', rose, 0.065], ['100%', rose, 0],
  ]);
  const atmosphere = svgNode('g');
  atmosphere.append(
    svgNode('ellipse', { cx: 317, cy: 330, rx: 287, ry: 263, fill: haze }),
    svgNode('ellipse', { cx: 433, cy: 369, rx: 222, ry: 246, fill: reflection }),
  );
  const left = createSilk(defs, 1);
  const right = createSilk(defs, -1);
  const sheen = svgNode('g', { fill: 'none', stroke: gold });
  for (let i = 0; i < 6; i++) {
    sheen.append(svgNode('path', { d: 'M353 129L360 115L367 129L360 143Z M360 103V154',
      transform: `rotate(${i * 60} 360 360)`, 'stroke-width': 1 }));
  }
  atmosphere.append(sheen, left.ribbon, right.ribbon);
  return { atmosphere, sheen, strands: left.ribbon, counterfold: right.ribbon, glint: [left.glint, right.glint] };
}

/** @param {SVGDefsElement} defs */
function createCore(defs) {
  const ivory = 'var(--marfil)';
  const gold = 'var(--calido)';
  const rose = 'var(--rosa)';
  const lavender = 'var(--lavanda)';
  const halo = gradient(defs, 'radialGradient', 'halo-de-luz', [
    ['0%', ivory, 0.94], ['11%', gold, 0.59], ['28%', gold, 0.29],
    ['54%', rose, 0.086], ['79%', lavender, 0.033], ['100%', lavender, 0],
  ]);
  const pearl = gradient(defs, 'radialGradient', 'nucleo-nacar', [
    ['0%', '#fffef4', 1], ['30%', '#fff8df', 1], ['62%', '#ffd492', 1], ['86%', '#c3756f', 1], ['100%', '#ffe5b0', 1],
  ], { cx: '39%', cy: '32%', r: '78%' });
  const flare = gradient(defs, 'radialGradient', 'destello', [
    ['0%', ivory, 1], ['38%', gold, 0.62], ['76%', gold, 0.16], ['100%', gold, 0],
  ]);
  const core = svgNode('g');
  core.append(
    svgNode('circle', { cx: middle, cy: middle, r: 210, fill: halo }),
    svgNode('circle', { cx: middle, cy: middle, r: 43, fill: 'none', stroke: gold,
      'stroke-width': 0.85, 'stroke-dasharray': '76 15 33 146', transform: 'rotate(-26 360 360)', opacity: 0.66 }),
    svgNode('path', {
      d: 'M 360 278 Q 362 351 367 354 Q 376 358 456 360 Q 376 361 367 366 Q 362 369 360 442 Q 358 369 353 366 Q 344 362 264 360 Q 344 359 353 354 Q 358 351 360 278 Z',
      fill: flare,
    }),
    svgNode('circle', { cx: middle, cy: middle, r: 25, fill: pearl, stroke: '#fff4d6', 'stroke-width': 1.3 }),
    svgNode('circle', { cx: 351, cy: 350, r: 6.5, fill: ivory, opacity: 0.76 }),
  );
  for (const radius of [32, 54, 62]) {
    core.prepend(svgNode('circle', { cx: middle, cy: middle, r: radius, fill: 'none', stroke: gold,
      'stroke-width': radius === 62 ? 2.5 : 1.1, 'stroke-linecap': 'round',
      'stroke-dasharray': radius === 62 ? '0.1 8' : '106 14 32 4', opacity: 0.82 }));
  }
  return core;
}

/** @param {SVGDefsElement} defs */
function createRadiance(defs) {
  const radiance = svgNode('g', { opacity: 0 });
  const light = gradient(defs, 'radialGradient', 'luz-abierta', [
    ['0%', 'var(--marfil)', 0.75], ['14%', 'var(--calido)', 0.25],
    ['45%', 'var(--rosa)', 0.08], ['100%', 'var(--rosa)', 0],
  ]);
  radiance.append(svgNode('ellipse', { cx: middle, cy: middle, rx: 208, ry: 135, fill: light }));
  for (let i = 0; i < 24; i++) {
    const angle = 2.4 * i;
    const radius = 38 + ((i * 47) % 108);
    radiance.append(svgNode('circle', {
      cx: middle + Math.cos(angle) * radius, cy: middle + Math.sin(angle) * radius * 0.63,
      r: i % 5 === 0 ? 1.9 : 1.1, fill: 'var(--calido)', opacity: 0.38 + (i % 4) * 0.13,
    }));
  }
  return radiance;
}

/** @param {Element} host */
export function createLight(host) {
  const svg = svgNode('svg', { viewBox: '54 54 612 612', focusable: 'false' });
  const defs = svgNode('defs');
  const { atmosphere, sheen, strands, counterfold, glint } = createAtmosphere(defs);
  const core = createCore(defs);
  const radiance = createRadiance(defs);
  const wave = svgNode('circle', {
    cx: middle, cy: middle, r: 104, fill: 'none', stroke: 'var(--lavanda)', 'stroke-width': 0.85, opacity: 0,
  });
  const scene = svgNode('g');
  scene.append(atmosphere, radiance, wave, core);
  svg.append(defs, scene);
  host.append(svg);

  gsap.ticker.fps(60);
  gsap.ticker.lagSmoothing(500, 33);
  gsap.set([core, wave], { svgOrigin: '360 360' });
  gsap.set(core, { scale: 0.86 });
  gsap.set([strands, counterfold, sheen], { svgOrigin: '360 360' });
  gsap.set(sheen, { opacity: 0.48 });

  /** @type {gsap.core.Timeline | null} */
  let timeline = null;
  const unfolded = { rotation: -92, scaleX: 0.84, scaleY: 1.05, opacity: 0.63 };
  const released = { rotation: 36, scaleX: 0.81, scaleY: 0.94, opacity: 0.69 };
  function reveal() {
    gsap.set(core, { scale: 1.26 });
    gsap.set(strands, unfolded);
    gsap.set(counterfold, released);
    gsap.set(sheen, { rotation: 30, opacity: 0.84 });
    gsap.set(glint, { opacity: 0 });
    gsap.set(radiance, { opacity: 1 });
    gsap.set(wave, { opacity: 0 });
  }

  return {
    /** @param {boolean} reduced @param {() => void} complete */
    open(reduced, complete) {
      timeline?.kill();
      timeline = gsap.timeline({ onComplete: complete });
      if (reduced) {
        reveal();
        timeline.fromTo(scene, { opacity: 0.7 }, { opacity: 1, duration: 0.2, ease: 'power2.out' });
      } else {
        timeline.to(core, { scale: 0.66, duration: 0.38, ease: 'power2.in' });
        timeline.to(core, { scale: 1.26, duration: 1.62, ease: 'power3.out' });
        timeline.to(strands, { ...unfolded, duration: 2, ease: 'power2.inOut' }, 0);
        timeline.to(counterfold, { ...released, duration: 1.7, ease: 'sine.inOut' }, 0.15);
        timeline.fromTo(glint, { attr: { 'stroke-dashoffset': 0.17 }, opacity: 0 },
          { attr: { 'stroke-dashoffset': -0.80 }, duration: 1.65, ease: 'sine.inOut' }, 0);
        timeline.to(glint, { opacity: 0.96, duration: 0.32 }, 0.06);
        timeline.to(glint, { opacity: 0, duration: 0.40 }, 1.14);
        timeline.to(radiance, { opacity: 1, duration: 1.7, ease: 'power2.out' }, 0.3);
        timeline.to(sheen, { rotation: 30, opacity: 0.84, duration: 1.7, ease: 'power2.out' }, 0.3);
        timeline.fromTo(wave, { scale: 0.45, opacity: 0.54 },
          { scale: 2.9, opacity: 0, duration: 1.6, ease: 'power3.out' }, 0.4);
      }
    },
    show: reveal,
    pause() { timeline?.pause(); },
    resume() { timeline?.resume(); },
    dispose() {
      timeline?.kill();
      svg.remove();
    },
  };
}
