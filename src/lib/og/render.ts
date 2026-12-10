// Draws one link-preview card (1200 × 630 PNG) for a page. Satori sets the type and the frame;
// sharp draws the pictures, because a studio shot has to be multiplied into the paper (satori has
// no blend modes) and the photos are webp. Pilot Light, as on the site: paper ground, ink, IBM
// Plex, square corners, sentence case, and no orange (a picture has no focus or hover).
//
// Files are read from the project root (process.cwd()): during a build this module runs from a
// bundled chunk, so a path relative to the module would point into dist.
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import satori from "satori";
import sharp from "sharp";
import { onWhite, type Pic } from "../pics";
import { cardKey, type Card } from "./cards";

export const W = 1200;
export const H = 630;

const C = {
  bg: "#f3eee4",
  surface: "#fbf8f2",
  raised: "#e9e2d5",
  line: "#d9cfbf",
  text: "#1a140e",
  label: "#655644",
  faint: "#8a7a64",
};

const root = process.cwd();
const font = (family: string, file: string) => readFileSync(join(root, "node_modules/@fontsource", family, "files", file));

type Weight = 400 | 500 | 600;
type FontDef = { name: string; data: Buffer; weight: Weight; style: "normal" };
let fonts: FontDef[] | null = null;
const loadFonts = (): FontDef[] => {
  if (fonts) return fonts;
  const out: FontDef[] = [];
  const add = (name: string, family: string, weight: Weight, subsets: string[]) => {
    for (const s of subsets) {
      const file = `${family}-${s}-${weight}-normal.woff`;
      if (existsSync(join(root, "node_modules/@fontsource", family, "files", file))) out.push({ name, data: font(family, file), weight, style: "normal" });
    }
  };
  for (const w of [400, 500, 600] as const) add("Plex Sans", "ibm-plex-sans", w, ["latin", "latin-ext", "greek"]);
  for (const w of [400, 500] as const) add("Plex Mono", "ibm-plex-mono", w, ["latin", "latin-ext"]);
  add("Plex Serif", "ibm-plex-serif", 400, ["latin", "latin-ext"]);
  fonts = out;
  return out;
};

// ---------- a tiny element builder for satori (no JSX in a .ts file) ----------

type Node = { type: string; props: Record<string, unknown> & { children?: unknown } };
const h = (type: string, style: Record<string, unknown>, ...children: unknown[]): Node => ({
  type,
  props: { style: { display: "flex", ...style }, children: children.flat().filter((c) => c !== null && c !== undefined && c !== false) },
});
const text = (style: Record<string, unknown>, s: string) => h("div", style, s);

// ---------- layout ----------

// Sized for a phone first: a link preview there is ~375 px wide, a third of the card, so nothing is
// set under 24 px (8 px on the phone), the title and the numbers are large, and the page's address
// is left out (every app shows the domain under the card).
const PAD = 56;
/** the picture panel on the right of a card that has one */
const MEDIA = { x: 680, w: W - 680 };
const MIN = 24;

/** the title's size: as large as its length allows */
/** Plex Sans semibold runs ~0.56 em a character, the serif ~0.5 */
const fitsOneLine = (s: string, size: number, col: number, serif: boolean) => s.length * size * (serif ? 0.5 : 0.56) <= col;

const titleSize = (s: string, wide: boolean, serif: boolean, oneLine = false) => {
  const n = s.length;
  const scale = serif ? 1.04 : 1;
  const size = Math.round((wide ? (n <= 20 ? 112 : n <= 34 ? 92 : n <= 56 ? 76 : 64) : n <= 12 ? 100 : n <= 20 ? 84 : n <= 32 ? 72 : 60) * scale);
  // never break inside a word: the longest one has to fit the column (Plex at ~0.6 em a character)
  const longest = Math.max(...s.split(/\s+/).map((w) => w.length));
  const col = wide ? W - PAD * 2 : MEDIA.x - PAD * 2;
  const fit = Math.min(size, Math.floor(col / (longest * 0.6)));
  return oneLine ? Math.min(fit, Math.floor(col / (s.length * (serif ? 0.5 : 0.56)))) : fit;
};

/** an eyebrow kept to one line: trailing " · tag" parts drop off until it fits */
const oneLineEyebrow = (s: string, col: number) => {
  let parts = s.split(" · ");
  while (parts.length > 1 && parts.join(" · ").length * 32 * 0.52 > col) parts = parts.slice(0, -1);
  return parts.join(" · ");
};

const mark = h(
  "div",
  { width: 40, height: 40, background: C.text, alignItems: "center", justifyContent: "center" },
  h("div", { width: 18, height: 18, border: `4px solid ${C.bg}` }),
);

const header = (card: Card) =>
  h(
    "div",
    { alignItems: "center", justifyContent: "space-between" },
    h("div", { alignItems: "center", gap: 16 }, mark, text({ fontFamily: "Plex Sans", fontWeight: 600, fontSize: 36, color: C.text, letterSpacing: -0.3 }, "Kinepedia")),
    card.sources ? text({ fontFamily: "Plex Mono", fontWeight: 400, fontSize: 26, color: C.label }, `${card.sources} ${card.sources === 1 ? "source" : "sources"}`) : null,
  );

/** as large as fits the cell on one line (Plex Mono is 0.6 em a character), never larger than base */
const valueSize = (v: string, wide: boolean, cellW: number) => Math.max(MIN + 6, Math.min(wide ? 68 : 60, Math.floor(cellW / (v.length * 0.6))));

const specGrid = (card: Card, wide: boolean) => {
  const specs = (card.specs ?? []).filter((s) => s.v).slice(0, 4);
  if (!specs.length) return null;
  const cols = wide ? specs.length : Math.min(2, specs.length);
  const width = wide ? W - PAD * 2 : MEDIA.x - PAD * 2;
  const cellW = Math.floor((width - (cols - 1) * 32) / cols);
  return h(
    "div",
    { flexWrap: "wrap", columnGap: 32, rowGap: 18, width },
    specs.map((s) =>
      h(
        "div",
        { flexDirection: "column", width: cellW, borderTop: `3px solid ${C.text}`, paddingTop: 8 },
        text({ fontFamily: "Plex Mono", fontWeight: 400, fontSize: MIN, color: C.label }, s.k),
        h(
          "div",
          { alignItems: "baseline", gap: 8 },
          text({ fontFamily: "Plex Mono", fontWeight: 500, fontSize: valueSize(s.v, wide, cellW - (s.u ? s.u.length * 17 + 8 : 0)), lineHeight: 1.1, color: C.text, letterSpacing: -1.5 }, s.v),
          s.u ? text({ fontFamily: "Plex Mono", fontWeight: 400, fontSize: 28, color: C.label }, s.u) : null,
        ),
      ),
    ),
  );
};

const tree = (card: Card, media: boolean): Node => {
  const wide = !media;
  const colW = wide ? W - PAD * 2 : MEDIA.x - PAD * 2;
  const serif = !!card.serif;
  let specs = (card.specs ?? []).filter((s) => s.v).length;
  // a full spec grid leaves room for one line of title: set it to fit, and if it would be too small
  // that way, keep two lines and show only the first row of specs
  const narrowGrid = !wide && specs > 2;
  const oneLine = narrowGrid && titleSize(card.title, wide, serif, true) >= 48;
  if (narrowGrid && !oneLine) specs = 2;
  const size = titleSize(card.title, wide, serif, oneLine);
  const shown: Card = { ...card, specs: (card.specs ?? []).filter((s) => s.v).slice(0, specs) };
  return h(
    "div",
    { width: W, height: H, background: C.bg, position: "relative" },
    // the picture panel's ground; the pictures themselves are drawn by sharp
    media ? h("div", { position: "absolute", left: MEDIA.x, top: 0, width: MEDIA.w, height: H, background: card.mediaGround ?? C.surface, borderLeft: `1px solid ${C.line}` }) : null,
    h(
      "div",
      { position: "absolute", left: PAD, top: 48, width: colW, height: H - 48 - 52, flexDirection: "column", justifyContent: "space-between" },
      h(
        "div",
        { flexDirection: "column" },
        header(card),
        card.eyebrow ? text({ fontFamily: "Plex Sans", fontWeight: 500, fontSize: 32, color: C.label, marginTop: 34 }, oneLineEyebrow(card.eyebrow, colW)) : h("div", { height: 34 }),
        text(
          {
            fontFamily: serif ? "Plex Serif" : "Plex Sans",
            fontWeight: serif ? 400 : 600,
            fontSize: size,
            lineHeight: 1.02,
            letterSpacing: serif ? -1 : -2,
            color: C.text,
            marginTop: card.eyebrow ? 4 : 0,
            display: "block",
            lineClamp: oneLine ? 1 : specs ? 2 : 3,
          },
          card.title,
        ),
        card.formula ? text({ fontFamily: "Plex Mono", fontWeight: 500, fontSize: Math.min(34, Math.floor((colW - 28) / (card.formula.length * 0.6))), color: C.text, marginTop: 22, background: C.raised, padding: "6px 14px" }, card.formula) : null,
        card.lede && specs <= 1
          ? text({ fontFamily: "Plex Sans", fontWeight: 400, fontSize: 32, lineHeight: 1.3, color: C.label, marginTop: 20, display: "block", lineClamp: card.formula || specs ? 2 : 3 }, card.lede)
          : null,
      ),
      specGrid(shown, wide),
    ),
  );
};

// ---------- pictures ----------

const picFile = (p: Pic) => join(root, "public", p.src.replace(/^\//, ""));

/** the photo's measured edge colours all agree: a plain ground, which can be trimmed and extended */
const plain = (p: Pic) => {
  if (!p.edges) return false;
  const rgb = (hex: string) => { const n = parseInt(hex.replace("#", ""), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const all = [p.edges.top, p.edges.bottom, ...p.edges.side].map(rgb);
  return all.every((c) => c.every((v, i) => Math.abs(v - all[0][i]) <= 14));
};

/** a picture fitted inside a box (never cropped), as a buffer, with its offset in the box. A shot on
 *  a plain ground is trimmed to the subject first, so every product fills its frame the same way. */
const fitted = async (p: Pic, w: number, h: number, trimTo: string | null) => {
  const src = trimTo ? await sharp(picFile(p)).flatten({ background: trimTo }).trim({ background: trimTo, threshold: 18 }).toBuffer().catch(() => readFileSync(picFile(p))) : picFile(p);
  const buf = await sharp(src).resize({ width: w, height: h, fit: "inside" }).png().toBuffer({ resolveWithObject: true });
  return { buf: buf.data, left: Math.round((w - buf.info.width) / 2), top: Math.round((h - buf.info.height) / 2) };
};

/** the ground behind a whole photo, from its measured edge colours (as lib/pics backdrop does) */
const photoGround = async (p: Pic, w: number, h: number, ratio: number): Promise<Buffer | null> => {
  if (!p.edges) return null;
  const stops =
    !p.w || !p.h || p.w / p.h < ratio
      ? p.edges.side.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join("")
      : `<stop offset="0.5" stop-color="${p.edges.top}"/><stop offset="0.5" stop-color="${p.edges.bottom}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
};

type Layer = sharp.OverlayOptions;

/**
 * one picture filling a box, in one of three ways:
 *   no measured edges (product shots on white): trimmed, inset, multiplied into the paper
 *   a plain ground: the box takes that ground, and the subject is trimmed and inset on it
 *   a scene: drawn whole, on its own edge colours
 */
const picLayers = async (p: Pic, x: number, y: number, w: number, h: number, inset: number): Promise<Layer[]> => {
  if (!existsSync(picFile(p))) return [];
  const isPlain = plain(p);
  // on white (or near it): multiplied into the paper, so every product stands on the same ground
  if (!p.edges || (isPlain && onWhite({ ...p, studio: true }))) {
    const studio = p.studio || !!p.edges;
    const f = await fitted(p, w - inset * 2, h - inset * 2, studio ? (p.edges?.top ?? "#ffffff") : null);
    return [{ input: f.buf, left: x + inset + f.left, top: y + inset + f.top, blend: studio ? "multiply" : "over" }];
  }
  const layers: Layer[] = [];
  const ground = await photoGround(p, w, h, isPlain ? 0 : w / h);
  if (ground) layers.push({ input: ground, left: x, top: y });
  const pad = isPlain ? inset : 0;
  const f = await fitted(p, w - pad * 2, h - pad * 2, isPlain ? p.edges.top : null);
  layers.push({ input: f.buf, left: x + pad + f.left, top: y + pad + f.top });
  return layers;
};

/** hairlines drawn over the pictures: the mosaic's grid, the panel's left edge */
const lines = (svg: string) => ({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg}</svg>`), left: 0, top: 0 });

const mediaLayers = async (card: Card): Promise<Layer[]> => {
  if (card.pic) {
    return [...(await picLayers(card.pic, MEDIA.x + 1, 0, MEDIA.w - 1, H, 56)), lines(`<rect x="${MEDIA.x}" y="0" width="1" height="${H}" fill="${C.line}"/>`)];
  }
  const tiles = card.mosaic ?? [];
  if (!tiles.length) return [];
  // two columns, at most two rows: four tiles stay big enough to read on a phone
  const cols = 2;
  const rows = Math.min(2, Math.ceil(tiles.length / cols));
  const cw = Math.floor((MEDIA.w - 1) / cols);
  const rh = Math.floor(H / rows);
  const layers: Layer[] = [];
  let grid = `<rect x="${MEDIA.x}" y="0" width="1" height="${H}" fill="${C.line}"/>`;
  for (const [i, p] of tiles.slice(0, cols * rows).entries()) {
    const x = MEDIA.x + 1 + (i % cols) * cw;
    const y = Math.floor(i / cols) * rh;
    layers.push(...(await picLayers(p, x, y, cw, rh, 22)));
  }
  for (let c = 1; c < cols; c++) grid += `<rect x="${MEDIA.x + 1 + c * cw}" y="0" width="1" height="${H}" fill="${C.line}"/>`;
  for (let r = 1; r < rows; r++) grid += `<rect x="${MEDIA.x}" y="${r * rh}" width="${MEDIA.w}" height="1" fill="${C.line}"/>`;
  layers.push(lines(grid));
  return layers;
};

// ---------- the card ----------

/** characters a card asked for that no loaded font has; checked after each build */
export const missingGlyphs = new Map<string, Set<string>>();

const CACHE = join(root, "node_modules/.cache/og");

export const renderCard = async (card: Card): Promise<Buffer> => {
  const key = cardKey(card);
  const cached = join(CACHE, `${key}.png`);
  if (existsSync(cached)) return readFileSync(cached);

  const media = !!(card.pic || card.mosaic?.length);
  const svg = await satori(tree(card, media) as never, {
    width: W,
    height: H,
    fonts: loadFonts(),
    loadAdditionalAsset: async (_code: string, segment: string) => {
      const set = missingGlyphs.get(card.path) ?? new Set<string>();
      set.add(segment);
      missingGlyphs.set(card.path, set);
      return [];
    },
  });
  const base = sharp(Buffer.from(svg)).png();
  const layers = media ? await mediaLayers(card) : [];
  const out = await sharp(await base.toBuffer())
    .composite(layers)
    .png({ palette: true, quality: 90, effort: 8, colours: 256 })
    .toBuffer();
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(cached, out);
  return out;
};
