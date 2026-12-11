import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { bloom, camera as framing, palette, pixelRatio, profiles } from '../config/visual.js';
import { fitSculpture, frontPose, reframed, tau } from './shape.js';
import { createSculpture } from './sculpture.js';

/** @typedef {import('../config/visual.js').Profile} Profile */
/** @typedef {import('./shape.js').Sculpture} Sculpture */
/** @typedef {{calls: number, triangles: number, points: number, width: number, height: number, dpr: number, geometries: number, textures: number}} Frame */

/** @param {THREE.WebGLRenderer} renderer */
function studio(renderer) {
  const generator = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  try {
    return generator.fromScene(room, 0.045);
  } finally {
    room.dispose();
    generator.dispose();
  }
}

/** @param {THREE.Scene} scene */
function lightScene(scene) {
  /** @type {[string, number, [number, number, number]][]} */
  const lights = [
    [palette.ivory, 2, [-3, 4, 3]], [palette.lavender, 0.8, [3, 1, 2]], [palette.rose, 1.2, [0, 2, -3]],
  ];
  for (const [color, intensity, position] of lights) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(...position);
    scene.add(light);
  }
  scene.add(new THREE.HemisphereLight(palette.ivory, palette.depth, 0.25));
}

/** @param {HTMLCanvasElement} canvas @param {Sculpture} initial @param {Profile} initialProfile @param {() => void} onFailure */
export function createEngine(canvas, initial, initialProfile, onFailure) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: false });
  if (!context?.getExtension('EXT_color_buffer_float')) throw new Error('No se puede preparar el búfer WebGL 2');

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(palette.night, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = bloom.exposure;
  renderer.info.autoReset = false;
  let invalidShader = false;
  renderer.debug.onShaderError = () => { invalidShader = true; };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(framing.fov, 1, framing.near, framing.far);
  const supportedSamples = /** @type {Int32Array} */ (context.getInternalformatParameter(context.RENDERBUFFER, context.RGBA16F, context.SAMPLES));
  const smoothEdges = supportedSamples.includes(2) ? 2 : 0;
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: initialProfile === 'light' ? 0 : smoothEdges });
  const composer = new EffectComposer(renderer, target);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), bloom.strength, bloom.radius, bloom.threshold);
  const outputPass = new OutputPass();
  /** @type {ReturnType<typeof studio> | undefined} */
  let environment;
  /** @type {ReturnType<typeof createSculpture>} */
  let sculpture;
  try {
    environment = studio(renderer);
    scene.environment = environment.texture;
    lightScene(scene);
    sculpture = createSculpture(initial, initialProfile);
    scene.add(sculpture.object);
    sculpture.apply(initial);
    bloomPass.enabled = profiles[initialProfile].bloom;
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
  } catch (error) {
    environment?.dispose();
    disposePipeline();
    throw error;
  }

  let model = initial;
  let profile = initialProfile;
  let size = { width: 1, height: 1, ratio: 1 };
  let reduced = false;
  let dirty = true;
  let phase = 0;
  const maxSize = Math.min(renderer.capabilities.maxTextureSize, context.getParameter(context.MAX_RENDERBUFFER_SIZE));

  /** @param {number} width @param {number} height @param {ReturnType<typeof fitSculpture>} fit */
  function frame(width, height, fit) {
    camera.aspect = width / height;
    camera.position.set(0, fit.centerY, fit.distance);
    camera.updateProjectionMatrix();
  }

  /** @param {number} width @param {number} height @param {number} ratio @param {Sculpture['pose']} pose */
  function dimensions(width, height, ratio, pose) {
    frame(width, height, fitSculpture(width, height, pose));
    renderer.setDrawingBufferSize(width, height, ratio);
    composer.setSize(canvas.width, canvas.height);
  }

  /** @param {number} animationPhase @param {number} ratio @param {number} [light] */
  function draw(animationPhase, ratio, light = 0) {
    sculpture.update(animationPhase, ratio, light);
    renderer.info.reset();
    composer.render();
    if (invalidShader) throw new Error('No se pudo compilar la escena');
  }

  /** @param {number} delta @param {number} light */
  function tick(delta, light) {
    if (reduced && !dirty) return;
    if (!reduced) phase = (phase + Math.min(delta, 50) * tau / 12000) % tau;
    try {
      draw(reduced ? 0 : phase, size.ratio, reduced ? 0 : light);
    } catch {
      onFailure();
      return;
    }
    dirty = false;
  }

  function disposePipeline() {
    bloomPass.dispose();
    outputPass.dispose();
    composer.dispose();
    renderer.dispose();
  }

  /** @param {number} width @param {number} height */
  function resize(width, height) {
    const ratio = Math.min(pixelRatio(width, height, window.devicePixelRatio, profile), maxSize / Math.max(width, height));
    if (width === size.width && height === size.height && ratio === size.ratio) return;
    dimensions(width, height, ratio, model.pose);
    size = { width, height, ratio };
    dirty = true;
  }

  return {
    /** @param {Sculpture} next @param {ReturnType<typeof fitSculpture>} [fit] */
    apply(next, fit) {
      if (reframed(model.pose ?? frontPose, next.pose ?? frontPose)) {
        frame(size.width, size.height, fit ?? fitSculpture(size.width, size.height, next.pose));
      }
      model = next;
      sculpture.apply(next);
      dirty = true;
    },
    /** @param {Profile} next */
    setProfile(next) {
      if (profile === next) return;
      const replacement = createSculpture(model, next);
      replacement.apply(model);
      sculpture.dispose();
      sculpture = replacement;
      scene.add(sculpture.object);
      profile = next;
      bloomPass.enabled = profiles[profile].bloom;
      const samples = profiles[profile].bloom ? smoothEdges : 0;
      for (const buffer of [composer.renderTarget1, composer.renderTarget2]) {
        if (buffer.samples !== samples) {
          buffer.samples = samples;
          buffer.dispose();
        }
      }
      resize(size.width, size.height);
      dirty = true;
    },
    resize,
    firstFrame() {
      draw(reduced ? 0 : phase, size.ratio);
      const error = context.getError();
      if (error !== context.NO_ERROR || context.isContextLost()) throw new Error('El primer fotograma no está disponible');
      dirty = false;
    },
    /** @param {boolean} value */
    setReduced(value) {
      reduced = value;
      dirty = true;
    },
    tick,
    /** @returns {Frame} */
    stats() {
      const { render, memory } = renderer.info;
      return { calls: render.calls, triangles: render.triangles, points: render.points,
        width: canvas.width, height: canvas.height, dpr: size.ratio,
        geometries: memory.geometries, textures: memory.textures };
    },
    /** @param {CanvasRenderingContext2D} target @param {number} width @param {number} height @param {number} top @param {Sculpture} postcard */
    copyFrame(target, width, height, top, postcard) {
      if (context.isContextLost() || Math.max(width, height) > maxSize) throw new Error('No cabe el fotograma de la postal');
      try {
        sculpture.apply(postcard);
        dimensions(width, height, 1, postcard.pose);
        draw(0, 1);
        if (context.getError() !== context.NO_ERROR || context.isContextLost()) throw new Error('No se pudo leer el fotograma');
        target.drawImage(canvas, 0, top, width, height);
      } finally {
        if (!context.isContextLost()) {
          sculpture.apply(model);
          dimensions(size.width, size.height, size.ratio, model.pose);
          draw(reduced ? 0 : phase, size.ratio);
        }
        dirty = true;
      }
    },
    dispose() {
      sculpture.dispose();
      environment?.dispose();
      disposePipeline();
    },
  };
}
