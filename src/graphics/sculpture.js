import * as THREE from 'three';
import { material, palette, profiles } from '../config/visual.js';
import {
  accentPoint, coreRadius, dustPoint, envelopeStrands, filamentPoint, frontPose, inkPlane, petalAngle, petalGleam, petalGrowth, petalOpening,
  petalPoint, petalRibs, radians, rings, ringTube, seededRandom, signaturePlane, signaturePoint,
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
  const hues = [new THREE.Color('#9988cb'), new THREE.Color('#e9a4bb')];
  const color = new THREE.Color();
  for (let row = 0; row <= length; row++) {
    const u = row / length;
    for (let col = 0; col <= width; col++) {
      const v = 2 * col / width - 1;
      const point = petalPoint(u, v, opening);
      positions.push(point.x, point.y, point.z);
      uv.push(u, (v + 1) / 2);
      color.copy(pearl).lerp(hues[v < 0 ? 0 : 1], 0.14 + 0.71 * Math.abs(v) ** 0.75);
      const ribs = 0.5 + 0.5 * Math.cos((v + 0.23 * Math.sin(u * Math.PI)) * Math.PI * 3.2);
      const ridge = Math.exp(-16 * (v + 0.12) ** 2);
      color.multiplyScalar(0.33 + 0.29 * u + 0.27 * ribs + 0.26 * ridge + 0.18 * Math.abs(v) ** 4);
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

function etchNacre() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const wash = ctx.createLinearGradient(0, 0, 35, canvas.height);
  wash.addColorStop(0, '#fff0c9');
  wash.addColorStop(0.10, '#bc94aa');
  wash.addColorStop(0.32, '#f2cad2');
  wash.addColorStop(0.49, '#fff1db');
  wash.addColorStop(0.58, '#fff4e6');
  wash.addColorStop(0.68, '#ab94bb');
  wash.addColorStop(0.90, '#ddd2ed');
  wash.addColorStop(1, '#fff1db');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineCap = 'round';
  for (const rib of petalRibs) {
    ctx.beginPath();
    for (const { u, v } of rib) ctx.lineTo(u * canvas.width, (1 - v) * canvas.height / 2);
    ctx.strokeStyle = 'rgba(86, 54, 99, .62)';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 249, 218, .92)';
    ctx.lineWidth = 1.45;
    ctx.stroke();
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
        ink.copy(lavender).lerp(gold, index / (envelopeStrands.length - 1))
          .multiplyScalar(0.43 + 0.46 * (point.z / 0.62 + 1));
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
    uniforms: { phase: { value: 0 }, dpr: { value: 1 }, envelope: { value: 1 },
      rose: { value: new THREE.Color(palette.rose) }, lavender: { value: new THREE.Color(palette.lavender) } },
    vertexShader: `
      attribute vec2 quality;
      uniform float phase;
      uniform float dpr;
      uniform float envelope;
      varying vec2 sparkle;
      varying float light;
      void main() {
        sparkle = quality;
        float turn = (0.042 * sin(phase) + (1.0 - envelope) * 2.3) * quality.y;
        vec3 point = position;
        point.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * point.xz;
        point *= mix(1.0, 0.14 + 0.86 * envelope, quality.y);
        vec4 view = modelViewMatrix * vec4(point, 1.0);
        float depth = clamp(4.0 / -view.z, 0.6, 1.35);
        gl_PointSize = clamp(dpr * depth * (0.9 + pow(quality.x, 6.0) * 3.8), 1.0, 7.0);
        light = (0.75 + 0.25 * sin(phase + quality.x * 24.0)) * mix(0.54 + 0.46 * envelope, envelope, quality.y);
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
        gl_FragColor = vec4(tint, glow * light * (0.19 + 0.38 * pow(sparkle.x, 3.0) + 0.16 * sparkle.y));
      }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false,
  });
  return new THREE.Points(geometry, shader);
}

/** @param {number} size @param {string} color @param {number} opacity */
function halo(size, color, opacity) {
  const geometry = new THREE.PlaneGeometry(size, size);
  const shader = new THREE.ShaderMaterial({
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
        float r = length(coord * 2.0 - 1.0);
        float glow = exp(-6.5 * r) * (1.0 - smoothstep(0.55, 1.0, r));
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
  const ink = new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(palette.gold).multiplyScalar(1.32) },
      reach: { value: 1 }, alpha: { value: 1 } },
    vertexShader: `
      attribute float arcLength;
      varying float along;
      void main() {
        along = arcLength;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float reach, alpha;
      varying float along;
      void main() {
        if (along > reach) discard;
        float pen = (1.0 - smoothstep(0.0, 0.075, reach - along)) * (1.0 - step(1.0, reach));
        gl_FragColor = vec4(tint * (1.0 + 1.4 * pen), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide, transparent: true,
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
        const nx = dy * 0.009 / scale;
        const ny = dx * 0.009 / scale;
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

function petalHighlights() {
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(18), 3).setUsage(THREE.DynamicDrawUsage);
  const strengths = new THREE.BufferAttribute(new Float32Array(6), 1).setUsage(THREE.DynamicDrawUsage);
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
        gl_PointSize = dpr * (5.0 + 27.0 * strength);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying float gain;
      void main() {
        vec2 p = abs(gl_PointCoord * 2.0 - 1.0);
        float r = length(p);
        float rays = exp(-32.0 * min(p.x, p.y)) * (1.0 - smoothstep(0.0, 1.0, r));
        gl_FragColor = vec4(1.0, 0.81, 0.59, gain * (rays + 0.48 * exp(-5.0 * r)));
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
  const baseColor = new THREE.Color(palette.ivory).multiplyScalar(0.43);
  const nacreMap = etchNacre();
  const common = { vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.22, color: baseColor, map: nacreMap };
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
  const aura = halo(1.4, palette.gold, 0.42);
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
    const metal = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.45),
      emissive: color, emissiveIntensity: 0.065, roughness: 0.28, metalness: 0.55, envMapIntensity: 0.52 });
    const geometry = new THREE.TorusGeometry(radius, ringTube, 8, settings.segments);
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
  const particles = particleField(snapshot.seed, settings.particles - 6);
  const signature = signatureRibbon();
  const gleams = petalHighlights();
  object.add(accents, particles, signature.mesh, gleams.points);
  /** @type {Sculpture['drawing'] | undefined} */
  let lastDrawing;
  let lastGrowth = -1;
  let lastOpening = -1;
  let lastLights = -1;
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
      engraving.material.opacity = pose.envelope * (0.46 - 0.17 * pose.threads - 0.13 * pose.loops - 0.09 * value.growth);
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
      nucleus.material.color.copy(pearl).multiplyScalar(0.43 + 0.24 * value.growth);
      nucleus.material.emissiveIntensity = 0.055 + 0.12 * value.growth + 0.16 * pose.shimmer;
      lastPose = pose;
      if (value.growth === lastGrowth && value.opening === lastOpening && pose.lights === lastLights) return;
      lastGrowth = value.growth;
      lastOpening = value.opening;
      lastLights = pose.lights;
      accents.visible = pose.lights > 0 && value.growth > 0;
      gleams.points.visible = accents.visible;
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
      accents.computeBoundingSphere();
    },
    /** @param {number} phase @param {number} ratio @param {number} light */
    update(phase, ratio, light) {
      nucleus.scale.setScalar(1 + 0.04 * light);
      aura.material.uniforms.opacity.value = (0.34 + 0.08 * lastGrowth + 0.14 * (lastPose?.shimmer ?? 0)) * (1 + 0.2 * light);
      particles.material.uniforms.phase.value = phase;
      particles.material.uniforms.dpr.value = ratio;
      gleams.points.material.uniforms.dpr.value = ratio;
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
