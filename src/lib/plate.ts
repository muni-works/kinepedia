// Draws a robot's plate: the maker's own model, one part per link, as ink outlines on paper with
// no perspective, pulled apart along its limbs. Loaded only when a plate scrolls into view
// (three.js is large). Every label comes from the model's own description (see research/plates.mjs).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type PlateLink = { name: string; parent?: string; mass: number; drawn: boolean; joint?: string; effort?: number };
export type PlateData = { glb: string; links: PlateLink[] };

type Part = { link: PlateLink; group: THREE.Group; away: THREE.Vector3; centre: THREE.Vector3; lines: THREE.LineSegments };

const human = (s: string) => s.replace(/_(joint|link)$/i, "").replace(/_/g, " ");
/** the outline's width, in metres */
const RIM = 0.0016;
/** how far a part moves from its parent when fully apart, as a share of the distance between them */
const SPREAD = 0.7;
const CALLOUTS = 10;

export const mountPlate = async (root: HTMLElement, data: PlateData) => {
  const stage = root.querySelector<HTMLElement>(".stage")!;
  const leaders = root.querySelector<SVGSVGElement>(".leaders")!;
  const labels = root.querySelector<HTMLElement>(".labels")!;
  const partOut = root.querySelector<HTMLElement>(".part")!;
  const slider = root.querySelector<HTMLInputElement>("input")!;
  const css = getComputedStyle(document.documentElement);
  const INK = new THREE.Color(css.getPropertyValue("--text").trim());
  const PAPER = new THREE.Color(css.getPropertyValue("--surface").trim());
  const FOCUS = new THREE.Color(css.getPropertyValue("--sel").trim() || "#e8590c");

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(data.glb);
  gltf.scene.updateMatrixWorld(true);
  const scene = new THREE.Scene();
  const robot = new THREE.Group();
  scene.add(robot);
  const fill = new THREE.MeshBasicMaterial({ color: PAPER, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const rim = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  // three.js replaces characters it reserves in node names; match links the same way
  const byNode = new Map(data.links.map((l) => [THREE.PropertyBinding.sanitizeNodeName(l.name), l]));

  const parts: Part[] = [];
  gltf.scene.traverse((node) => {
    const mesh = node as THREE.Mesh;
    const link = byNode.get(node.name) ?? byNode.get(node.parent?.name ?? "");
    if (!mesh.isMesh || !link) return;
    const geometry = mesh.geometry;
    const holder = new THREE.Group();
    holder.applyMatrix4(mesh.matrixWorld);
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
    holder.add(body, lines, new THREE.Mesh(grown, rim));
    const group = new THREE.Group();
    group.add(holder);
    robot.add(group);
    parts.push({ link, group, away: new THREE.Vector3(), centre: new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3()), lines });
  });

  // apart: each part moves away from its parent along the line between their centres, on top of
  // however far the parent has moved
  const byName = new Map(parts.map((p) => [p.link.name, p]));
  const done = new Set<Part>();
  const away = (p: Part): THREE.Vector3 => {
    if (done.has(p)) return p.away;
    done.add(p);
    const parent = p.link.parent ? byName.get(p.link.parent) : undefined;
    return parent ? p.away.copy(away(parent)).add(p.centre.clone().sub(parent.centre).multiplyScalar(SPREAD)) : p.away;
  };
  parts.forEach(away);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 50);
  camera.up.set(0, 0, 1);
  camera.position.set(3.4, -2.4, 1.1);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.replaceChildren(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = false;
  controls.enablePan = false;

  // callouts: the joints with the highest torque limits, one of each left/right pair
  const called = parts
    .filter((p) => p.link.joint && p.link.effort && !/^right_/i.test(p.link.name))
    .sort((a, b) => b.link.effort! - a.link.effort! || a.link.name.localeCompare(b.link.name))
    .slice(0, CALLOUTS);
  const ns = "http://www.w3.org/2000/svg";
  const marks = called.map((p) => {
    const el = document.createElement("div");
    el.innerHTML = `<b>${human(p.link.joint!)}</b><span>${p.link.effort} N·m limit</span>`;
    labels.append(el);
    const path = document.createElementNS(ns, "path");
    const dot = document.createElementNS(ns, "circle");
    dot.setAttribute("r", "2.5");
    leaders.append(path, dot);
    return { p, el, path, dot };
  });

  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const v = new THREE.Vector3();
  let t = Number(slider.value) / 100;
  let lit: Part | null = null;

  const frame = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    parts.forEach((p) => p.group.position.copy(p.away).multiplyScalar(t));
    box.setFromObject(robot).getSize(size);
    box.getCenter(mid);
    const span = Math.max(size.z, size.x, size.y) * 0.56;
    camera.top = span;
    camera.bottom = -span;
    camera.left = (-span * w) / h;
    camera.right = (span * w) / h;
    camera.updateProjectionMatrix();
    controls.target.copy(mid);
    controls.update();
    renderer.render(scene, camera);

    // labels sit in a column on whichever side their part is on, in the order the parts run down
    // the page, so leaders don't cross the figure
    const pts = marks.map((m) => {
      v.copy(m.p.centre).add(m.p.group.position).project(camera);
      return { m, x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
    });
    const narrow = w < 640;
    const column = (side: "left" | "right") => {
      const col = pts.filter((p) => narrow || (side === "left") === p.x < w / 2).sort((a, b) => a.y - b.y);
      if (narrow && side === "right") return;
      const top = 96;
      const step = Math.min(42, (h - top - 64) / Math.max(1, col.length));
      col.forEach(({ m, x, y }, i) => {
        const ly = top + i * step + Math.max(0, (h - top - 64 - col.length * step) / 2);
        m.el.style.top = `${ly - 14}px`;
        m.el.style.left = side === "left" ? "24px" : "";
        m.el.style.right = side === "right" ? "24px" : "";
        m.el.style.textAlign = side;
        const edge = side === "left" ? 24 + m.el.offsetWidth + 8 : w - 24 - m.el.offsetWidth - 8;
        m.path.setAttribute("d", `M${edge} ${ly}H${edge + (side === "left" ? 20 : -20)}L${x} ${y}`);
        m.dot.setAttribute("cx", String(x));
        m.dot.setAttribute("cy", String(y));
      });
    };
    column("left");
    column("right");
  };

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
    partOut.textContent = lit ? `${human(lit.link.name)}${lit.link.joint ? ` · ${human(lit.link.joint)} joint${lit.link.effort ? `, ${lit.link.effort} N·m limit` : ""}` : ""}` : "point at a part";
    frame();
  });
  slider.addEventListener("input", () => {
    t = Number(slider.value) / 100;
    frame();
  });
  controls.addEventListener("change", () => requestAnimationFrame(frame));
  new ResizeObserver(frame).observe(stage);
  frame();
  root.classList.add("ready");
};
