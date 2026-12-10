// Draws a robot's plate: the maker's own model, one part per link, as ink outlines on paper with
// no perspective. Loaded only when a plate scrolls into view (three.js is large).
//
// Callouts are whatever the page put in root's .labels with a data-link attribute (on robot pages,
// actuator cards): each is placed in a column on the side its part is on, with a leader to that
// part. Labels and the part readout are optional, so the same drawing serves the front page.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type PlateLink = { name: string; parent?: string; mass: number; drawn: boolean; joint?: string; effort?: number };
export type PlateData = { glb: string; links: PlateLink[] };
export type PlateOptions = {
  /** margin around the robot, as a share of the view */
  margin?: number;
  /** leave this much of the view's width free on each side, for callouts */
  sides?: number;
  /** called with the part the pointer moves onto, or null when it leaves the robot */
  onPart?: (link: PlateLink | null) => void;
  /** turn slowly, like a part on a turntable, until the pointer takes it; the scale holds steady as it turns */
  spin?: boolean;
  /** the parts come together from apart when the drawing first appears */
  assemble?: boolean;
  /** told where the robot's top and bottom fall on the stage, in pixels, each time it is drawn */
  onFit?: (top: number, bottom: number) => void;
};

type Part = { link: PlateLink; group: THREE.Group; centre: THREE.Vector3; lines: THREE.LineSegments; rest: THREE.Vector3 };

const human = (s: string) => s.replace(/_(joint|link)$/i, "").replace(/_/g, " ");
/** the outline's width, in metres */
const RIM = 0.0016;

export const mountPlate = async (root: HTMLElement, data: PlateData, options: PlateOptions = {}) => {
  const stage = root.querySelector<HTMLElement>(".stage")!;
  const leaders = root.querySelector<SVGSVGElement>(".leaders");
  const partOut = root.querySelector<HTMLElement>(".part");
  const callouts = [...root.querySelectorAll<HTMLElement>(".labels [data-link]")];
  const css = getComputedStyle(document.documentElement);
  const INK = new THREE.Color(css.getPropertyValue("--text").trim());
  const PAPER = new THREE.Color(css.getPropertyValue("--surface").trim());
  const FOCUS = new THREE.Color(css.getPropertyValue("--sel").trim() || "#d45500");

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(data.glb);
  gltf.scene.updateMatrixWorld(true);
  const scene = new THREE.Scene();
  const robot = new THREE.Group();
  scene.add(robot);
  // the paper body is pushed back in depth so the ink edges drawn on its surface always win; with
  // too little push the edges z-fight the body and break into dots at some angles
  const fill = new THREE.MeshBasicMaterial({ color: PAPER, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 8 });
  const rim = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  // three.js replaces characters it reserves in node names; match links the same way
  const byNode = new Map(data.links.map((l) => [THREE.PropertyBinding.sanitizeNodeName(l.name), l]));

  const parts: Part[] = [];
  gltf.scene.traverse((node) => {
    const mesh = node as THREE.Mesh;
    const link = byNode.get(node.name) ?? byNode.get(node.parent?.name ?? "");
    if (!mesh.isMesh || !link) return;
    const geometry = mesh.geometry;
    const group = new THREE.Group();
    group.applyMatrix4(mesh.matrixWorld);
    const body = new THREE.Mesh(geometry, fill);
    body.userData.part = link.name;
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 24), new THREE.LineBasicMaterial({ color: INK }));
    // the outline: the same shape grown a little along its smoothed normals, drawn in ink from
    // behind, so only its rim shows around the paper-coloured body
    const src = geometry.getAttribute("position");
    const grown = new THREE.BufferGeometry();
    grown.setIndex(geometry.getIndex());
    const pos = new THREE.Float32BufferAttribute(src.count * 3, 3);
    for (let i = 0; i < src.count; i++) pos.setXYZ(i, src.getX(i), src.getY(i), src.getZ(i));
    grown.setAttribute("position", pos);
    grown.computeVertexNormals();
    const nor = grown.getAttribute("normal");
    const by = RIM / new THREE.Vector3().setFromMatrixScale(mesh.matrixWorld).x;
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) + nor.getX(i) * by, pos.getY(i) + nor.getY(i) * by, pos.getZ(i) + nor.getZ(i) * by);
    group.add(body, lines, new THREE.Mesh(grown, rim));
    robot.add(group);
    parts.push({ link, group, centre: new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3()), lines, rest: group.position.clone() });
  });
  const byName = new Map(parts.map((p) => [p.link.name, p]));

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 50);
  camera.up.set(0, 0, 1);
  camera.position.set(3.4, -2.4, 1.1);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.replaceChildren(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = false;
  controls.enablePan = false;

  const ns = "http://www.w3.org/2000/svg";
  const marks = callouts.flatMap((el) => {
    const p = byName.get(el.dataset.link!);
    if (!p || !leaders) return [];
    const path = document.createElementNS(ns, "path");
    const dot = document.createElementNS(ns, "circle");
    dot.setAttribute("r", "3");
    leaders.append(path, dot);
    return [{ p, el, path, dot }];
  });

  const box = new THREE.Box3().setFromObject(robot);
  const mid = box.getCenter(new THREE.Vector3());
  /** half the robot's diagonal: the depth range only needs to span this either side of its centre */
  const reach = box.getSize(new THREE.Vector3()).length() / 2;
  const v = new THREE.Vector3();
  let lit: Part | null = null;
  /** for a turntable: how far the robot reaches from its upright axis, and its height */
  const sweep = Math.max(...[0, 1, 2, 3].map((i) => Math.hypot((i & 1 ? box.max.x : box.min.x) - mid.x, (i & 2 ? box.max.y : box.min.y) - mid.y)));
  const tall = box.max.z - box.min.z;
  let size = [0, 0];

  const frame = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    if (size[0] !== w || size[1] !== h) renderer.setSize(w, h, false), (size = [w, h]);
    controls.target.copy(mid);
    controls.update(clock.getDelta());
    // fit the view to the robot's box as the camera sees it, so nothing is cut off from any angle
    camera.updateMatrixWorld();
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(camera.matrixWorldInverse);
      [x0, x1, y0, y1] = [Math.min(x0, v.x), Math.max(x1, v.x), Math.min(y0, v.y), Math.max(y1, v.y)];
    }
    const narrow = w < 720;
    const free = narrow ? 0 : (options.sides ?? 0);
    const aspect = (w * (1 - 2 * free)) / h;
    let half = Math.max((x1 - x0) / 2 / aspect, (y1 - y0) / 2) * (1 + (options.margin ?? 0.06));
    let [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    if (options.spin) {
      // fit the cylinder the robot sweeps as it turns, centred on its axis, so it doesn't grow
      // and shrink with the angle
      const down = Math.abs(camera.getWorldDirection(v).z);
      const across = Math.sqrt(1 - down * down);
      half = Math.max(sweep / aspect, (tall * across) / 2 + sweep * down) * (1 + (options.margin ?? 0.06));
      [cx, cy] = [0, 0];
    }
    camera.left = cx - (half * w) / h;
    camera.right = cx + (half * w) / h;
    camera.top = cy + half;
    camera.bottom = cy - half;
    // depth spans just the robot (not a fixed ±50 m), so the depth buffer has the precision to
    // keep edges in front of the surfaces they lie on
    const dist = camera.position.distanceTo(mid);
    camera.near = dist - reach * 1.2;
    camera.far = dist + reach * 1.2;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    if (options.onFit) {
      const yAt = (z: number) => ((1 - v.set(mid.x, mid.y, z).project(camera).y) / 2) * h;
      options.onFit(yAt(box.max.z), yAt(box.min.z));
    }

    // callouts sit in a column on whichever side their part is on, in the order the parts run
    // down the page, so leaders don't cross the figure; on a narrow screen they sit below it
    root.classList.toggle("stacked", narrow);
    const pts = marks.map((m) => {
      v.copy(m.p.centre).project(camera);
      return { m, x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
    });
    for (const side of ["left", "right"] as const) {
      const col = pts.filter((p) => (side === "left") === p.x < w / 2).sort((a, b) => a.y - b.y);
      const heights = col.map(({ m }) => m.el.offsetHeight);
      const gap = 16;
      const total = heights.reduce((s, x) => s + x, 0) + gap * Math.max(0, col.length - 1);
      // a column taller than the sheet makes the sheet taller (which redraws), never cuts a card off
      if (!narrow && total + 32 > h) stage.parentElement!.style.minHeight = `${Math.ceil(total + 32)}px`;
      let top = Math.max(16, (h - total) / 2);
      col.forEach(({ m, x, y }, i) => {
        if (narrow) {
          m.el.removeAttribute("style");
          m.path.removeAttribute("d");
          m.dot.removeAttribute("cx");
          return;
        }
        m.el.style.position = "absolute";
        m.el.style.top = `${top}px`;
        m.el.style.left = side === "left" ? "24px" : "";
        m.el.style.right = side === "right" ? "24px" : "";
        const ly = top + Math.min(heights[i] / 2, 11);
        const edge = side === "left" ? 24 + m.el.offsetWidth : w - 24 - m.el.offsetWidth;
        m.path.setAttribute("d", `M${edge} ${ly}H${edge + (side === "left" ? 16 : -16)}L${x} ${y}`);
        m.dot.setAttribute("cx", String(x));
        m.dot.setAttribute("cy", String(y));
        top += heights[i] + gap;
      });
    }
  };

  // pointing at a part names it, and lights the callout for it if there is one
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  renderer.domElement.addEventListener("pointermove", (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(robot.children, true).find((x) => x.object.userData.part);
    const next = hit ? (byName.get(hit.object.userData.part) ?? null) : null;
    if (next === lit) return;
    if (lit) (lit.lines.material as THREE.LineBasicMaterial).color.copy(INK);
    lit = next;
    if (lit) (lit.lines.material as THREE.LineBasicMaterial).color.copy(FOCUS);
    marks.forEach((m) => m.el.classList.toggle("lit", m.p === lit));
    if (partOut) partOut.textContent = lit ? `${human(lit.link.name)}${lit.link.joint ? ` · ${human(lit.link.joint)} joint` : ""}` : "";
    options.onPart?.(lit?.link ?? null);
    frame();
  });
  // pointing at a callout lights its part
  marks.forEach((m) => {
    const on = (yes: boolean) => () => {
      (m.p.lines.material as THREE.LineBasicMaterial).color.copy(yes ? FOCUS : INK);
      renderer.render(scene, camera);
    };
    m.el.addEventListener("pointerenter", on(true));
    m.el.addEventListener("pointerleave", on(false));
  });
  // motion: the parts coming together, then the slow turn; both only while the drawing is on
  // screen, and neither for a reader who asks for less motion
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clock = new THREE.Clock();
  let shown = true;
  let looping = false;
  let turning = !!options.spin && !still;
  let resume: ReturnType<typeof setTimeout> | undefined;
  controls.autoRotateSpeed = -0.8;
  controls.autoRotate = turning;
  /** each part's way in: out from the middle along the line from the centre, lower parts first */
  const order = [...parts].sort((a, b) => a.centre.z - b.centre.z);
  const away = new Map(order.map((p, i) => [p, { from: p.centre.clone().sub(mid).multiplyScalar(1.6).add(new THREE.Vector3(0, 0, tall * 0.25)), delay: i * 22 }]));
  let assembling = !!options.assemble && !still ? performance.now() : 0;
  const DURATION = 900;
  const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  const place = (now: number) => {
    let done = true;
    for (const p of parts) {
      const a = away.get(p)!;
      const k = ease((now - assembling - a.delay) / DURATION);
      if (k < 1) done = false;
      p.group.position.copy(p.rest).addScaledVector(a.from, 1 - k);
    }
    if (done) assembling = 0;
  };
  if (assembling) place(assembling);
  const loop = () => {
    if (assembling) place(performance.now());
    frame();
    looping = shown && (!!assembling || turning);
    if (looping) requestAnimationFrame(loop);
  };
  const go = () => {
    if (looping || !shown) return;
    looping = true;
    clock.getDelta();
    requestAnimationFrame(loop);
  };
  controls.addEventListener("start", () => {
    turning = false;
    controls.autoRotate = false;
    clearTimeout(resume);
  });
  controls.addEventListener("end", () => {
    if (!options.spin || still) return;
    // takes up turning again a while after it is let go
    resume = setTimeout(() => {
      turning = controls.autoRotate = true;
      go();
    }, 6000);
  });
  controls.addEventListener("change", () => !looping && requestAnimationFrame(frame));
  const seen = new IntersectionObserver(([e]) => {
    shown = e.isIntersecting;
    go();
  });
  seen.observe(stage);
  const resized = new ResizeObserver(frame);
  resized.observe(stage);
  frame();
  go();
  root.classList.add("ready");
  return {
    dispose: () => {
      seen.disconnect();
      clearTimeout(resume);
      resized.disconnect();
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
};
