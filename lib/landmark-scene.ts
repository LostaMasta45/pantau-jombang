import {
  ACESFilmicToneMapping, Color, DirectionalLight,
  Group, HemisphereLight, Material, Mesh, PerspectiveCamera, Scene,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {centerLandmark, fitLandmarkCamera, type LandmarkBounds} from './landmark-framing';

export type LandmarkController = {
  dispose: () => void;
  reset: () => void;
};

type Callbacks = {
  onReady: () => void;
  onError: () => void;
};

const ROTATION_PERIOD_SECONDS = 120;
const REDUCED_ROTATION_PERIOD_SECONDS = 600;
const ROTATION_RAMP_SECONDS = 0.8;
const INTERACTION_PAUSE_MS = 1800;

let modelBytes: Promise<ArrayBuffer> | undefined;
function loadModelBytes() {
  // Share the preload across React remounts without aborting another scene's
  // request. Each live scene still owns and disposes its parsed GPU resources.
  modelBytes ??= fetch('/models/menara-ringin-contong-ready.glb', { priority: 'high' })
    .then(response => {
      if (!response.ok) throw new Error(`Landmark model: HTTP ${response.status}`);
      return response.arrayBuffer();
    })
    .catch(error => {
      modelBytes = undefined;
      throw error;
    });
  return modelBytes;
}

function disposeModel(model: Group) {
  const materials = new Set<Material>();
  model.traverse(object => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => materials.add(material));
  });
  materials.forEach(material => material.dispose());
}

export function createLandmarkScene(host: HTMLDivElement, callbacks: Callbacks): LandmarkController {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(new Color(0x000000), 0);
  const pixelRatioLimit = window.matchMedia('(pointer: coarse)').matches ? 1.5 : 1.75;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioLimit));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'region');
  canvas.setAttribute('aria-label', 'Menara Ringin Contong 3D interaktif');
  canvas.setAttribute('aria-describedby', 'landmark-model-help');
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.1, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.6;
  controls.panSpeed = 0.65;
  // Wheel scrolling stays with the page; prevent accidental roof-only zoom.
  controls.enableZoom = false;
  controls.minPolarAngle = Math.PI / 3;
  controls.maxPolarAngle = Math.PI / 2;
  controls.cursorStyle = 'grab';
  controls.listenToKeyEvents(canvas);
  scene.add(new HemisphereLight(0xfff7eb, 0x6b8275, 2.5));
  const key = new DirectionalLight(0xfff3df, 3.2);
  key.position.set(4, 7, 6);
  const rim = new DirectionalLight(0xd9edff, 2);
  rim.position.set(-5, 3, -4);
  scene.add(key, rim);

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let loaded = false;
  let visible = true;
  let disposed = false;
  let model: Group | undefined;
  let bounds: LandmarkBounds = {halfHeight: 2, radius: 1};
  let lastTime = 0;
  let running = false;
  let rotationSpeed = 0;
  let interacting = false;
  let resumeAt = 0;
  let fittedDistance = 0;

  function render(time: number) {
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    const paused = interacting || time < resumeAt;
    const period = motion.matches ? REDUCED_ROTATION_PERIOD_SECONDS : ROTATION_PERIOD_SECONDS;
    const targetSpeed = paused ? 0 : Math.PI * 2 / period;
    rotationSpeed += (targetSpeed - rotationSpeed) * (1 - Math.exp(-delta / ROTATION_RAMP_SECONDS));
    if (model) model.rotation.y = (model.rotation.y + rotationSpeed * delta) % (Math.PI * 2);
    controls.update(delta);
    renderer.render(scene, camera);
  }

  function wake() {
    if (!loaded || disposed || !visible || document.hidden || running) return;
    lastTime = 0;
    running = true;
    renderer.setAnimationLoop(render);
  }

  function stop() {
    running = false;
    renderer.setAnimationLoop(null);
  }

  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const offset = camera.position.clone().sub(controls.target);
    fitLandmarkCamera(camera, width / height, bounds);
    const nextDistance = camera.position.length();
    if (fittedDistance) {
      const scale = nextDistance / fittedDistance;
      controls.target.multiplyScalar(scale);
      camera.position.copy(controls.target).add(offset.multiplyScalar(scale));
    }
    fittedDistance = nextDistance;
    controls.update();
    wake();
  }

  function onInteractionStart() {
    interacting = true;
    rotationSpeed = 0;
    canvas.focus({preventScroll: true});
    wake();
  }

  function onInteractionEnd() {
    interacting = false;
    resumeAt = performance.now() + INTERACTION_PAUSE_MS;
  }

  function reset() {
    if (!loaded || disposed) return;
    // Flush remaining damping before restoring the fitted view.
    controls.enableDamping = false;
    controls.update();
    controls.target.set(0, 0, 0);
    fittedDistance = 0;
    if (model) model.rotation.y = 0;
    resize();
    controls.enableDamping = true;
    rotationSpeed = 0;
    resumeAt = performance.now() + INTERACTION_PAUSE_MS;
    renderer.render(scene, camera);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Home') {
      event.preventDefault();
      reset();
    }
    if (event.key.startsWith('Arrow')) {
      rotationSpeed = 0;
      resumeAt = performance.now() + INTERACTION_PAUSE_MS;
      wake();
    }
  }

  function updateVisibility() {
    if (visible && !document.hidden) wake();
    else stop();
  }

  function onContextLost(event: Event) {
    event.preventDefault();
    dispose();
    callbacks.onError();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateVisibility();
  });
  intersection.observe(host);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('keydown', onKeyDown);
  controls.addEventListener('start', onInteractionStart);
  controls.addEventListener('end', onInteractionEnd);
  document.addEventListener('visibilitychange', updateVisibility);
  resize();

  loadModelBytes()
    .then(data => {
      if (disposed) return;
      return new GLTFLoader().parseAsync(data, '/models/');
    })
    .then(gltf => {
      if (!gltf) return;
      if (disposed) { disposeModel(gltf.scene); return; }
      // Materials, transforms and the 14 draw-call batches are baked offline.
      model = gltf.scene;
      scene.add(model);
      bounds = centerLandmark(model);
      controls.maxTargetRadius = bounds.halfHeight * 0.35;
      controls.enabled = true;
      fittedDistance = 0;
      loaded = true;
      resize();
      // The first visible frame is the real 3D model, with no poster fade.
      renderer.render(scene, camera);
      callbacks.onReady();
      wake();
    })
    .catch(error => {
      if (disposed || error?.name === 'AbortError') return;
      console.error('Unable to load Ringin Contong 3D model.', error);
      dispose();
      callbacks.onError();
    });

  function dispose() {
    if (disposed) return;
    disposed = true;
    stop();
    resizeObserver.disconnect();
    intersection.disconnect();
    document.removeEventListener('visibilitychange', updateVisibility);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('keydown', onKeyDown);
    controls.removeEventListener('start', onInteractionStart);
    controls.removeEventListener('end', onInteractionEnd);
    controls.dispose();
    if (model) disposeModel(model);
    renderer.dispose();
    canvas.remove();
  }

  return { dispose, reset };
}
