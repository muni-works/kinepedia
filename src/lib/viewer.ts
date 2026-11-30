// Photorealistic 3D view of an actuator, loaded only when someone asks for it.
// Vendor CAD carries no materials, so every model gets the same studio treatment:
// dark anodised metal, image-based lighting from a soft room, and a contact shadow,
// framed like the product photos it sits beside.
import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  DirectionalLight,
  PMREMGenerator,
  Box3,
  Vector3,
  Mesh,
  MeshPhysicalMaterial,
  PlaneGeometry,
  ShadowMaterial,
  ACESFilmicToneMapping,
  VSMShadowMap,
  SRGBColorSpace,
  DoubleSide,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

export type Viewer = { stop: () => void; start: () => void };

export async function mountViewer(stage: HTMLElement, src: string, onProgress: (fraction: number | null) => void): Promise<Viewer> {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap; // variance shadows blur into a soft contact shadow
  stage.prepend(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new PerspectiveCamera(28, 1, 0.1, 100000);
  const key = new DirectionalLight(0xffffff, 1.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 18;
  key.shadow.blurSamples = 24;
  scene.add(key);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.autoRotate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  controls.autoRotateSpeed = 0.8;
  // turning stops for good once someone takes hold of the model
  controls.addEventListener("start", () => (controls.autoRotate = false));

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage);

  const gltf = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(src, (e) => onProgress(e.lengthComputable ? e.loaded / e.total : null));

  // double-sided: some vendor models are open surface shells, not closed solids
  const metal = new MeshPhysicalMaterial({
    color: "#1c1c1f",
    metalness: 0.85,
    roughness: 0.36,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    side: DoubleSide,
  });
  gltf.scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.material = metal;
    o.castShadow = true;
  });
  scene.add(gltf.scene);

  const box = new Box3().setFromObject(gltf.scene);
  const size = box.getSize(new Vector3()).length();
  const center = box.getCenter(new Vector3());

  // contact shadow on an invisible floor just under the model, no bigger than the shadow
  // camera's view so its edge never draws a line
  const floor = new Mesh(new PlaneGeometry(size * 1.8, size * 1.8), new ShadowMaterial({ opacity: 0.12 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(center.x, box.min.y - size * 0.002, center.z);
  floor.receiveShadow = true;
  scene.add(floor);

  key.position.copy(center).add(new Vector3(0.6, 1.4, 0.8).multiplyScalar(size));
  key.target.position.copy(center);
  scene.add(key.target);
  const s = size * 0.9;
  Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: size * 0.1, far: size * 4 });
  key.shadow.camera.updateProjectionMatrix();

  controls.target.copy(center);
  camera.position.copy(center).add(new Vector3(0.9, 0.55, 1.1).normalize().multiplyScalar(size * 1.75));
  camera.near = size / 100;
  camera.far = size * 20;
  controls.minDistance = size * 0.8;
  controls.maxDistance = size * 4;
  controls.update();
  resize();

  let frame = 0;
  const tick = () => {
    controls.update();
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  };
  const start = () => {
    cancelAnimationFrame(frame);
    tick();
  };
  const stop = () => cancelAnimationFrame(frame);
  start();
  return { start, stop };
}
