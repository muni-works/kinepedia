// A maker's shared graph file (data/graph/<vendor>/_maker.yaml, docs/graph.md) laid over one of
// its robots' graphs. What a filing says about the whole company or a whole line is entered once
// there, with the robots it is entered for (`applies_to`); a robot's own file keeps what is said
// of that model. The page loader, the validator and the change log all read a robot's graph
// through this, so there is one answer to "what does this robot's graph hold".
// No imports: scripts/ and src/ both use it.

type Edge = { from: string; to?: string; source: string; scope?: string; applies_to?: string[]; series?: string[] };
type Doc = { robot?: string; vendor?: string; sources: Record<string, unknown>; nodes: { id: string }[]; edges: Edge[] };

export const MAKER_FILE = "_maker";

/** is this graph file (a path or a path without its extension) a maker's shared file? */
export const isMakerFile = (path: string) => /(^|\/)_maker(\.yaml)?$/.test(path);

/**
 * The robot's graph with the maker's edges entered for it, after its own. A maker's node or
 * source comes along only when an edge of this robot uses it, so one robot never shows another's
 * suppliers. `applies_to` is dropped: on a robot's graph every edge is that robot's.
 * `maker` as an end (an org that `supplies` the maker, part not named) is no node, like `robot`.
 */
export const withMaker = <G extends Doc>(g: G, maker: Doc | undefined): G => {
  if (!maker || !g.robot) return g;
  // a `series` edge keeps the robots it names, for the page to print ("the G1 and H1 series")
  const shared = maker.edges.filter((e) => e.applies_to?.includes(g.robot!)).map(({ applies_to, ...e }) => (e.scope === "series" ? { ...e, series: applies_to } : e));
  const edges = [...g.edges, ...shared];
  const ends = new Set(edges.flatMap((e) => (e.to ? [e.from, e.to] : [e.from])));
  const cited = new Set(shared.map((e) => e.source));
  return {
    ...g,
    sources: { ...g.sources, ...Object.fromEntries(Object.entries(maker.sources).filter(([k]) => cited.has(k))) },
    nodes: [...g.nodes, ...maker.nodes.filter((n) => ends.has(n.id))],
    edges,
  };
};
