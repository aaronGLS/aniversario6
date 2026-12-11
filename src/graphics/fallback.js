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

// A closed silk band and a finer, open return stroke share the same pearl.
/** @param {number} latitude @param {boolean} [returning] */
function fold(latitude, returning = false) {
  const points = [];
  for (let step = 0; step <= 160; step++) {
    const t = step / 160;
    const a = returning ? -0.76 * Math.PI + 1.75 * Math.PI * t : 2 * Math.PI * t;
    const width = returning ? 23 * Math.sin(Math.PI * t) ** 0.8 : 44 + 17 * Math.sin(a - 0.8);
    const twist = 2 * a + 0.65 * Math.sin(a + 0.4);
    const spread = latitude * width;
    const x = (returning ? 236 : 188) * Math.cos(a) + 24 * Math.sin(2 * a)
      + spread * Math.cos(a) * Math.cos(twist);
    const y = (returning ? 87 : 142) * Math.sin(a) + 29 * Math.sin(2 * a - 0.6)
      + spread * (Math.sin(a) * Math.cos(twist) + 0.85 * Math.sin(twist));
    points.push(`${(middle + x).toFixed(2)} ${(middle + y + (returning ? 0.44 : -0.40) * x).toFixed(2)}`);
  }
  return 'M' + points.join('L') + (returning ? '' : 'Z');
}

/** @param {SVGDefsElement} defs */
function createAtmosphere(defs) {
  const lavender = 'var(--lavanda)';
  const rose = 'var(--rosa)';
  const ivory = 'var(--marfil)';
  const gold = 'var(--calido)';
  const haze = gradient(defs, 'radialGradient', 'niebla', [
    ['0%', lavender, 0.23], ['40%', lavender, 0.115], ['74%', rose, 0.036], ['100%', lavender, 0],
  ]);
  const reflection = gradient(defs, 'radialGradient', 'reflejo', [
    ['0%', gold, 0.16], ['44%', rose, 0.065], ['100%', rose, 0],
  ]);
  const thread = gradient(defs, 'linearGradient', 'hebras', [
    ['0%', lavender, 0.45], ['16%', lavender, 0.98], ['32%', ivory, 0.96],
    ['46%', rose, 0.38], ['65%', rose, 0.85], ['82%', gold, 1], ['100%', rose, 0.6],
  ], { x1: '0%', y1: '20%', x2: '100%', y2: '80%' });
  const atmosphere = svgNode('g');
  atmosphere.append(
    svgNode('ellipse', { cx: 333, cy: 325, rx: 314, ry: 267, fill: haze }),
    svgNode('ellipse', { cx: 414, cy: 424, rx: 213, ry: 160, fill: reflection }),
  );

  const strands = svgNode('g', { fill: 'none', stroke: thread });
  const lines = Array.from({ length: 37 }, (_, index) => fold(index / 18 - 1));
  const edges = [lines[0], lines[36]];
  const satin = gradient(defs, 'linearGradient', 'nacar-del-velo', [
    ['0%', '#665787', 0.84], ['22%', '#afa3db', 0.82], ['36%', '#eee4e7', 0.94],
    ['54%', '#956a94', 0.72], ['76%', '#e5a9bd', 0.9], ['94%', '#f6d8a8', 0.90],
  ], { gradientUnits: 'userSpaceOnUse', x1: '135', y1: '245', x2: '573', y2: '469' });
  strands.append(svgNode('path', { d: edges.join(''), fill: satin, stroke: 'none', 'fill-rule': 'evenodd', opacity: 0.33 }));
  const lustre = [0.12, 0.20, 0.36, 0.23, 0.09, 0.03];
  lustre.forEach((opacity, i) => {
    strands.append(svgNode('path', { d: lines[i * 6] + lines[(i + 1) * 6], fill: satin, stroke: 'none',
      'fill-rule': 'evenodd', opacity }));
  });
  for (let index = 0; index <= 36; index++) {
    const v = index / 18 - 1;
    const edge = Math.abs(v) === 1;
    strands.append(svgNode('path', {
      d: lines[index],
      'stroke-width': edge ? 1.45 : 1,
      opacity: edge ? 0.96 : 0.27 + 0.31 * v * v,
    }));
  }

  const returnInk = gradient(defs, 'linearGradient', 'seda-rosa', [
    ['0%', gold, 0], ['13%', gold, 0.28], ['29%', gold, 0.83], ['42%', rose, 0.92],
    ['62%', ivory, 0.74], ['78%', lavender, 0.63], ['100%', lavender, 0.04],
  ], { gradientUnits: 'userSpaceOnUse', x1: '131', y1: '289', x2: '615', y2: '418' });
  const counterfold = svgNode('g', { fill: 'none', stroke: returnInk });
  for (let i = 0; i <= 16; i++) {
    counterfold.append(svgNode('path', { d: fold(i / 8 - 1, true), 'stroke-linecap': 'round',
      'stroke-width': i % 8 === 0 ? 1.6 : 0.85, opacity: i % 8 === 0 ? 0.94 : 0.62 }));
  }
  const sheen = svgNode('g', { fill: 'none', stroke: thread });
  sheen.append(svgNode('circle', { cx: middle, cy: middle, r: 249, stroke: gold, opacity: 0.55,
    'stroke-dasharray': '147 64 245 68 194 46 154 31 110 135 88 282', 'stroke-width': 0.88 }));
  // Six small groups of graduation marks around the foil impression.
  for (let i = 0; i < 6; i++) {
    sheen.append(svgNode('path', { d: 'M354 113v5 M360 106v14 M366 113v5',
      transform: `rotate(${i * 60 + 12} 360 360)`, stroke: gold, 'stroke-width': 1.2 }));
  }
  const glint = svgNode('path', { d: edges[1], pathLength: 1, fill: 'none', stroke: ivory,
    'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-dasharray': '0.075 1', opacity: 0 });
  strands.append(glint);

  const dust = svgNode('g');
  const angleStep = Math.PI * (3 - Math.sqrt(5));
  for (let index = 0; index < 52; index++) {
    const angle = index * angleStep;
    const radius = 116 + (index * 43 % 191);
    const x = middle + Math.cos(angle) * radius;
    const y = middle + Math.sin(angle) * radius * 0.81 - (x - middle) * 0.21;
    const lit = index % 11 === 0;
    dust.append(svgNode('circle', {
      cx: x, cy: y, r: lit ? 1.55 : 0.43 + (index % 5) * 0.13,
      fill: lit ? gold : lavender,
      opacity: lit ? 0.73 : 0.19 + (index % 7) * 0.055,
    }));
  }
  for (const [x, y, size] of [[182, 298, 7], [538, 227, 6], [557, 487, 7.5], [250, 538, 4.5]]) {
    dust.append(svgNode('path', {
      d: `M ${x - size} ${y} h ${size * 2} M ${x} ${y - size} v ${size * 2}`,
      stroke: ivory, 'stroke-width': 0.7, opacity: 0.56,
    }));
    dust.append(svgNode('circle', { cx: x, cy: y, r: 1.45, fill: ivory, opacity: 0.75 }));
  }
  atmosphere.append(sheen, dust, counterfold, strands);
  return { atmosphere, sheen, strands, counterfold, glint };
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
    ['0%', ivory, 1], ['30%', ivory, 1], ['67%', gold, 1], ['90%', rose, 1], ['100%', lavender, 1],
  ], { cx: '39%', cy: '32%', r: '78%' });
  const flare = gradient(defs, 'radialGradient', 'destello', [
    ['0%', ivory, 1], ['38%', gold, 0.62], ['76%', gold, 0.16], ['100%', gold, 0],
  ]);
  const core = svgNode('g');
  core.append(
    svgNode('circle', { cx: middle, cy: middle, r: 178, fill: halo }),
    svgNode('circle', { cx: middle, cy: middle, r: 43, fill: 'none', stroke: gold,
      'stroke-width': 0.85, 'stroke-dasharray': '76 15 33 146', transform: 'rotate(-26 360 360)', opacity: 0.66 }),
    svgNode('path', {
      d: 'M 360 278 Q 362 351 367 354 Q 376 358 456 360 Q 376 361 367 366 Q 362 369 360 442 Q 358 369 353 366 Q 344 362 264 360 Q 344 359 353 354 Q 358 351 360 278 Z',
      fill: flare,
    }),
    svgNode('circle', { cx: middle, cy: middle, r: 18, fill: pearl }),
    svgNode('circle', { cx: 354, cy: 354, r: 5.5, fill: ivory, opacity: 0.76 }),
  );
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
  gsap.set(core, { scale: 0.72 });
  gsap.set([strands, counterfold, sheen], { svgOrigin: '360 360' });
  gsap.set(sheen, { opacity: 0.48 });

  /** @type {gsap.core.Timeline | null} */
  let timeline = null;
  const unfolded = { rotation: -22, scaleX: 1.04, scaleY: 0.58, opacity: 0.64 };
  const released = { rotation: 27, scaleX: 0.93, scaleY: 0.68, opacity: 0.38 };
  function reveal() {
    gsap.set(core, { scale: 1.12 });
    gsap.set(strands, unfolded);
    gsap.set(counterfold, released);
    gsap.set(sheen, { rotation: 12, opacity: 0.31 });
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
        timeline.to(core, { scale: 1.12, duration: 2, ease: 'power2.inOut' });
        timeline.to(strands, { ...unfolded, duration: 2, ease: 'power2.inOut' }, 0);
        timeline.to(counterfold, { ...released, duration: 1.7, ease: 'sine.inOut' }, 0.15);
        timeline.fromTo(glint, { attr: { 'stroke-dashoffset': 0.17 }, opacity: 0 },
          { attr: { 'stroke-dashoffset': -0.80 }, duration: 1.65, ease: 'sine.inOut' }, 0);
        timeline.to(glint, { opacity: 0.96, duration: 0.32 }, 0.06);
        timeline.to(glint, { opacity: 0, duration: 0.40 }, 1.14);
        timeline.to(radiance, { opacity: 1, duration: 1.7, ease: 'power2.out' }, 0.3);
        timeline.to(sheen, { rotation: 12, opacity: 0.31, duration: 1.7, ease: 'power2.out' }, 0.3);
        timeline.fromTo(wave, { scale: 0.45, opacity: 0.54 },
          { scale: 2.9, opacity: 0, duration: 2, ease: 'power3.out' }, 0);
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
