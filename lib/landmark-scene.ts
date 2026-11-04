import {
  ACESFilmicToneMapping, Color, DirectionalLight,
  Group, HemisphereLight, Material, Mesh, PerspectiveCamera, Scene,
  Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type LandmarkController = {
  dispose: () => void;
};

type Callbacks = {
  onReady: () => void;
  onError: () => void;
};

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
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Menara Ringin Contong 3D. Tarik untuk memutar, cubit atau scroll untuk zoom.');
  canvas.setAttribute('aria-describedby', 'landmark-model-help');
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.1, 100);
  scene.add(new HemisphereLight(0xfff7eb, 0x6b8275, 2.5));
  const key = new DirectionalLight(0xfff3df, 3.2);
  key.position.set(4, 7, 6);
  const rim = new DirectionalLight(0xd9edff, 2);
  rim.position.set(-5, 3, -4);
  scene.add(key, rim);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.085;
  controls.rotateSpeed = 0.65;
  controls.panSpeed = 0.65;
  controls.zoomSpeed = 0.7;
  controls.minPolarAngle = 0.08;
  controls.maxPolarAngle = Math.PI - 0.08;
  controls.maxTargetRadius = 1.3;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0;
  controls.listenToKeyEvents(canvas);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let interacting = false;
  let resumeAt = 0;
  let loaded = false;
  let visible = true;
  let disposed = false;
  let model: Group | undefined;
  let frameDistance = 8;
  let lastTime = 0;
  let running = false;
  const initialPosition = new Vector3();

  function render(time: number) {
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
    lastTime = time;
    // One full turn takes about 200 seconds. Respect reduced motion by
    // keeping the model stationary until the visitor interacts.
    controls.autoRotate = !motion.matches && !interacting && time >= resumeAt;
    const targetSpeed = controls.autoRotate ? 0.3 : 0;
    controls.autoRotateSpeed += (targetSpeed - controls.autoRotateSpeed) * (1 - Math.exp(-2 * delta));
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

  function onInteraction() {
    interacting = true;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0;
    wake();
  }

  function onInteractionEnd() {
    interacting = false;
    resumeAt = performance.now() + 1800;
    wake();
  }

  function onKey(event: KeyboardEvent) {
    if (event.key.startsWith('Arrow')) {
      controls.autoRotate = false;
      controls.autoRotateSpeed = 0;
      resumeAt = performance.now() + 1800;
      wake();
    }
  }

  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    // The normalized model is four units tall. Fit height and the widest
    // rotated silhouette, retaining the user's chosen zoom after resizing.
    const previousDistance = frameDistance;
    const halfFov = camera.fov * Math.PI / 360;
    frameDistance = Math.max(2.4 / Math.tan(halfFov), 1.15 / (Math.tan(halfFov) * camera.aspect));
    const direction = new Vector3(0.65, 0.27, 1).normalize();
    initialPosition.copy(direction).multiplyScalar(frameDistance);
    if (loaded) camera.position.sub(controls.target).multiplyScalar(frameDistance / previousDistance).add(controls.target);
    else camera.position.copy(initialPosition);
    controls.minDistance = frameDistance * 0.5;
    controls.maxDistance = frameDistance * 1.8;
    controls.update();
    wake();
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
  controls.addEventListener('start', onInteraction);
  controls.addEventListener('end', onInteractionEnd);
  controls.addEventListener('change', wake);
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('webglcontextlost', onContextLost);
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
    canvas.removeEventListener('keydown', onKey);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    controls.removeEventListener('start', onInteraction);
    controls.removeEventListener('end', onInteractionEnd);
    controls.removeEventListener('change', wake);
    controls.dispose();
    if (model) disposeModel(model);
    renderer.dispose();
    canvas.remove();
  }

  return { dispose };
}
