// Builds the exploded line plates on robot pages from the makers' own published robot models.
//
//   <checkout>/robots/<dir>/<file>.urdf + meshes   a maker's robot description (URDF + STL per link)
//   → public/plates/<robot-slug>.glb               one node per link, placed with every joint at zero,
//                                                   welded and meshopt-compressed (no simplification)
//   → src/data/plates.json                         per robot: where the model came from, and every link
//                                                   with its parent, mass, joint and torque limit, all
//                                                   read from the URDF
//
// Only models whose moving-joint count matches the robot's record are listed, so the plate is the
// robot the page is about. Sources are in PLATES below.
//
// Run: UNITREE_ROS=/path/to/unitree_ros node research/plates.mjs
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const checkout = process.env.UNITREE_ROS;
if (!checkout || !existsSync(checkout)) throw new Error("set UNITREE_ROS to a checkout of github.com/unitreerobotics/unitree_ros");
const commit = execFileSync("git", ["-C", checkout, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const SOURCE = { repo: "unitreerobotics/unitree_ros", license: "BSD-3-Clause", holder: "Unitree Robotics", commit };

// the robot the front page draws (components/Hero.astro), which gets a lighter copy too
const HERO = "unitree-g1";

// robot slug → the description it is drawn from
const PLATES = {
  "unitree-h2": "robots/h2_description/H2.urdf",
  "unitree-h2-x": "robots/h2x_description/h2x.urdf",
  "unitree-g1": "robots/g1_description/g1_23dof.urdf",
  "unitree-r1": "robots/r1_description/R1.urdf",
  "unitree-h1": "robots/h1_description/urdf/h1.urdf",
};

// --- URDF, read with patterns: flat <link> and <joint> elements under <robot>
const attr = (tag, name) => tag?.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
const nums = (s) => (s ?? "0 0 0").trim().split(/\s+/).map(Number);
const first = (xml, tag) => xml.match(new RegExp(`<${tag}\\b[^>]*/?>`))?.[0];
const mul = (a, b) => {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
};
// a pose as a column-major 4×4: URDF rpy is fixed-axis roll, pitch, yaw, so R = Rz(yaw) Ry(pitch) Rx(roll)
const pose = (origin) => {
  const [x, y, z] = nums(attr(origin, "xyz"));
  const [r, p, w] = nums(attr(origin, "rpy"));
  const [cr, sr, cp, sp, cw, sw] = [Math.cos(r), Math.sin(r), Math.cos(p), Math.sin(p), Math.cos(w), Math.sin(w)];
  return [cw * cp, sw * cp, -sp, 0, cw * sp * sr - sw * cr, sw * sp * sr + cw * cr, cp * sr, 0, cw * sp * cr + sw * sr, sw * sp * cr - cw * sr, cp * cr, 0, x, y, z, 1];
};
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

// --- binary STL → welded positions and indices
const readStl = (file) => {
  const buf = readFileSync(file);
  const count = buf.readUInt32LE(80);
  if (84 + count * 50 !== buf.length) throw new Error(`${file}: not a binary STL`);
  const seen = new Map();
  const positions = [];
  const indices = new Uint32Array(count * 3);
  for (let t = 0; t < count; t++)
    for (let v = 0; v < 3; v++) {
      const at = 84 + t * 50 + 12 + v * 12;
      const key = buf.toString("latin1", at, at + 12);
      let i = seen.get(key);
      if (i === undefined) {
        i = positions.length / 3;
        seen.set(key, i);
        positions.push(buf.readFloatLE(at), buf.readFloatLE(at + 4), buf.readFloatLE(at + 8));
      }
      indices[t * 3 + v] = i;
    }
  return { positions: new Float32Array(positions), indices };
};

const io = new NodeIO();
const manifest = {};
mkdirSync(join(repo, "public/plates"), { recursive: true });
mkdirSync(join(repo, "cad-src/plates"), { recursive: true });

for (const [slug, path] of Object.entries(PLATES)) {
  const urdfFile = join(checkout, path);
  const base = dirname(urdfFile);
  const xml = readFileSync(urdfFile, "utf8").replace(/<!--[\s\S]*?-->/g, "");
  const links = [...xml.matchAll(/<link\b[^>]*name="([^"]+)"[^>]*?(?:\/>|>([\s\S]*?)<\/link>)/g)].map((m) => ({ name: m[1], body: m[2] ?? "" }));
  const joints = [...xml.matchAll(/<joint\b([^>]*)>([\s\S]*?)<\/joint>/g)].map((m) => ({
    name: attr(m[1], "name"),
    type: attr(m[1], "type"),
    parent: attr(first(m[2], "parent"), "link"),
    child: attr(first(m[2], "child"), "link"),
    origin: first(m[2], "origin"),
    effort: Number(attr(first(m[2], "limit"), "effort")) || undefined,
  }));
  const jointTo = new Map(joints.map((j) => [j.child, j]));
  const world = new Map();
  const place = (name) => {
    if (!world.has(name)) {
      const j = jointTo.get(name);
      world.set(name, j ? mul(place(j.parent), pose(j.origin)) : IDENTITY);
    }
    return world.get(name);
  };

  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene(slug);
  const material = doc.createMaterial("paper");
  const out = [];
  for (const link of links) {
    const visual = link.body.match(/<visual\b[\s\S]*?<\/visual>/)?.[0];
    const mesh = attr(first(visual ?? "", "mesh"), "filename");
    const mass = Number(attr(first(link.body.match(/<inertial\b[\s\S]*?<\/inertial>/)?.[0] ?? "", "mass"), "value")) || 0;
    // the nearest ancestor that is drawn: a part moves away from that one when exploded
    let parent = jointTo.get(link.name)?.parent;
    const drawn = (n) => links.find((l) => l.name === n)?.body.includes("<visual");
    while (parent && !drawn(parent)) parent = jointTo.get(parent)?.parent;
    const j = jointTo.get(link.name);
    if (!mesh) {
      if (mass) out.push({ name: link.name, mass, drawn: false });
      continue;
    }
    const file = join(base, mesh.replace(/^package:\/\/[^/]+\//, "../"));
    const stl = [file, join(base, mesh.replace(/^package:\/\/[^/]+\//, ""))].find(existsSync);
    if (!stl || !/\.stl$/i.test(stl)) throw new Error(`${slug}: ${mesh} is not an STL beside the URDF`);
    const { positions, indices } = readStl(stl);
    const prim = doc
      .createPrimitive()
      .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(positions).setBuffer(buffer))
      .setIndices(doc.createAccessor().setType("SCALAR").setArray(indices).setBuffer(buffer))
      .setMaterial(material);
    scene.addChild(doc.createNode(link.name).setMesh(doc.createMesh(link.name).addPrimitive(prim)).setMatrix(mul(place(link.name), pose(first(visual, "origin")))));
    out.push({ name: link.name, parent, mass, drawn: true, ...(j && j.type !== "fixed" ? { joint: j.name, ...(j.effort ? { effort: j.effort } : {}) } : {}) });
  }

  const raw = join(repo, "cad-src/plates", `${slug}.glb`);
  const glb = join(repo, "public/plates", `${slug}.glb`);
  await io.write(raw, doc);
  execFileSync("npx", ["gltf-transform", "optimize", raw, glb, "--compress", "meshopt", "--texture-compress", "false", "--simplify", "false", "--join", "false", "--flatten", "false", "--instance", "false", "--palette", "false", "--prune", "false"], {
    cwd: repo,
    stdio: ["ignore", "ignore", "inherit"],
  });
  // the front page's drawing is small, so it gets a lighter copy: simplified to a sixth of the
  // triangles (an edge may move 0.5% of the part's size), a fifth of the bytes, the same at that size
  const lite = slug === HERO ? join(repo, "public/plates", `${slug}.lite.glb`) : null;
  if (lite) {
    const simple = join(repo, "cad-src/plates", `${slug}.lite.glb`);
    execFileSync("npx", ["gltf-transform", "simplify", glb, simple, "--ratio", "0.15", "--error", "0.005"], { cwd: repo, stdio: ["ignore", "ignore", "inherit"] });
    execFileSync("npx", ["gltf-transform", "meshopt", simple, lite], { cwd: repo, stdio: ["ignore", "ignore", "inherit"] });
  }
  manifest[slug] = {
    glb: `/plates/${slug}.glb`,
    source: { ...SOURCE, path },
    joints: joints.filter((j) => j.type === "revolute" || j.type === "continuous" || j.type === "prismatic").length,
    links: out,
    ...(lite ? { lite: `/plates/${slug}.lite.glb` } : {}),
  };
  console.log(`${slug}\t${out.filter((l) => l.drawn).length} parts, ${manifest[slug].joints} joints\t${(statSync(raw).size / 1e6).toFixed(1)} MB → ${(statSync(glb).size / 1e3).toFixed(0)} KB`);
}

writeFileSync(join(repo, "src/data/plates.json"), JSON.stringify(manifest) + "\n");
console.log(`${Object.keys(manifest).length} plates`);
