// A robot's bill of materials graph (data/graph/<robot>.yaml, schema/graph.schema.json): what it
// is made of, who designs and supplies each part and where it is built. The robot's on-board
// parts are not entered twice: a component names them (`parts`) and they are read off the robot
// record here. docs/graph.md says what goes in and how an edge is graded.
import { parse } from "yaml";
import { isMakerFile, withMaker } from "./graph-merge";
import { actuators as actuatorRecords, robotRecords, vendorSlug, type RobotRecord, type RobotPart } from "./data";
import { partById } from "./parts";
import { places } from "./places";
import { actuatorHref, partHref, vendorHref } from "./routes";
import { isZh, list, t } from "./i18n";

export type GraphSource = { title: string; url: string; page?: string; type: "maker" | "filing"; extraction?: "text" | "image"; published?: string; retrieved: string };
export type GraphNode = {
  id: string;
  kind: "component" | "org" | "facility";
  name: string;
  /** component only: the component it is a part of; drawn under it */
  within?: string;
  gloss?: string;
  group?: Group;
  parts?: string[];
  note?: string;
  vendor?: string;
  place?: string;
  use?: string;
};
export type Relation = "contains" | "designed_by" | "supplied_by" | "processed_by" | "bought_in" | "made_at" | "alternate_for" | "supplies";
export type Scope = "model" | "series" | "line" | "company";
export type GraphEdge = { from: string; relation: Relation; to?: string; says: string; scope: Scope; period?: string; grade?: "inferred"; source: string; at?: string; column?: string; quote: string; more?: { period?: string; at?: string; quote: string }[]; note?: string; series?: string[] };
export type Graph = { robot: string; sources: Record<string, GraphSource>; nodes: GraphNode[]; edges: GraphEdge[] };

type Group = "joints" | "power" | "computing" | "sensing" | "body";
const GROUPS: { key: Group; label: string }[] = [
  { key: "joints", label: "Joints" },
  { key: "power", label: "Power" },
  { key: "computing", label: "Computing" },
  { key: "sensing", label: "Sensing" },
  { key: "body", label: "Body" },
];

const files = import.meta.glob("../../data/graph/**/*.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
// a maker's shared file (<vendor>/_maker.yaml) is laid over each of its robots' own files
const docs = Object.entries(files).map(([path, raw]) => ({ path, doc: parse(raw) as Graph & { vendor?: string } }));
const makers = new Map(docs.filter((d) => isMakerFile(d.path)).map((d) => [d.doc.vendor!, d.doc] as const));
const graphs = new Map(docs.filter((d) => !isMakerFile(d.path)).map(({ doc }) => [doc.robot, withMaker(doc, makers.get(doc.robot.split("/")[0]))] as const));
export const graphOf = (robotId: string) => graphs.get(robotId);

/** how sure an edge is: the maker says it, or a filing or datasheet shows it */
export type Grade = "stated" | "documented" | "reported";
export const GRADE_LABEL: Record<Grade, string> = { stated: "stated by the maker", documented: "documented in a filing", reported: "from a third party" };
const gradeOf = (type: string): Grade => (type === "filing" ? "documented" : "stated");

/** one thing a source says about a component, as the page prints it */
export type Entry = {
  /** the named thing: a part, a company; absent when the source names none */
  name?: string;
  /** an org's name in Latin letters, beside the name its source prints */
  gloss?: string;
  href?: string;
  says: string;
  grade: Grade;
  /** what the source speaks about, when it is wider than this robot: "all Unitree humanoids" */
  scope?: string;
  period?: string;
  /** the source: a letter into this section's list, or a number into the page's Sources */
  ref: string;
  refHref: string;
  quote: string;
  /** ours, not the source's: what the source leaves out */
  note?: string;
};
export type ComponentRow = { id: string; name: string; note?: string; within?: string; is: Entry[]; design: Entry[]; supply: Entry[] };
export type FigureNode = { id: string; label: string; sub?: string; x: number; y: number; href?: string };
/** a link's line: its grade, or "in" for a part's place in the robot */
export type FigureLink = { from: string; to: string; grade: Grade | "in"; d: string };
export type GraphView = {
  groups: { label: string; rows: ComponentRow[] }[];
  built: (Entry & { place?: string })[];
  /** companies a source lists as supplying the maker, where it names what they sell but no part of a robot */
  others: Entry[];
  sources: { letter: string; title: string; href: string; meta: string }[];
  figure: { w: number; h: number; robotX: number; robotY: number; orgs: FigureNode[]; parts: (FigureNode & { group?: string; within?: string })[]; links: FigureLink[]; unnamed: FigureNode[] };
  counts: { named: number; components: number };
};

const letter = (i: number) => String.fromCharCode(97 + i);

export const graphView = (rec: RobotRecord, vendorName: string): GraphView | null => {
  const g = graphOf(rec.id);
  if (!g) return null;
  const node = new Map(g.nodes.map((n) => [n.id, n] as const));
  const letters = new Map(Object.keys(g.sources).map((k, i) => [k, letter(i)] as const));
  // "the G1 and H1 series": the models a series edge names, as their records call them
  const seriesText = (ids: string[]) => {
    const names = ids.map((id) => robotRecords.find((r) => r.id === id)?.model ?? id).sort();
    return t("the {names} series", { names: list(names) });
  };
  const scopeText = (e: GraphEdge) =>
    e.scope === "model" ? undefined : e.scope === "series" ? seriesText(e.series ?? [rec.id]) : e.scope === "line" ? (isZh() ? t("{vendor}, all {type}", { vendor: vendorName, type: t(`${rec.type.replace("_", " ")}s`) }) : `all ${vendorName} ${rec.type.replace("_", " ")}s`) : t("{vendor}, all products", { vendor: vendorName });
  // every row quoted, each with where it is: "… (p. 8-1-1-138) / 2024: … (p. 8-1-1-138)"
  const quoteText = (e: GraphEdge) =>
    [{ period: undefined, at: [e.at, e.column && `column “${e.column}”`].filter(Boolean).join(", "), quote: e.quote }, ...(e.more ?? [])]
      .map((q) => `${q.period ? `${q.period}: ` : ""}${q.quote}${q.at ? ` (${q.at})` : ""}`)
      .join(" / ");

  const entry = (e: GraphEdge): Entry => {
    const to = e.to ? node.get(e.to) : undefined;
    const named = to && to.kind === "org" && !to.vendor ? to : undefined;
    return {
      name: named?.name ?? (to?.kind === "facility" ? to.name : undefined),
      gloss: named?.gloss,
      says: e.says,
      grade: gradeOf(g.sources[e.source].type),
      scope: scopeText(e),
      period: e.period,
      ref: letters.get(e.source)!,
      refHref: `#chain-source-${letters.get(e.source)}`,
      quote: quoteText(e),
      note: e.note,
    };
  };

  // the robot record's own on-board entries, for the components that point at them
  const recordSources = Object.keys(rec.sources);
  const onBoard = (["chips", "sensors", "models", "software"] as const).flatMap((k) => rec[k] ?? []);
  const fromRecord = (ids: string[]): Entry[] =>
    ids.flatMap((id) =>
      onBoard
        .filter((x: RobotPart) => x.part === id)
        .map((x) => {
          const n = recordSources.indexOf(x.source) + 1;
          return {
            name: partById.get(id)?.name ?? x.label,
            href: partHref(id),
            says: x.where ?? "",
            grade: (rec.sources[x.source]?.type === "vendor" ? "stated" : "reported") as Grade,
            ref: String(n),
            refHref: `#source-${n}`,
            quote: x.quote,
          };
        }),
    );

  const components = g.nodes.filter((n) => n.kind === "component");
  const row = (n: GraphNode): ComponentRow => {
    const out = g.edges.filter((e) => e.from === n.id);
    return {
      id: n.id,
      name: n.name,
      note: n.note,
      within: n.within && components.some((c) => c.id === n.within) ? n.within : undefined,
      is: [...g.edges.filter((e) => e.relation === "contains" && e.to === n.id).map(entry), ...fromRecord(n.parts ?? [])],
      design: out.filter((e) => e.relation === "designed_by" || e.relation === "bought_in").map(entry),
      supply: out.filter((e) => e.relation === "supplied_by" || e.relation === "processed_by").map(entry),
    };
  };
  // the actuators on the robot record lead the joints: the whole unit the rows below take apart. A
  // graph component with the id `actuators` is that row (its design and supply join it), not a second one
  const own = components.find((n) => n.id === "actuators");
  const actuators: ComponentRow | null = rec.actuators?.length
    ? {
        ...(own ? row(own) : { design: [], supply: [] }),
        id: "actuators",
        name: t("Joint actuators"),
        is: rec.actuators.map((x) => {
          const n = recordSources.indexOf(x.source) + 1;
          return { name: x.label, href: x.actuator ? actuatorHref(x.actuator) : undefined, says: x.where ?? "", grade: (rec.sources[x.source]?.type === "vendor" ? "stated" : "reported") as Grade, ref: String(n), refHref: `#source-${n}`, quote: x.quote };
        }),
      }
    : null;
  // a part within another follows it (a chip under the circuit boards it sits on)
  const nest = (rows: ComponentRow[]) => {
    const top = rows.filter((r) => !r.within || !rows.some((x) => x.id === r.within));
    return top.flatMap((r) => [r, ...rows.filter((x) => x.within === r.id)]);
  };
  const groups = GROUPS.map(({ key, label }) => ({ label: t(label), rows: nest([...(key === "joints" && actuators ? [actuators] : []), ...components.filter((n) => n.group === key && !(actuators && n.id === "actuators")).map(row)]) })).filter((x) => x.rows.length);

  const built = g.edges
    .filter((e) => e.relation === "made_at")
    .map((e) => {
      const f = node.get(e.to!)!;
      const p = f.place ? places[f.place] : undefined;
      return { ...entry(e), place: p ? `${p.name}, ${p.country}` : undefined };
    });

  const others = g.edges
    .filter((e) => e.relation === "supplies")
    .map((e) => {
      const o = node.get(e.from)!;
      return { ...entry(e), name: o.name, gloss: o.gloss };
    });

  const sources = Object.entries(g.sources).map(([k, s]) => ({
    letter: letters.get(k)!,
    title: s.title,
    href: s.page ?? s.url,
    meta: [t(s.type === "filing" ? "filing" : "maker"), s.published && t("published {date}", { date: s.published }), t("read {date}", { date: s.retrieved })].filter(Boolean).join(" · "),
  }));

  // ---- the figure: who (left) → specific part → part (middle) → the robot (right). A part within
  // another (a chip on the circuit boards) gets its own column, between the names and its parent.
  const ROW = 30;
  const GAP = 14;
  // the specifics under each part: components within it, then the on-board parts of the robot
  // record that it is (a Jetson under Computers, a Mid-360 under Lidar); a generic part ("CPU")
  // names no product, so it stays in its row's card
  const named = (ids: string[]) => ids.filter((id) => !partById.get(id)?.generic);
  type Spec = { id: string; label: string; href?: string; maker?: string; grade?: Grade };
  const kidsOf = new Map<string, Spec[]>();
  for (const grp of groups)
    for (const r of grp.rows) {
      if (r.within) kidsOf.set(r.within, [...(kidsOf.get(r.within) ?? []), { id: r.id, label: r.name }]);
    }
  for (const n of components) {
    for (const id of named(n.parts ?? [])) {
      const e = fromRecord([id])[0];
      if (!e) continue;
      kidsOf.set(n.id, [...(kidsOf.get(n.id) ?? []), { id: `part-${n.id}-${id}`, label: e.name!, href: e.href, maker: partById.get(id)?.maker, grade: e.grade === "reported" ? "documented" : (e.grade as Grade) }]);
    }
  }
  const nested = kidsOf.size > 0;
  const X = nested ? { org: 300, specL: 440, specR: 640, partL: 700, partR: 900, robot: 1040 } : { org: 300, specL: 400, specR: 600, partL: 400, partR: 600, robot: 760 };
  const W = X.robot + 200;
  // parts with a supplier line of their own (a maker or seller, a "not named" stub, the actuators' vendors)
  const direct = new Set([...g.edges.filter((e) => ["designed_by", "supplied_by", "processed_by", "bought_in"].includes(e.relation)).map((e) => e.from), ...(actuators && rec.actuators?.length ? [actuators.id] : [])]);
  const laneY = new Map<string, number>();
  let y = 20;
  const partY = new Map<string, number>();
  const parts: GraphView["figure"]["parts"] = [];
  // a part with specifics takes a band as tall as their stack, centred in it, so no other part's
  // line has to cross the specifics' column at a box
  for (const grp of groups) {
    const top = grp.rows.filter((r) => !r.within);
    for (const r of top) {
      const kids = kidsOf.get(r.id) ?? [];
      // a part with specifics and suppliers of its own keeps an empty lane atop its band for their lines
      const own = kids.length > 0 && direct.has(r.id);
      const band = Math.max(1, kids.length + (own ? 1 : 0));
      if (kids.length && r !== top[0]) y += GAP / 2;
      if (own) laneY.set(r.id, y);
      partY.set(r.id, y + ((band - 1) * ROW) / 2);
      parts.push({ id: r.id, label: r.name, x: X.partL, y: partY.get(r.id)!, group: r === top[0] ? grp.label : undefined });
      kids.forEach((k, i) => {
        const ky = y + (i + (own ? 1 : 0)) * ROW;
        partY.set(k.id, ky);
        parts.push({ id: k.id, label: k.label, href: k.href, x: X.specL, y: ky, within: r.id });
      });
      y += band * ROW + (kids.length ? GAP / 2 : 0);
    }
    y += GAP;
  }
  const middleH = y - GAP;
  const partsH = middleH;

  // the left column: the maker, each named supplier, and one "not named" stub per bought-in part
  type Left = { id: string; label: string; sub?: string; href?: string; to: { part: string; grade: Grade }[] };
  const left = new Map<string, Left>();
  const strongest = (a: Grade, b: Grade): Grade => (a === "stated" || b === "stated" ? "stated" : "documented");
  const join = (l: Left, part: string, grade: Grade) => {
    const had = l.to.find((t) => t.part === part);
    if (had) had.grade = strongest(had.grade, grade);
    else l.to.push({ part, grade });
  };
  // the on-board parts' makers (NVIDIA, Livox), from the parts' own records, each joined to its
  // part in the specifics column; on the graph's org when it is the same company
  for (const ks of kidsOf.values())
    for (const k of ks) {
      if (!k.maker) continue;
      const org = g.nodes.find((n) => n.kind === "org" && [n.name, n.gloss].some((s) => s?.toLowerCase() === k.maker!.toLowerCase()));
      const id = org?.id ?? `maker-${k.maker.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      if (!left.has(id)) left.set(id, { id, label: org ? (org.gloss ?? org.name) : k.maker, href: org?.vendor ? vendorHref(org.vendor) : undefined, to: [] });
      join(left.get(id)!, k.id, k.grade ?? "documented");
    }
  // the joint actuators: each actuator record's vendor, on the maker's node when it is the same company
  if (actuators)
    for (const x of rec.actuators ?? []) {
      const a = x.actuator ? actuatorRecords.find((r) => r.id === x.actuator) : undefined;
      if (!a) continue;
      const slug = vendorSlug(a);
      const org = g.nodes.find((n) => n.kind === "org" && n.vendor === slug);
      const id = org?.id ?? `vendor-${slug}`;
      if (!left.has(id)) left.set(id, { id, label: org ? (org.gloss ?? org.name) : a.vendor, href: vendorHref(slug), to: [] });
      join(left.get(id)!, actuators.id, rec.sources[x.source]?.type === "vendor" ? "stated" : "documented");
    }
  for (const e of g.edges) {
    if (!partY.has(e.from)) continue;
    const grade = gradeOf(g.sources[e.source].type);
    if (e.relation === "bought_in") {
      // a part with a named seller needs no stub
      if (g.edges.some((x) => x.from === e.from && x.relation === "supplied_by") || named(node.get(e.from)?.parts ?? []).length) continue;
      const id = `unnamed-${e.from}`;
      if (!left.has(id)) left.set(id, { id, label: t("bought, seller not named"), to: [] });
      join(left.get(id)!, e.from, grade);
      continue;
    }
    if (!e.to || !["designed_by", "supplied_by", "processed_by"].includes(e.relation)) continue;
    const o = node.get(e.to)!;
    if (!left.has(o.id)) left.set(o.id, { id: o.id, label: o.gloss ?? o.name, href: o.vendor ? vendorHref(o.vendor) : undefined, to: [] });
    join(left.get(o.id)!, e.from, grade);
  }
  // order the left column by where its parts sit, so links cross as little as they can
  const mean = (l: Left) => l.to.reduce((s, t) => s + partY.get(t.part)!, 0) / l.to.length;
  const lefts = [...left.values()].sort((a, b) => mean(a) - mean(b) || partY.get(a.to[0].part)! - partY.get(b.to[0].part)!);
  // each name sits as near its parts' middle as it can while staying STEP from the next: least
  // squares under that gap, which is a monotone fit of (mean - i·STEP), pooled block by block
  const STEP = 24;
  const bottom = Math.max(partsH - ROW, 20 + (lefts.length - 1) * STEP);
  const blocks: { sum: number; n: number }[] = [];
  lefts.forEach((l, i) => {
    blocks.push({ sum: mean(l) - i * STEP, n: 1 });
    while (blocks.length > 1 && blocks.at(-2)!.sum / blocks.at(-2)!.n > blocks.at(-1)!.sum / blocks.at(-1)!.n) {
      const b = blocks.pop()!;
      blocks.at(-1)!.sum += b.sum;
      blocks.at(-1)!.n += b.n;
    }
  });
  const hi = bottom - (lefts.length - 1) * STEP;
  const ys = blocks.flatMap((b) => Array(b.n).fill(Math.min(hi, Math.max(20, b.sum / b.n)))).map((z, i) => z + i * STEP);
  const leftY = new Map(lefts.map((l, i) => [l.id, ys[i]] as const));
  const h = Math.max(partsH - ROW, bottom) + 40;
  const curve = (x1: number, y1: number, x2: number, y2: number) => `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`;
  const specs = new Set(parts.filter((p) => p.within).map((p) => p.id));
  const links: FigureLink[] = lefts.flatMap((l) => l.to.map((t) => ({ from: l.id, to: t.part, grade: t.grade, d: specs.has(t.part) || !nested ? curve(X.org + 8, leftY.get(l.id)!, specs.has(t.part) ? X.specL : X.partL, partY.get(t.part)!) : laneY.has(t.part) ? `${curve(X.org + 8, leftY.get(l.id)!, X.specL, laneY.get(t.part)!)}H${X.specR}${curve(X.specR, laneY.get(t.part)!, X.partL, partY.get(t.part)!).replace(/^M[^C]*/, "")}` : `${curve(X.org + 8, leftY.get(l.id)!, X.specL, partY.get(t.part)!)}H${X.partL}` })));
  // (a name's line to a part in the middle crosses the specifics' column level, at that part's height)
  const robotY = middleH / 2;
  for (const p of parts)
    links.push(
      p.within
        ? { from: p.id, to: p.within, grade: "in", d: curve(X.specR, p.y, X.partL, partY.get(p.within)!) }
        : { from: p.id, to: "robot", grade: "in", d: curve(X.partR, p.y, X.robot, robotY) },
    );

  const figNode = (l: Left): FigureNode => ({ id: l.id, label: l.label, sub: l.sub, x: X.org, y: leftY.get(l.id)!, href: l.href });
  return {
    groups,
    built,
    others,
    sources,
    figure: { w: W, h, robotX: X.robot, robotY, orgs: lefts.filter((l) => !l.id.startsWith("unnamed-")).map(figNode), unnamed: lefts.filter((l) => l.id.startsWith("unnamed-")).map(figNode), parts, links },
    counts: { named: lefts.filter((l) => !l.id.startsWith("unnamed-")).length, components: components.length },
  };
};

/** a company a robot's sources name as designing, supplying or processing something for it, and where on the robot's page */
export type NamedSupplier = { name: string; gloss?: string; says: string; anchor: string };
/** the named companies in a robot's supply chain that have no page of their own: for the find box and the maker's page */
export const namedSuppliers = (rec: RobotRecord, vendorName: string): NamedSupplier[] => {
  const view = graphView(rec, vendorName);
  if (!view) return [];
  const seen = new Map<string, NamedSupplier>();
  const add = (e: Entry, anchor: string) => {
    // a company with a page is already found under its own name
    if (!e.name || e.href || seen.has(e.name)) return;
    seen.set(e.name, { name: e.name, gloss: e.gloss, says: e.says, anchor });
  };
  for (const g of view.groups) for (const r of g.rows) for (const e of [...r.design, ...r.supply]) add(e, `part-${r.id}`);
  for (const e of view.others) add(e, "also-supplying");
  return [...seen.values()];
};
