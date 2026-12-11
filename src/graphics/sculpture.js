import * as THREE from 'three';
import { material, palette, profiles } from '../config/visual.js';
import {
  accentPoint, coreRadius, dustPoint, envelopeRadius, envelopeStrands, filamentPoint, frontPose, inkPlane, petalAngle, petalGleam, petalGrowth, petalOpening,
  petalPoint, petalRibs, radians, rings, ringTube, seededRandom, signaturePlane, signaturePoint, tau,
} from './shape.js';

/** @typedef {import('./shape.js').Sculpture} Sculpture */
/** @typedef {import('../config/visual.js').Profile} Profile */

/** @param {number} length @param {number} width @param {number} opening */
function petalGeometry(length, width, opening) {
  const positions = [];
  const colors = [];
  const uv = [];
  const indices = [];
  const pearl = new THREE.Color(palette.ivory);
  const hues = [new THREE.Color('#9b80f2'), new THREE.Color('#ff8eb1')];
  const color = new THREE.Color();
  for (let row = 0; row <= length; row++) {
    const u = row / length;
    for (let col = 0; col <= width; col++) {
      const v = 2 * col / width - 1;
      const point = petalPoint(u, v, opening);
      positions.push(point.x, point.y, point.z);
      uv.push(u, (v + 1) / 2);
      color.copy(pearl).lerp(hues[v < 0 ? 0 : 1], 0.12 + 0.73 * Math.abs(v) ** 0.68);
      const ribs = 0.5 + 0.5 * Math.cos((v + 0.23 * Math.sin(u * Math.PI)) * Math.PI * 3.2);
      const ridge = Math.exp(-16 * (v + 0.12) ** 2);
      color.multiplyScalar(0.24 + 0.39 * u + 0.34 * ribs + 0.31 * ridge + 0.23 * Math.abs(v) ** 4);
      colors.push(color.r, color.g, color.b);
      if (row === length || col === width) continue;
      const a = row * (width + 1) + col;
      const b = a + width + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// One UV-space engraving is shared by the six petals through both morph poses.
function etchNacre() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = 'black';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const foil = ctx.createLinearGradient(0, 0, canvas.width, 0);
  foil.addColorStop(0, '#c05b41');
  foil.addColorStop(0.23, '#ffdfae');
  foil.addColorStop(0.42, '#965240');
  foil.addColorStop(0.78, '#ffe4ba');
  foil.addColorStop(1, '#fff6ea');
  ctx.strokeStyle = foil;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [i, rib] of petalRibs.entries()) {
    ctx.beginPath();
    for (const { u, v } of rib) ctx.lineTo(u * canvas.width, (1 - v) * canvas.height / 2);
    ctx.lineWidth = i === 6 ? 3 : 1.55;
    ctx.globalAlpha = i === 6 ? 0.86 : 0.47;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = 5;
  ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);
  ctx.lineWidth = 2.2;
  ctx.setLineDash([1, 9]);
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
  const random = seededRandom('auriana');
  ctx.fillStyle = foil;
  for (let i = 0; i < 165; i++) {
    const x = 34 + 436 * random();
    const rim = random() ** 2 * 98 + 16;
    const y = i % 2 === 0 ? rim : canvas.height - rim;
    ctx.beginPath();
    ctx.arc(x, y, 0.7 + random() ** 4 * 2.5, 0, 2 * Math.PI);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function pearlTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const base = ctx.createLinearGradient(0, 0, 0, canvas.height);
  base.addColorStop(0, '#f8ede0');
  base.addColorStop(0.45, '#ead9bf');
  base.addColorStop(0.76, '#c5a2ab');
  base.addColorStop(1, '#ab91af');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Periodic bands meet across the UV seam of the pearl.
  for (let i = 0; i < 28; i++) {
    ctx.beginPath();
    for (let x = 0; x <= canvas.width; x += 2) {
      const a = 2 * Math.PI * x / canvas.width;
      const y = 14 + i * 6 + 15 * Math.sin(a + i * 0.10) + 7 * Math.sin(3 * a - i * 0.14);
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 4 === 0 ? 'rgba(100,64,99,.31)' : 'rgba(255,249,225,.56)';
    ctx.lineWidth = i % 4 === 0 ? 1.7 : 0.9;
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function engravedEnvelope() {
  const positions = [];
  const colors = [];
  const gold = new THREE.Color(palette.gold);
  const lavender = new THREE.Color(palette.lavender);
  const ink = new THREE.Color();
  for (const [index, line] of envelopeStrands.entries()) {
    for (let i = 1; i < line.length; i++) {
      for (const point of [line[i - 1], line[i]]) {
        positions.push(point.x, point.y, point.z);
        // Clear a soft aperture around the pearl without cutting the curves.
        const aperture = THREE.MathUtils.smoothstep(Math.hypot(point.x, point.y), coreRadius * 0.68, coreRadius * 1.7);
        ink.copy(lavender).lerp(gold, index / (envelopeStrands.length - 1))
          .multiplyScalar((0.43 + 0.46 * (point.z / envelopeRadius + 1)) * aperture);
        colors.push(ink.r, ink.g, ink.b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending });
  return new THREE.LineSegments(geometry, material);
}

/** @extends {THREE.Curve<THREE.Vector3>} */
class FilamentCurve extends THREE.Curve {
  /** @param {number} index */
  constructor(index) {
    super();
    this.index = index;
  }

  /** @param {number} t */
  getPoint(t, target = new THREE.Vector3()) {
    const point = filamentPoint(this.index === 0 ? t : 1 - t, this.index);
    return target.set(point.x, point.y, point.z);
  }
}

/** @param {number} index @param {number} segments */
function filamentGeometry(index, segments) {
  const curve = new FilamentCurve(index);
  const geometry = new THREE.TubeGeometry(curve, segments, 0.012, 6, false);
  const positions = geometry.getAttribute('position');
  const center = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  for (let row = 0; row <= segments; row++) {
    const t = row / segments;
    const taper = 0.04 + 0.96 * THREE.MathUtils.smoothstep(Math.min(t, 1 - t), 0, 0.17);
    if (taper >= 1) continue;
    curve.getPointAt(t, center);
    for (let column = 0; column <= 6; column++) {
      const i = row * 7 + column;
      vertex.fromBufferAttribute(positions, i).sub(center).multiplyScalar(taper).add(center);
      positions.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }
  }
  return geometry;
}

/** @param {string} seed @param {number} count */
function particleField(seed, count) {
  const random = seededRandom(seed);
  const positions = new Float32Array(count * 3);
  const qualities = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const { x, y, z } = dustPoint(i / count, random);
    positions.set([x, y, z], i * 3);
    qualities.set([random(), i < count * 0.30 ? 1 : 0], i * 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('quality', new THREE.BufferAttribute(qualities, 2));
  const shader = new THREE.ShaderMaterial({
    uniforms: { phase: { value: 0 }, swell: { value: 0 }, dpr: { value: 1 }, envelope: { value: 1 },
      rose: { value: new THREE.Color(palette.rose) }, lavender: { value: new THREE.Color(palette.lavender) } },
    vertexShader: `
      attribute vec2 quality;
      uniform float phase, swell;
      uniform float dpr;
      uniform float envelope;
      varying vec2 sparkle;
      varying float light;
      void main() {
        sparkle = quality;
        float turn = (0.18 * sin(phase) + (1.0 - envelope) * 2.3) * quality.y;
        float breeze = 0.048 * sin(phase + quality.x * 3.0) + 0.34 * swell;
        vec3 point = position;
        point.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * point.xz;
        point *= mix(1.0, 0.14 + 0.86 * envelope, quality.y);
        point.xy = mat2(cos(breeze), sin(breeze), -sin(breeze), cos(breeze)) * point.xy;
        point *= 1.0 + swell * (0.06 + 0.19 * quality.x);
        vec4 view = modelViewMatrix * vec4(point, 1.0);
        float depth = clamp(4.0 / -view.z, 0.6, 1.35);
        gl_PointSize = clamp(dpr * depth * (1.2 + pow(quality.x, 8.0) * (5.8 + swell * 5.0)), 1.0, 14.0);
        light = (0.74 + 0.26 * sin(phase * 2.0 + quality.x * 24.0) + 0.6 * swell) * mix(0.54 + 0.46 * envelope, envelope, quality.y);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform vec3 rose;
      uniform vec3 lavender;
      varying vec2 sparkle;
      varying float light;
      void main() {
        float r = length(gl_PointCoord * 2.0 - 1.0);
        float glow = 1.0 - smoothstep(0.10, 0.98, r);
        vec3 tint = mix(lavender, rose, sparkle.x);
        tint = mix(tint, vec3(1.6, 1.05, 0.54), smoothstep(0.87, 1.0, sparkle.x));
        gl_FragColor = vec4(tint, glow * light * (0.28 + 0.53 * pow(sparkle.x, 3.0) + 0.13 * sparkle.y));
      }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false,
  });
  return new THREE.Points(geometry, shader);
}

/** @param {number} size @param {string} color @param {number} opacity @param {boolean} [setting] */
function halo(size, color, opacity, setting = false) {
  const geometry = new THREE.PlaneGeometry(size, size);
  const shader = new THREE.ShaderMaterial({
    defines: setting ? { PEARL: 1 } : {},
    uniforms: { tint: { value: new THREE.Color(color) }, opacity: { value: opacity } },
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float opacity;
      varying vec2 coord;
      void main() {
        vec2 p = coord * 2.0 - 1.0;
        float r = length(p);
        float glow = exp(-6.5 * r) * (1.0 - smoothstep(0.55, 1.0, r));
        #ifdef PEARL
          float angle = atan(p.y, p.x);
          float aa = max(fwidth(r), 0.004);
          float bezel = 1.0 - smoothstep(0.002, 0.009 + aa, abs(r - 0.282));
          float rays = pow(abs(cos(angle * 6.0)), 18.0);
          float dew = length(vec2(r - 0.386, 0.39 * sin(angle * 6.0) / 6.0));
          float pearls = 1.0 - smoothstep(0.007, 0.019 + aa, dew);
          glow += (1.2 * bezel + 1.65 * pearls + 0.81 * rays * exp(-17.0 * abs(r - 0.32)));
        #endif
        gl_FragColor = vec4(tint, glow * opacity);
      }`,
    depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  return new THREE.Mesh(geometry, shader);
}

function signatureRibbon() {
  const geometry = new THREE.BufferGeometry();
  const vertices = new THREE.BufferAttribute(new Float32Array(128 * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const indices = [];
  for (let index = 0; index < 127; index++) {
    const a = index * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geometry.setAttribute('position', vertices);
  geometry.setIndex(indices);
  const lengths = new THREE.BufferAttribute(new Float32Array(128 * 2), 1).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('arcLength', lengths);
  const sides = Float32Array.from({ length: 256 }, (_, i) => i % 2 ? 1 : -1);
  geometry.setAttribute('edge', new THREE.BufferAttribute(sides, 1));
  const ink = new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(palette.gold).multiplyScalar(1.32) },
      reach: { value: 1 }, alpha: { value: 1 } },
    vertexShader: `
      attribute float arcLength, edge;
      varying float along, across;
      void main() {
        along = arcLength;
        across = edge;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float reach, alpha;
      varying float along, across;
      void main() {
        if (along > reach) discard;
        float pen = (1.0 - smoothstep(0.0, 0.075, reach - along)) * (1.0 - step(1.0, reach));
        float width = abs(across);
        float aa = min(0.5, fwidth(across) * 0.5);
        float line = 1.0 - smoothstep(0.34 - aa, 0.40 + aa, width);
        float light = line + 0.36 * exp(-3.0 * width) * (1.0 - width);
        gl_FragColor = vec4(tint * (1.0 + 2.4 * pen), min(1.0, light) * alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, ink);
  mesh.frustumCulled = false;
  return {
    mesh,
    /** @param {Sculpture['drawing']} drawing */
    apply(drawing) {
      const points = drawing?.points.map((point) => signaturePoint(point)) ?? [];
      if (points.length === 1) points.push({ ...points[0], x: points[0].x + 0.018 });
      let distance = 0;
      for (let i = 0; i < points.length; i++) {
        const point = points[i];
        const a = points[Math.max(0, i - 1)];
        const b = points[Math.min(points.length - 1, i + 1)];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const scale = Math.hypot(dx, dy) || 1;
        distance += Math.hypot(point.x - a.x, point.y - a.y);
        lengths.setX(2 * i, distance);
        lengths.setX(2 * i + 1, distance);
        const nx = dy * 0.029 / scale;
        const ny = dx * 0.029 / scale;
        vertices.setXYZ(2 * i, point.x - nx, point.y + ny, point.z);
        vertices.setXYZ(2 * i + 1, point.x + nx, point.y - ny, point.z);
      }
      for (let i = 0; i < points.length * 2; i++) lengths.setX(i, lengths.getX(i) / (distance || 1));
      lengths.needsUpdate = true;
      geometry.setDrawRange(0, Math.max(0, points.length - 1) * 6);
      vertices.needsUpdate = true;
    },
    /** @param {number} travel @param {number} opacity @param {number} reach */
    place(travel, opacity, reach) {
      const plane = inkPlane(travel);
      const scale = plane.side / signaturePlane.side;
      mesh.scale.setScalar(scale);
      mesh.position.set(plane.x - scale * signaturePlane.x, plane.y - scale * signaturePlane.y, plane.z - scale * signaturePlane.z);
      ink.uniforms.alpha.value = opacity;
      ink.uniforms.reach.value = reach;
      mesh.visible = opacity > 0;
    },
  };
}

function highlights() {
  const geometry = new THREE.BufferGeometry();
  const count = 6 + rings.length;
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const strengths = new THREE.BufferAttribute(new Float32Array(count), 1).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('strength', strengths);
  const material = new THREE.ShaderMaterial({
    uniforms: { dpr: { value: 1 } },
    vertexShader: `
      attribute float strength;
      varying float gain;
      uniform float dpr;
      void main() {
        gain = strength;
        gl_PointSize = dpr * (9.0 + 35.0 * strength);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying float gain;
      void main() {
        vec2 p = abs(gl_PointCoord * 2.0 - 1.0);
        float r = length(p);
        float rays = exp(-18.0 * min(p.x, p.y)) * (1.0 - smoothstep(0.0, 1.0, r));
        gl_FragColor = vec4(1.6, 1.08, 0.68, gain * (rays + 0.86 * exp(-5.0 * r)));
      }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, positions, strengths };
}

/** @param {Sculpture} snapshot @param {Profile} profile */
export function createSculpture(snapshot, profile) {
  const settings = profiles[profile];
  const object = new THREE.Group();
  const [longitudinal, transverse] = settings.petals;
  const closed = petalGeometry(longitudinal, transverse, 0);
  const open = petalGeometry(longitudinal, transverse, 1);
  closed.morphAttributes.position = [open.getAttribute('position')];
  closed.morphAttributes.normal = [open.getAttribute('normal')];
  open.dispose();
  const baseColor = new THREE.Color(palette.ivory).multiplyScalar(0.39);
  const nacreMap = etchNacre();
  const common = {
    vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.26, color: baseColor,
    emissive: nacreMap ? '#ffdfaf' : '#000000', emissiveIntensity: 1.15, emissiveMap: nacreMap,
  };
  const surfaces = { ...common,
    clearcoatRoughness: 0.25, iridescenceIOR: 1.25, ...material };
  const pearlescent = profile === 'light'
    ? new THREE.MeshStandardMaterial({ ...common, roughness: 0.38, metalness: 0.08 })
    : new THREE.MeshPhysicalMaterial(surfaces);
  const petalMeshes = Array.from({ length: 6 }, (_, index) => {
    const mesh = new THREE.Mesh(closed, pearlescent);
    mesh.rotation.z = petalAngle(index);
    object.add(mesh);
    return mesh;
  });

  const pearl = new THREE.Color(palette.gold);
  const pearlMap = pearlTexture();
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(coreRadius, 32, 18),
    new THREE.MeshStandardMaterial({ color: palette.gold, map: pearlMap, bumpMap: pearlMap, bumpScale: 0.008,
      emissive: palette.gold, emissiveIntensity: 0.14, roughness: 0.31, metalness: 0.22, envMapIntensity: 0.39 }),
  );
  const engraving = engravedEnvelope();
  const aura = halo(1.4, palette.gold, 0.42, true);
  aura.position.z = 0.18;
  const haze = halo(5.6, palette.lavender, 0.36);
  haze.position.z = -0.7;
  object.add(nucleus, engraving, aura, haze);

  const threads = [palette.lavender, palette.rose].map((color, index) => {
    const geometry = filamentGeometry(index, settings.segments);
    const light = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.10, metalness: 0.36, roughness: 0.40 });
    const strand = new THREE.Mesh(geometry, light);
    object.add(strand);
    return strand;
  });

  const mounts = rings.map(({ radius, rotation }, index) => {
    const base = new THREE.Group();
    base.rotation.set(rotation[0] * radians, rotation[1] * radians, rotation[2] * radians, 'XYZ');
    const color = [palette.gold, palette.lavender, palette.rose][index];
    const metal = new THREE.MeshStandardMaterial({ color, vertexColors: true,
      emissive: color, emissiveIntensity: 0.065, roughness: 0.28, metalness: 0.55, envMapIntensity: 0.52 });
    const geometry = new THREE.TorusGeometry(radius, ringTube, 8, settings.segments);
    // Group the eight faces of each cross section together for the reveal.
    const faces = [];
    const stride = settings.segments + 1;
    for (let along = 0; along < settings.segments; along++) {
      for (let around = 0; around < 8; around++) {
        const a = around * stride + along;
        const b = a + stride;
        faces.push(b, a, b + 1, a, a + 1, b + 1);
      }
    }
    geometry.setIndex(faces);
    const tint = new THREE.Color();
    const colors = [];
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      const angle = uv.getX(i) * Math.PI * 2;
      const shine = (0.5 + 0.5 * Math.cos(3 * angle + index)) ** 4;
      const rim = 0.64 + 0.36 * Math.cos(uv.getY(i) * Math.PI * 2);
      tint.setRGB(1, 0.95, 0.9).multiplyScalar((0.22 + 0.93 * shine) * rim);
      colors.push(tint.r, tint.g, tint.b);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(geometry, metal);
    base.add(ring);
    object.add(base);
    return ring;
  });

  const accents = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.021, 12, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(palette.gold).multiplyScalar(1.65) }), 6,
  );
  const anchor = new THREE.Matrix4();
  // The six illuminated tips always share the framing of the flower.
  accents.frustumCulled = false;
  const particles = particleField(snapshot.seed, settings.particles - 6 - rings.length);
  const signature = signatureRibbon();
  const gleams = highlights();
  const reflection = new THREE.Vector3();
  object.add(accents, particles, signature.mesh, gleams.points);
  /** @type {Sculpture['drawing'] | undefined} */
  let lastDrawing;
  let lastGrowth = -1;
  let lastOpening = -1;
  let lastLights = -1;
  let ringOrigin = 0;
  /** @type {typeof frontPose | null} */
  let lastPose = null;

  return {
    object,
    /** @param {Sculpture} value */
    apply(value) {
      const pose = value.pose ?? frontPose;
      object.rotation.set(pose.pitch * radians, pose.yaw * radians, 0, 'YXZ');
      if (value.drawing !== lastDrawing) signature.apply(value.drawing);
      lastDrawing = value.drawing;
      signature.place(pose.signatureTravel, value.drawing ? pose.signature : 0, pose.inkLength);
      engraving.visible = pose.envelope > 0;
      engraving.scale.setScalar(0.22 + 0.78 * pose.envelope);
      engraving.rotation.z = (1 - pose.envelope) * 1.4;
      engraving.material.opacity = pose.envelope * (0.31 - 0.11 * pose.threads - 0.09 * pose.loops - 0.095 * value.growth);
      for (const [index, ring] of mounts.entries()) {
        ring.rotation.z = value.ringOffsetsDeg[index] * radians;
        ring.visible = pose.loops > 0;
        if (pose.loops !== lastPose?.loops) ring.geometry.setDrawRange(0, Math.ceil(settings.segments * pose.loops) * 48);
        ring.material.emissiveIntensity = 0.065 + pose.shimmer * 0.18;
      }
      for (const strand of threads) {
        strand.rotation.z = pose.threadSwing;
        if (pose.threads !== lastPose?.threads) {
          strand.visible = pose.threads > 0;
          strand.geometry.setDrawRange(0, Math.ceil(settings.segments * pose.threads) * 36);
        }
      }
      particles.material.uniforms.envelope.value = pose.envelope;
      particles.material.uniforms.swell.value = pose.shimmer;
      pearlescent.emissiveIntensity = 1.12 + 0.86 * pose.shimmer;
      nucleus.material.color.copy(pearl).multiplyScalar(0.42 + 0.13 * value.growth);
      nucleus.material.emissiveIntensity = 0.044 + 0.07 * value.growth + 0.16 * pose.shimmer;
      lastPose = pose;
      gleams.points.visible = pose.loops > 0 || (pose.lights > 0 && value.growth > 0);
      if (value.growth === lastGrowth && value.opening === lastOpening && pose.lights === lastLights) return;
      lastGrowth = value.growth;
      lastOpening = value.opening;
      lastLights = pose.lights;
      accents.visible = pose.lights > 0 && value.growth > 0;
      for (const [index, petal] of petalMeshes.entries()) {
        const opening = petalOpening(value.opening, index);
        petal.rotation.z = petalAngle(index, opening);
        petal.visible = value.growth > 0;
        petal.scale.setScalar(petalGrowth(value.growth, index));
        if (petal.morphTargetInfluences) petal.morphTargetInfluences[0] = opening;
        const point = accentPoint(index, opening, value.growth, pose);
        const gleam = petalGleam(index, opening, value.growth, pose);
        gleams.positions.setXYZ(index, gleam.point.x, gleam.point.y, gleam.point.z);
        gleams.strengths.setX(index, gleam.strength);
        anchor.makeTranslation(point.x, point.y, point.z);
        accents.setMatrixAt(index, anchor);
      }
      accents.instanceMatrix.needsUpdate = true;
      gleams.positions.needsUpdate = gleams.strengths.needsUpdate = true;
    },
    /** @param {number} phase @param {number} ratio @param {number} light */
    update(phase, ratio, light) {
      nucleus.scale.setScalar(1 + 0.04 * light);
      aura.material.uniforms.opacity.value = (0.34 + 0.08 * lastGrowth + 0.14 * (lastPose?.shimmer ?? 0)) * (1 + 0.2 * light);
      particles.material.uniforms.phase.value = phase;
      particles.material.uniforms.dpr.value = ratio;
      gleams.points.material.uniforms.dpr.value = ratio;
      if (lastPose && lastPose.loops > 0) {
        const progress = lastPose.loops;
        // Keep the highlights on the visible arcs as the rings are drawn.
        if (progress < 1) ringOrigin = phase;
        for (let i = 0; i < mounts.length; i++) {
          const ring = mounts[i];
          const angle = phase - ringOrigin + progress * tau * (i + 1) / mounts.length;
          const radius = rings[i].radius;
          reflection.set(radius * Math.cos(angle), 0, radius * Math.sin(angle));
          reflection.applyQuaternion(ring.quaternion);
          if (ring.parent) reflection.applyQuaternion(ring.parent.quaternion);
          gleams.positions.setXYZ(i + 6, reflection.x, reflection.y, reflection.z + 0.022);
          gleams.strengths.setX(i + 6, 0.52 + 0.24 * Math.cos(angle * 2) + lastPose.shimmer * 0.36);
        }
        gleams.positions.needsUpdate = gleams.strengths.needsUpdate = true;
      }
    },
    dispose() {
      const geometries = new Set();
      const materials = new Set();
      object.traverse((node) => {
        if (node instanceof THREE.Mesh || node instanceof THREE.Points || node instanceof THREE.LineSegments) {
          geometries.add(node.geometry);
          materials.add(node.material);
        }
      });
      for (const geometry of geometries) geometry.dispose();
      for (const entry of materials) entry.dispose();
      nacreMap?.dispose();
      pearlMap?.dispose();
      accents.dispose();
      object.removeFromParent();
    },
  };
}
