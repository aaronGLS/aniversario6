import { camera, palette } from '../config/visual.js';
import {
  accentPoint, coreRadius, dustPoint, envelopeStrands, filamentPoint, fitSculpture, frontPose, petalAngle, petalGleam, petalGrowth, petalOpening, petalPoint,
  mix, petalRibs, radians, reframed, ringPoint, rotateZ, seededRandom, signaturePoint, tau,
} from './shape.js';

/** @typedef {import('./shape.js').Sculpture} Sculpture */
/** @typedef {ReturnType<typeof fitSculpture>['project']} Project */

/**
 * @template {keyof SVGElementTagNameMap} T
 * @param {T} name @param {Record<string, string | number>} [attributes]
 */
export function svg(name, attributes = {}) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  setAttributes(node, attributes);
  return node;
}

/** @param {Element} node @param {Record<string, string | number>} attributes */
function setAttributes(node, attributes) {
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
}

/** @param {{x: number, y: number}[]} points @param {boolean} [closed] */
export function pathData(points, closed = false) {
  if (!points.length) return '';
  return 'M' + points.map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L') + (closed ? 'Z' : '');
}

/** @param {SVGDefsElement} defs @param {string} id @param {[string, string, number][]} stops @param {boolean} [linear] @param {Record<string,string>} [attributes] */
function gradient(defs, id, stops, linear = false, attributes = {}) {
  const paint = svg(linear ? 'linearGradient' : 'radialGradient', { id, ...attributes });
  if (linear) setAttributes(paint, { x1: '15%', y1: '18%', x2: '85%', y2: '82%' });
  for (const [offset, color, opacity] of stops) paint.append(svg('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }));
  defs.append(paint);
  return `url(#${id})`;
}

/** @param {number} i @param {Sculpture} snapshot @param {Project} project */
function petalOutline(i, snapshot, project) {
  const steps = 24;
  const opening = petalOpening(snapshot.opening, i);
  const angle = petalAngle(i, opening);
  const growth = petalGrowth(snapshot.growth, i);
  const top = Array.from({ length: steps + 1 }, (_, step) => project(rotateZ(petalPoint(step / steps, 1, opening, growth), angle)));
  const bottom = Array.from({ length: steps - 1 }, (_, step) => project(rotateZ(petalPoint((steps - 1 - step) / steps, -1, opening, growth), angle)));
  return pathData([...top, ...bottom], true);
}

// The surface is linear in opening. Sample its two endpoints once, as in WebGL.
function prepareRibs() {
  return petalRibs.map((rib) => rib.map(({ u, v }) => ({
    closed: petalPoint(u, v, 0), open: petalPoint(u, v, 1),
  })));
}

/** @param {Sculpture} initial @param {string} id */
export function createSvgSculpture(initial, id) {
  const element = svg('svg', { focusable: 'false', width: '100%', height: '100%' });
  const defs = svg('defs');
  const mist = gradient(defs, `${id}-niebla`, [['0%', palette.lavender, 0.16], ['45%', palette.rose, 0.04], ['100%', palette.lavender, 0]]);
  const glow = gradient(defs, `${id}-halo`, [['0%', palette.ivory, 0.8], ['24%', palette.gold, 0.32], ['52%', palette.rose, 0.085], ['100%', palette.lavender, 0]]);
  const glowStops = [...defs.querySelectorAll(`#${id}-halo stop`)];
  const pearl = gradient(defs, `${id}-nucleo`, [['0%', '#fffdf5', 1], ['44%', palette.gold, 1], ['84%', '#c07a74', 1], ['100%', '#ffdfaa', 1]],
    false, { cx: '32%', cy: '26%', r: '80%' });
  const nacreId = `${id}-nacar`;
  gradient(defs, nacreId, [['0%', '#fff0c9', 1], ['11%', '#aa899e', 1], ['33%', '#e4b4c5', 1], ['49%', '#fff0da', 1], ['58%', '#f7e4ec', 1], ['72%', '#a18db4', 1], ['91%', '#ddd2ed', 1], ['100%', '#ffefd8', 1]], true);
  const vein = gradient(defs, `${id}-veta`, [['0%', '#6c4459', 0.48], ['48%', '#fff6cd', 0.76], ['100%', '#d98b92', 0.24]], true);
  const atmosphere = svg('ellipse', { fill: mist });
  const field = svg('g');
  const random = seededRandom(initial.seed);
  const dust = Array.from({ length: 80 }, (_, index) => {
    const point = dustPoint(index / 80, random);
    const marker = svg('circle', { r: 0.45 + random() ** 4 * 1.4, fill: index % 3 === 0 ? palette.gold : palette.lavender });
    const opacity = 0.2 + 0.46 * random();
    field.append(marker);
    return { point, marker, opacity, near: index < 24 };
  });

  const signature = svg('path', { fill: 'none', stroke: palette.gold, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'data-firma': '', pathLength: 1 });
  const lace = svg('g', { fill: 'none' });
  for (const [index, tint] of [palette.lavender, palette.gold].entries()) {
    const paths = envelopeStrands.slice(index * 12, (index + 1) * 12).filter((_, i) => i % 2 === 0);
    lace.append(svg('path', { stroke: tint, 'stroke-width': 0.007,
      d: paths.map((line) => pathData(line.filter((_, i) => i % 2 === 0).map(({ x, y, z }) => ({
        x: x * (1 + z * 0.16), y: -y * (1 + z * 0.16),
      })))).join(' ') }));
  }
  const petals = Array.from({ length: 6 }, (_, index) => {
    const paint = svg('linearGradient', { id: `${nacreId}-${index}`, href: '#' + nacreId, gradientUnits: 'userSpaceOnUse' });
    defs.append(paint);
    return {
      paint,
      outer: svg('path', { fill: `url(#${paint.id})`, 'data-petalo': '', stroke: palette.gold, 'stroke-width': 1.1 }),
      detail: svg('path', { fill: 'none', stroke: vein, 'stroke-width': 1 }),
      tip: svg('circle', { fill: palette.gold, opacity: 0.9 }),
      gleam: svg('path', { fill: palette.gold, d: 'M-1 0Q-.11-.07 0-1Q.08-.08 1 0Q.08.08 0 1Q-.08.08-1 0Z' }),
    };
  });
  const threads = [palette.lavender, palette.rose].map((color) => svg('path', { fill: 'none', stroke: color, 'stroke-linecap': 'round', pathLength: 1 }));
  const loops = [palette.gold, palette.lavender, palette.rose].map((color) => svg('path', { fill: 'none', stroke: color, pathLength: 1, 'data-anillo': '' }));
  const coreGlow = svg('circle', { fill: glow });
  const core = svg('circle', { fill: pearl });
  const setting = svg('g', { fill: 'none', stroke: palette.gold });
  setting.append(svg('circle', { r: 1.1, 'stroke-width': 0.05 }),
    svg('circle', { r: 1.43, 'stroke-width': 0.16, 'stroke-linecap': 'round', 'stroke-dasharray': '0.01 0.739' }));
  element.append(defs, atmosphere, field, lace, signature, ...petals.flatMap(({ outer, detail }) => [outer, detail]), ...loops, ...threads, coreGlow, core,
    setting,
    ...petals.flatMap(({ tip, gleam }) => [tip, gleam]));
  let value = initial;
  let width = 1;
  let height = 1;
  let projection = fitSculpture(width, height, initial.pose).project;
  let scale = 1;
  let audioLight = 0;
  let center = { x: 0, y: 0 };
  /** @type {Sculpture['drawing'] | undefined} */
  let lastDrawing;
  /** @type {Sculpture['ringOffsetsDeg'] | undefined} */
  let lastAngles;
  let lastOpening = -1;
  let lastGrowth = -1;
  let lastLights = -1;
  let lastTravel = -1;
  let lastEnvelope = -1;
  let lastSwing = Number.NaN;
  const particle = { x: 0, y: 0, z: 0 };
  const pixel = { x: 0, y: 0 };
  /** @type {ReturnType<typeof prepareRibs> | undefined} */
  let ribs;

  /** @param {number} angle @param {number} opening @param {number} growth */
  function veinPath(angle, opening, growth) {
    ribs ??= prepareRibs();
    const cos = Math.cos(angle) * growth;
    const sin = Math.sin(angle) * growth;
    let path = '';
    for (const rib of ribs) {
      let command = 'M';
      for (const { closed, open } of rib) {
        const x = mix(closed.x, open.x, opening);
        const y = mix(closed.y, open.y, opening);
        particle.x = x * cos - y * sin;
        particle.y = x * sin + y * cos;
        particle.z = mix(closed.z, open.z, opening) * growth;
        projection(particle, pixel);
        path += command + pixel.x.toFixed(2) + ' ' + pixel.y.toFixed(2);
        command = 'L';
      }
    }
    return path;
  }

  /** @param {number} progress */
  function positionDust(progress) {
    const curve = (1 - progress) * 2.3;
    const cos = Math.cos(curve);
    const sin = Math.sin(curve);
    const radius = 0.14 + 0.86 * progress;
    for (const { point, marker, opacity, near } of dust) {
      const { x, y, z } = point;
      if (near) {
        particle.x = radius * (x * cos - z * sin);
        particle.y = radius * y;
        particle.z = radius * (x * sin + z * cos);
      }
      projection(near ? particle : point, pixel);
      marker.setAttribute('cx', String(pixel.x));
      marker.setAttribute('cy', String(pixel.y));
      marker.setAttribute('opacity', String(opacity * (near ? progress : 0.54 + 0.46 * progress)));
    }
  }

  function update() {
    const pose = value.pose ?? frontPose;
    if (pose.envelope !== lastEnvelope) {
      positionDust(pose.envelope);
      lastEnvelope = pose.envelope;
    }
    lightCore();
    signature.setAttribute('opacity', String(pose.signature));
    signature.setAttribute('stroke-dasharray', `${pose.inkLength} 2`);
    setAttributes(lace, {
      transform: `translate(${center.x} ${center.y}) rotate(${(1 - pose.envelope) * -80 - pose.yaw * 0.24}) scale(${scale * (0.22 + 0.78 * pose.envelope)})`,
      opacity: pose.envelope * (0.64 - 0.28 * pose.threads - 0.29 * value.growth),
    });
    if (value.drawing !== lastDrawing || pose.signatureTravel !== lastTravel) {
      const ink = value.drawing?.points.map((point) => projection(signaturePoint(point, pose.signatureTravel))) ?? [];
      if (ink.length === 1) ink.push({ x: ink[0].x + scale * 0.014, y: ink[0].y });
      setAttributes(signature, { d: pathData(ink), 'stroke-width': Math.max(1.7, scale * 0.023) });
      lastDrawing = value.drawing;
      lastTravel = pose.signatureTravel;
    }
    for (const [index, line] of threads.entries()) {
      if (pose.threadSwing !== lastSwing) {
        const points = Array.from({ length: 97 }, (_, step) => projection(
          rotateZ(filamentPoint(index === 0 ? step / 96 : 1 - step / 96, index), pose.threadSwing)));
        setAttributes(line, { d: pathData(points), 'stroke-width': Math.max(1, scale * 0.021) });
      }
      setAttributes(line, { opacity: pose.threads > 0 ? 1 : 0, 'stroke-dasharray': `${pose.threads} 1` });
    }
    lastSwing = pose.threadSwing;
    for (const loop of loops) {
      setAttributes(loop, { opacity: pose.loops > 0 ? 0.72 + pose.shimmer * 0.26 : 0, 'stroke-dasharray': `${pose.loops} 1` });
    }
    if (value.ringOffsetsDeg !== lastAngles) {
      for (const [index, loop] of loops.entries()) {
        const points = Array.from({ length: 96 }, (_, step) => projection(ringPoint(index, value.ringOffsetsDeg[index], step * tau / 96)));
        setAttributes(loop, { d: pathData(points, true), 'stroke-width': Math.max(0.75, scale * 0.015) });
      }
      lastAngles = value.ringOffsetsDeg;
    }
    if (value.opening === lastOpening && value.growth === lastGrowth && pose.lights === lastLights) return;
    const changedPetals = value.opening !== lastOpening || value.growth !== lastGrowth;
    lastOpening = value.opening;
    lastGrowth = value.growth;
    lastLights = pose.lights;
    for (const [i, { paint, outer, detail, tip, gleam }] of petals.entries()) {
      const opening = petalOpening(value.opening, i);
      if (changedPetals) {
        const growth = petalGrowth(value.growth, i);
        outer.setAttribute('d', value.growth ? petalOutline(i, value, projection) : '');
        const angle = petalAngle(i, opening);
        if (growth > 0) {
          const edge = projection(rotateZ(petalPoint(0.55, -1, opening, growth), angle));
          const lip = projection(rotateZ(petalPoint(0.64, 1, opening, growth), angle));
          setAttributes(paint, { x1: edge.x, y1: edge.y, x2: lip.x, y2: lip.y });
        }
        detail.setAttribute('d', growth > 0 ? veinPath(angle, opening, growth) : '');
      }
      const end = projection(accentPoint(i, opening, value.growth, pose));
      setAttributes(tip, { cx: end.x, cy: end.y, r: Math.max(0.85, scale * 0.019), opacity: pose.lights && value.growth ? 0.9 : 0 });
      const highlight = petalGleam(i, opening, value.growth, pose);
      const star = projection(highlight.point);
      setAttributes(gleam, { transform: `translate(${star.x} ${star.y}) scale(${2 + highlight.strength * 9})`,
        opacity: pose.lights && value.growth ? highlight.strength : 0 });
    }
  }

  function lightCore() {
    const shimmer = value.pose?.shimmer ?? 0;
    coreGlow.setAttribute('opacity', String(Math.min(1, 0.78 + value.growth * 0.22 + shimmer * 0.23)));
    core.setAttribute('r', String(scale * coreRadius * (1 + 0.04 * audioLight)));
  }

  /** @param {ReturnType<typeof fitSculpture>} [fit] */
  function frame(fit = fitSculpture(width, height, value.pose)) {
    projection = fit.project;
    center = projection({ x: 0, y: 0, z: 0 });
    scale = height / (2 * Math.tan(camera.fov * radians / 2) * fit.distance);
    setAttributes(atmosphere, { cx: center.x, cy: center.y, rx: 2.25 * scale, ry: 1.48 * scale });
    setAttributes(coreGlow, { cx: center.x, cy: center.y, r: scale * 0.7 });
    setAttributes(core, { cx: center.x, cy: center.y });
    setting.setAttribute('transform', `translate(${center.x} ${center.y}) scale(${scale * coreRadius})`);
    lastDrawing = undefined;
    lastAngles = undefined;
    lastOpening = -1;
    lastEnvelope = -1;
    lastSwing = Number.NaN;
  }

  return {
    element,
    /** @param {number} light */
    setAudioLight(light) {
      if (audioLight === light) return;
      audioLight = light;
      const brightness = 1 + 0.2 * light;
      glowStops[0].setAttribute('stop-opacity', String(0.8 * brightness));
      glowStops[1].setAttribute('stop-opacity', String(0.32 * brightness));
      lightCore();
    },
    /** @param {Sculpture} next @param {ReturnType<typeof fitSculpture>} [fit] */
    apply(next, fit) {
      const moved = reframed(value.pose ?? frontPose, next.pose ?? frontPose);
      value = next;
      if (moved) frame(fit);
      update();
    },
    /** @param {number} w @param {number} h */
    resize(w, h) {
      if (width === w && height === h && element.hasAttribute('viewBox')) return;
      width = w;
      height = h;
      element.setAttribute('viewBox', `0 0 ${width} ${height}`);
      frame();
      update();
    },
  };
}
