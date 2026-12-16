// Papers that name hardware on the site (data/papers/<yyyy-mm>.yaml, written by scripts/papers.ts;
// docs/papers.md). A paper links to arXiv; we keep its title, authors, date and, per record
// it names, the one abstract sentence that names it and what that sentence supports:
//   hardware    the sentence says the authors ran it: real-world experiments, deployed on it
//   simulation  the sentence puts it in simulation only
//   mention     named, but nothing in the sentence says they used it
// "Papers using X" counts only hardware; every page shows the grade beside each paper.
import { existsSync } from "node:fs";
import { parse } from "yaml";
import type { Pic } from "./pics";
import { actuators, parts, shortVendor } from "./data";
import { robots } from "./robots";
import { hands, handName } from "./hands";
import { drivers, driverName } from "./drivers";
import { teleop, fullName as teleopName } from "./teleop";
import { actuatorHref, driverHref, handHref, paperHref, partHref, robotHref, teleopHref } from "./routes";

export type PaperGrade = "hardware" | "simulation" | "mention";
export type PaperMatch = { record: string; grade: PaperGrade; quote: string; variant_stated?: false };
export type Paper = {
  id: string;
  date: string;
  title: string;
  authors: string[];
  categories: string[];
  doi?: string;
  venue?: string;
  matches: PaperMatch[];
};

export const GRADE_LABEL: Record<PaperGrade, string> = { hardware: "used on hardware", simulation: "in simulation", mention: "mentioned" };
export const GRADE_WORD: Record<PaperGrade, string> = { hardware: "hardware", simulation: "simulation", mention: "mention" };
export const GRADE_NOTE: Record<PaperGrade, string> = {
  hardware: "the abstract says the authors ran it: real-world experiments, deployment, or the platform they built on",
  simulation: "the abstract puts it in simulation only",
  mention: "named in the abstract, with nothing saying the authors used it",
};

const files = import.meta.glob("../../data/papers/*.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

export const papers: Paper[] = Object.entries(files)
  .filter(([path]) => /\/\d{4}-\d{2}\.yaml$/.test(path))
  .flatMap(([, raw]) => (parse(raw) as Paper[] | null) ?? [])
  .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

export const arxivHref = (id: string) => `https://arxiv.org/abs/${id}`;

/** "Franka" + "Franka Research 3" is "Franka Research 3"; "NVIDIA" + "Jetson Orin NX" is both */
const withMaker = (maker: string | undefined, model: string) => (!maker || model.toLowerCase().startsWith(maker.toLowerCase()) ? model : `${maker} ${model}`);
/** a record's name and page, by its paper key ("robot:unitree/g1") */
const names = new Map<string, { name: string; href: string; kind: string }>();
for (const r of robots) if (r.record) names.set(`robot:${r.record.id}`, { name: withMaker(shortVendor(r.record.vendor), r.name), href: robotHref(r.slug), kind: "robot" });
for (const a of actuators) names.set(`actuator:${a.id}`, { name: withMaker(shortVendor(a.vendor), `${a.model}${a.variant ? ` ${a.variant}` : ""}`), href: actuatorHref(a.id), kind: "actuator" });
for (const h of hands) names.set(`hand:${h.id}`, { name: handName(h), href: handHref(h.id), kind: "hand" });
for (const d of drivers) names.set(`driver:${d.id}`, { name: driverName(d), href: driverHref(d.id), kind: "driver" });
for (const t of teleop) names.set(`teleop:${t.id}`, { name: teleopName(t), href: teleopHref(t.id), kind: "teleop" });
for (const p of parts) if (!p.generic) names.set(`part:${p.id}`, { name: withMaker(p.maker, p.name), href: partHref(p.id), kind: "part" });

export const recordOf = (key: string) => names.get(key);
export const KIND_WORD: Record<string, string> = { robot: "robot", actuator: "actuator", hand: "hand", driver: "driver", teleop: "teleop", part: "part" };

/** papers naming a record, newest first; only matches whose record still exists count */
const byRecord = new Map<string, { paper: Paper; match: PaperMatch }[]>();
for (const p of papers) for (const m of p.matches) if (names.has(m.record)) byRecord.set(m.record, [...(byRecord.get(m.record) ?? []), { paper: p, match: m }]);
export const papersFor = (key: string) => byRecord.get(key) ?? [];
export const recordsWithPapers = () => [...byRecord.keys()];

/** the newest paper date on file: "now" for trending, so the build never depends on the clock */
export const latestPaper = papers[0]?.date ?? "";
const daysBefore = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10);

export type Trend = { key: string; name: string; href: string; kind: string; recent: number; before: number; hardware: number; total: number };
/** records by papers in the last `days` days (on hardware first), against the `days` before */
export const trending = (days = 30): Trend[] => {
  if (!latestPaper) return [];
  const from = daysBefore(latestPaper, days);
  const prior = daysBefore(latestPaper, 2 * days);
  return [...byRecord.entries()]
    .map(([key, list]) => {
      const rec = names.get(key)!;
      const recent = list.filter((x) => x.paper.date > from);
      return {
        key,
        ...rec,
        recent: recent.length,
        hardware: recent.filter((x) => x.match.grade === "hardware").length,
        before: list.filter((x) => x.paper.date > prior && x.paper.date <= from).length,
        total: list.length,
      };
    })
    .filter((t) => t.recent > 0)
    // records the papers can't tell apart (Go2 Air and Go2 Pro: "a Unitree Go2") share one row
    .reduce<Trend[]>((out, t) => {
      const same = out.find((o) => o.kind === t.kind && papersFor(o.key).map((x) => x.paper.id).join() === papersFor(t.key).map((x) => x.paper.id).join());
      if (same) same.name = `${same.name} / ${t.name.split(" ").filter((w) => !same.name.includes(w)).join(" ") || t.name}`;
      else out.push({ ...t });
      return out;
    }, [])
    .sort((a, b) => b.hardware - a.hardware || b.recent - a.recent || a.name.localeCompare(b.name));
};

/** "Ziwen Zhuang, Haoyang Weng, Xinyu Liu and 7 more" */
export const authorLine = (p: Paper, n = 3) => (p.authors.length > n ? `${p.authors.slice(0, n).join(", ")} and ${p.authors.length - n} more` : p.authors.join(", "));
/** every author: "A, B and C" */
export const allAuthors = (p: Paper) => (p.authors.length > 1 ? `${p.authors.slice(0, -1).join(", ")} and ${p.authors.at(-1)}` : (p.authors[0] ?? ""));
export { paperHref };

/** a paper's matches grouped by the sentence they quote (one sentence often names several records),
 *  in the order given; the grade is part of the key, since one sentence can grade two names apart */
export type QuoteGroup = { quote: string; grade: PaperGrade; matches: PaperMatch[] };
export const quoteGroups = (ms: PaperMatch[]): QuoteGroup[] => {
  const out: QuoteGroup[] = [];
  for (const m of ms) {
    const g = out.find((x) => x.quote === m.quote && x.grade === m.grade);
    if (g) g.matches.push(m);
    else out.push({ quote: m.quote, grade: m.grade, matches: [m] });
  }
  return out;
};
/** the tooltip lines for a paper's quotes: "Unitree G1, Unitree H1 (hardware): “…”" */
export const quoteLines = (ms: PaperMatch[]) => quoteGroups(ms).map((g) => `${g.matches.map((m) => recordOf(m.record)?.name).join(", ")} (${GRADE_WORD[g.grade]}): “${g.quote}”`);

/** page 1 of the paper, small (scripts/paper-pages.mjs): public/images/papers/<id>.webp, where made */
export const PAGE_W = 320;
export const paperPic = (id: string): Pic | null => {
  const src = `/images/papers/${id.replace("/", "_")}.webp`;
  return existsSync(`public${src}`) ? { src, studio: true } : null;
};

/** a title without its TeX: "Kin-$\\Pi$: ..." → "Kin-Π: ...", "$π_{0.5}$" → "π0.5" */
const TEX: Record<string, string> = { Pi: "Π", pi: "π", Psi: "Ψ", psi: "ψ", zeta: "ζ", alpha: "α", beta: "β", times: "×", mu: "μ", Delta: "Δ", delta: "δ", lambda: "λ", sigma: "σ", Sigma: "Σ", theta: "θ", phi: "φ", Phi: "Φ", omega: "ω", Omega: "Ω", epsilon: "ε", rho: "ρ", tau: "τ" };
export const plainTitle = (t: string) =>
  t
    .replace(/\$([^$]*)\$/g, (_, m: string) => m.replace(/\\([A-Za-z]+)/g, (x, w: string) => TEX[w] ?? w).replace(/[_^]\{([^}]*)\}/g, "$1").replace(/[_^{}]/g, ""))
    .replace(/\\([%&_#])/g, "$1");
