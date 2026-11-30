// The explorer's 3D view: three specs on log axes inside a cube you can turn. Loaded only
// when someone picks a third axis. Points are ink spheres with a drop line to the floor so
// depth reads; a lit vendor's points take the focus colour. Hovering a point asks the page's
// hover card for that actuator; clicking opens its page.
import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  HemisphereLight,
  DirectionalLight,
  Group,
  BufferGeometry,
  Float32BufferAttribute,
  LineSegments,
  LineBasicMaterial,
  InstancedMesh,
  SphereGeometry,
  MeshStandardMaterial,
  Matrix4,
  Vector3,
  Vector2,
  Color,
  Raycaster,
  SRGBColorSpace,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";

type Point = { id: string; href: string; card: boolean; vendor: string; name: string; v: Record<string, number> };
type Metric = { label: string; unit: string };
type Axes = {
  domain: (vals: number[]) => number[];
  ticks: (d: number[]) => { v: number; major: boolean }[];
  tickText: (v: number, unit: string) => string;
};

export function mount3d(
  stage: HTMLElement,
  points: Point[],
  metrics: Record<string, Metric>,
  axes: Axes,
  lighting: () => { lit: Set<string>; here: string | null },
) {
  const css = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  const INK = new Color(css("--text", "#1a140e"));
  // stepped-back points sit close to the paper so lit ones stand out under the lights
  const FAINT = new Color(css("--faint", "#b5aa98")).lerp(new Color(css("--surface", "#fbf8f2")), 0.45);
  const SEL = new Color(css("--sel", "#d2601a"));
  const LINE = new Color(css("--line", "#e2d9ca"));
  const LINE_HI = new Color(css("--line-hi", "#8a7a64"));

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  stage.append(renderer.domElement);
  const labels = new CSS2DRenderer();
  Object.assign(labels.domElement.style, { position: "absolute", inset: "0", pointerEvents: "none" });
  stage.append(labels.domElement);

  const scene = new Scene();
  scene.add(new HemisphereLight(0xffffff, 0x8a7a64, 2.4));
  const sun = new DirectionalLight(0xffffff, 1.6);
  sun.position.set(1, 2, 1.5);
  scene.add(sun);

  const camera = new PerspectiveCamera(32, 1, 0.01, 100);
  camera.position.set(2.45, 1.45, 2.75);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0.5, 0.36, 0.5);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 1.4;
  controls.maxDistance = 5;
  controls.autoRotate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  controls.autoRotateSpeed = 0.6;
  controls.addEventListener("start", () => (controls.autoRotate = false));
  controls.update();

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    labels.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage);

  const frame = new Group();
  scene.add(frame);
  const sphere = new SphereGeometry(0.018, 18, 12);
  const material = new MeshStandardMaterial({ roughness: 0.5, metalness: 0.1 });
  let dots: InstancedMesh | null = null;
  let shown: Point[] = [];
  let positions: Vector3[] = [];

  const label = (text: string, at: Vector3, cls = "label") => {
    const div = document.createElement("div");
    div.className = cls;
    div.textContent = text;
    const o = new CSS2DObject(div);
    o.position.copy(at);
    frame.add(o);
  };
  const lines = (pts: number[], color: Color, opacity = 1) => {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pts, 3));
    frame.add(new LineSegments(g, new LineBasicMaterial({ color, transparent: opacity < 1, opacity })));
  };

  // z is up, as in CAD: the chosen x and y lie on the floor and z rises. Internally the
  // scene's vertical axis is three.js "y", so the two swap here.
  const update = (x: string, yChoice: string, zChoice: string) => {
    const [y, z] = [zChoice, yChoice];
    frame.clear();
    labels.domElement.replaceChildren();
    if (dots) {
      scene.remove(dots);
      dots.dispose();
      dots = null;
    }
    shown = points.filter((p) => p.v[x] && p.v[y] && p.v[z]);
    if (shown.length < 2) {
      label("Not enough records have all three values", new Vector3(0.5, 0.5, 0.5), "label title");
      return shown.length;
    }
    const D = { x: axes.domain(shown.map((p) => p.v[x])), y: axes.domain(shown.map((p) => p.v[y])), z: axes.domain(shown.map((p) => p.v[z])) };
    const s = (v: number, d: number[]) => (Math.log10(v) - Math.log10(d[0])) / (Math.log10(d[1]) - Math.log10(d[0]));
    const T = { x: axes.ticks(D.x), y: axes.ticks(D.y), z: axes.ticks(D.z) };

    // three back planes with grid lines at the ticks: floor (y=0), back wall (z=0), side wall (x=0)
    const grid: number[] = [];
    for (const t of T.x) grid.push(s(t.v, D.x), 0, 0, s(t.v, D.x), 0, 1, s(t.v, D.x), 0, 0, s(t.v, D.x), 1, 0);
    for (const t of T.y) grid.push(0, s(t.v, D.y), 0, 1, s(t.v, D.y), 0, 0, s(t.v, D.y), 0, 0, s(t.v, D.y), 1);
    for (const t of T.z) grid.push(0, 0, s(t.v, D.z), 1, 0, s(t.v, D.z), 0, 0, s(t.v, D.z), 0, 1, s(t.v, D.z));
    lines(grid, LINE);
    // the cube's back edges, a little stronger
    lines([0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0], LINE_HI, 0.6);

    // tick labels on the front edges, majors only when the axis is busy
    const pick = (ts: { v: number; major: boolean }[]) => (ts.length > 6 ? ts.filter((t) => t.major) : ts);
    for (const t of pick(T.x)) label(axes.tickText(t.v, metrics[x].unit), new Vector3(s(t.v, D.x), -0.04, 1.06));
    for (const t of pick(T.z)) label(axes.tickText(t.v, metrics[z].unit), new Vector3(1.08, -0.04, s(t.v, D.z)));
    for (const t of pick(T.y)) label(axes.tickText(t.v, metrics[y].unit), new Vector3(-0.06, s(t.v, D.y), 1));
    label(`${metrics[x].label}, ${metrics[x].unit} →`, new Vector3(0.5, -0.13, 1.14), "label title");
    // the depth axis title sits beside its tick labels, halfway along
    label(`${metrics[z].label}, ${metrics[z].unit} →`, new Vector3(1.26, -0.12, 0.5), "label title");
    label(`${metrics[y].label}, ${metrics[y].unit} ↑`, new Vector3(-0.08, 1.09, 1), "label title");

    // points, each with a drop line to the floor
    positions = shown.map((p) => new Vector3(s(p.v[x], D.x), s(p.v[y], D.y), s(p.v[z], D.z)));
    lines(
      positions.flatMap((v) => [v.x, 0, v.z, v.x, v.y, v.z]),
      LINE_HI,
      0.35,
    );
    dots = new InstancedMesh(sphere, material, shown.length);
    scene.add(dots);
    light();
    return shown.length;
  };

  const m = new Matrix4();
  const light = () => {
    if (!dots) return;
    const { lit, here } = lighting();
    shown.forEach((p, i) => {
      const on = lit.has(p.vendor);
      dots!.setColorAt(i, on ? SEL : lit.size ? FAINT : INK);
      const k = p.id === here || p.id === hovered ? 1.7 : 1;
      m.makeScale(k, k, k).setPosition(positions[i]);
      dots!.setMatrixAt(i, m);
    });
    dots.instanceColor!.needsUpdate = true;
    dots.instanceMatrix.needsUpdate = true;
  };

  // hover asks the page's hover card for the actuator; click opens it
  const ray = new Raycaster();
  const ndc = new Vector2();
  let hovered: string | null = null;
  const pickAt = (e: PointerEvent) => {
    if (!dots) return null;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(dots)[0];
    return hit?.instanceId !== undefined ? shown[hit.instanceId] : null;
  };
  renderer.domElement.addEventListener("pointermove", (e) => {
    const p = pickAt(e);
    renderer.domElement.style.cursor = p ? "pointer" : "";
    if (p?.card) document.dispatchEvent(new CustomEvent("card:show", { detail: { id: p.id, x: e.clientX, y: e.clientY, from: stage } }));
    else if (hovered) document.dispatchEvent(new Event("card:hide"));
    renderer.domElement.title = p && !p.card ? p.name : "";
    if ((p?.id ?? null) !== hovered) {
      hovered = p?.id ?? null;
      light();
    }
  });
  renderer.domElement.addEventListener("pointerleave", () => {
    hovered = null;
    document.dispatchEvent(new Event("card:hide"));
    light();
  });
  let down = new Vector2();
  renderer.domElement.addEventListener("pointerdown", (e) => down.set(e.clientX, e.clientY));
  renderer.domElement.addEventListener("click", (e) => {
    if (down.distanceTo(new Vector2(e.clientX, e.clientY)) > 4) return; // that was a drag
    const p = pickAt(e as PointerEvent);
    if (p) location.href = p.href;
  });

  let frameId = 0;
  const tick = () => {
    controls.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
    frameId = requestAnimationFrame(tick);
  };
  const start = () => {
    cancelAnimationFrame(frameId);
    resize();
    tick();
  };
  const stop = () => cancelAnimationFrame(frameId);
  return { update, light, start, stop };
}
