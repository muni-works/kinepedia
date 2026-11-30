// Builds the hosted 3D models.
//
//   cad-src/step/<vendor>__<model>.step   vendor STEP files (git-ignored; see research/cad.json for sources)
//   → vcad import + export                 cad-src/vcad/*.vcad, cad-src/glb/*.glb (git-ignored)
//   → gltf-transform optimize (meshopt)    public/models/<vendor>/<model>.glb
//     (no simplification: it collapses thin housing walls and makes assemblies look exploded)
//   → src/data/models.json                 manifest the detail pages read
//
// Run: VCAD=/path/to/vcad node research/models.mjs [--skip-vcad]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { homedir } from "node:os";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const src = join(repo, "cad-src");
const vcad = process.env.VCAD ?? join(homedir(), "Developer/vcad/.claude/worktrees/actuator-wiki/target/release/vcad");
const skipVcad = process.argv.includes("--skip-vcad");
const cad = JSON.parse(readFileSync(join(repo, "research/cad.json"), "utf8"));

const label = (url) => {
  const u = new URL(url);
  return decodeURIComponent(u.searchParams.get("dn") ?? basename(u.pathname));
};

const manifest = {};
for (const file of readdirSync(join(src, "step")).filter((f) => f.endsWith(".step")).sort()) {
  const stem = basename(file, ".step");
  const id = stem.replace("__", "/");
  const glb = join(src, "glb", `${stem}.glb`);
  if (!skipVcad) {
    mkdirSync(join(src, "vcad"), { recursive: true });
    mkdirSync(join(src, "glb"), { recursive: true });
    execFileSync(vcad, ["import", join(src, "step", file), join(src, "vcad", `${stem}.vcad`)], { stdio: "inherit" });
    execFileSync(vcad, ["export", join(src, "vcad", `${stem}.vcad`), glb], { stdio: "inherit" });
  }
  if (!existsSync(glb)) {
    console.warn(`skip ${id}: no GLB`);
    continue;
  }
  const out = join(repo, "public/models", `${id}.glb`);
  mkdirSync(dirname(out), { recursive: true });
  execFileSync("npx", ["gltf-transform", "optimize", glb, out, "--compress", "meshopt", "--texture-compress", "false", "--simplify", "false"], {
    cwd: repo,
    stdio: ["ignore", "ignore", "inherit"],
  });
  const source = cad[id]?.[0]?.url;
  manifest[id] = { glb: `/models/${id}.glb`, source: source ? label(source) : basename(file) };
  console.log(`${id}\t${(statSync(glb).size / 1e6).toFixed(1)} MB → ${(statSync(out).size / 1e3).toFixed(0)} KB`);
}

writeFileSync(join(repo, "src/data/models.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`${Object.keys(manifest).length} models`);
