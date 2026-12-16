# v3: retention-first. built shots (stage.js) from the site's own photos, names and prices (products.json, see extract.py);
# hard cuts on the beat, whip-in entries, slammed type, counters, assembling grids, a shake on each beat of the drop.
# two real-site moments stay (supply chain, /build/), with snap zooms instead of slow pans.
# usage: uvx --with playwright python reel3.py [first last] ; SEQ=seq3 AUDIO=audio/temp3.wav OUT=kinepedia-reel-v3 ./cut.sh
import asyncio, json, os, sys, math
from playwright.async_api import async_playwright
W, H, FPS, BPF = 1080, 1920, 30, 20  # 90 bpm
BASE = "http://127.0.0.1:4400"; HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "frames", "seq3"); os.makedirs(OUT, exist_ok=True)
fr = lambda b: round(b * BPF)
P = {d["slug"].split("/")[-1]: d for d in json.load(open(os.path.join(HERE, "products.json")))}
cat = lambda c: [d for d in P.values() if d["cat"] == c]
g = lambda *names: [P[n] for n in names]
ROB = cat("robot"); HAND = cat("hand"); ACT = cat("actuator"); TEL = cat("teleop"); SEN = cat("sensor")
MIX = (ROB[:8] + HAND[:4] + ACT[:4] + TEL[:2] + SEN[:2])

def prod(b0, b1, p, tag): return dict(b=(b0, b1), kind="product", p=p, tag=tag)
def run(b0, step, ps, label):  # consecutive product shots, `step` beats each
    return [prod(b0 + k * step, b0 + (k + 1) * step, p, f"{label} <b>{k+1:02d}</b>") for k, p in enumerate(ps)]

SHOTS = [
  dict(b=(0, 4), kind="hook", ps=ROB[:16], cols=4, lines=["Every robot.", "Every part.", "Every price.", "With a <i>source</i>."]),
  *run(4, 0.5, g("unitree-g1", "unitree-h2", "boston-dynamics-atlas", "boston-dynamics-spot", "ubtech-walker-s2", "1x-neo", "booster-k1", "xpeng-iron"), "robots"),
  dict(b=(8, 9), kind="grid", ps=ROB[:25], cols=5, count=103, label="robots"),
  *run(9, 0.5, g("shadow-dexterous-hand", "revo-2-touch", "dex5-1", "wuji-hand-2"), "hands"),
  dict(b=(11, 12), kind="grid", ps=HAND[:9], cols=3, count=42, label="hands"),
  *run(12, 0.5, g("ak80-64", "dm-j8009p-2ec", "ec-a10020-p1-12", "ak10-9"), "actuators"),
  dict(b=(14, 15), kind="grid", ps=ACT[:8] + ACT[:1], cols=3, count=115, label="actuators"),
  *run(15, 0.5, g("vision-pro", "metagloves-pro", "nova-2", "quest-3"), "teleop"),
  dict(b=(17, 18), kind="grid", ps=TEL[:6], cols=2, count=14, label="teleop rigs"),
  *run(18, 0.5, g("livox-mid-360", "realsense-d435i", "zed-x", "unitree-l2"), "sensors"),
  dict(b=(20, 21), kind="grid", ps=SEN[:8] + HAND[4:5], cols=3, count=202, label="other parts"),
  dict(b=(21, 23), kind="site", url="/robots/unitree-g1/", fx="draw", cam=[("svg:has(g.links)", .42, .5, 2.4), ("svg:has(g.links)", .5, .5, 1.1)], tag="who makes what"),
  dict(b=(23, 25), kind="site", url="/build/", fx="preset", cam=[(".totals", .5, .5, 3.4), (".totals", .5, .5, 2.6)], count=19513, tag="price a robot's parts"),
  *run(25, 0.25, ROB[8:24], "robots"),
  dict(b=(29, 30), kind="grid", ps=(ROB + HAND + ACT + TEL + SEN)[:36], cols=6, text="Sourced.<br>All of it."),
  dict(b=(30, 31), kind="slam", p=P["unitree-g1"]), dict(b=(31, 32), kind="slam", p=P["shadow-dexterous-hand"]),
  dict(b=(32, 33), kind="slam", p=P["ak80-64"]), dict(b=(33, 34), kind="slam", p=P["vision-pro"]),
  *run(34, 0.25, HAND[4:10] + ACT[4:8] + TEL[4:6] + SEN[4:8], "parts"),
  dict(b=(38, 40), kind="type", text="What robots\nare made of."),
  dict(b=(40, 48), kind="end"),
]

eo = lambda u: 1 - (1 - max(0, min(1, u))) ** 3
async def main(start=0, end=999):
    async with async_playwright() as pw:
        b = await pw.chromium.launch(channel="chrome", headless=True)
        pg = await b.new_page(viewport={"width": W, "height": H})
        await pg.emulate_media(color_scheme="dark")
        STAGE, FX = open(os.path.join(HERE, "stage.js")).read(), open(os.path.join(HERE, "fx.js")).read()
        dirn = 1
        for k, s in enumerate(SHOTS):
            if k < start or k > end: continue
            f0, f1 = fr(s["b"][0]), fr(s["b"][1]); n = f1 - f0; kind = s["kind"]
            if kind == "site":
                await pg.goto(BASE + s["url"], wait_until="networkidle"); await pg.evaluate(FX); await pg.evaluate("()=>__R.prep()")
                if s.get("fx") == "preset": await pg.get_by_text("A G1-like humanoid").first.click(); await pg.wait_for_timeout(500)
                cam = []
                for sel, ax, ay, z in s["cam"]:
                    x, y, w, h = await pg.evaluate("(s)=>__R.box(s)", sel); cam.append((x + w * ax, y + h * ay, z))
                await pg.add_style_tag(content=".reel-tag{position:fixed;left:40px;top:40px;z-index:99;font:600 30px/1 var(--mono);color:#efe7d8;background:#120e0aee;padding:14px 18px}")
                await pg.evaluate("(t)=>{const d=document.createElement('div');d.className='reel-tag';d.textContent=t;document.documentElement.appendChild(d)}", s["tag"])
            else:
                if not pg.url.endswith("/about/"):
                    await pg.goto(BASE + "/about/", wait_until="networkidle")
                await pg.evaluate(STAGE)
                if kind == "product": await pg.evaluate("([p,k])=>__S.product(p,k)", [s["p"], {"tag": s["tag"]}]); dirn = -dirn
                elif kind == "grid": await pg.evaluate("([ps,c,k])=>__S.grid(ps,c,k)", [s["ps"], s["cols"], {"count": s.get("count"), "label": s.get("label"), "text": s.get("text")}])
                elif kind == "hook": await pg.evaluate("([ps,c,l])=>__S.hook(ps,c,l)", [s["ps"], s["cols"], s["lines"]])
                elif kind == "slam": await pg.evaluate("(p)=>__S.slam(p,{})", s["p"])
                elif kind == "type": await pg.evaluate("(t)=>__S.type(t)", s["text"])
                elif kind == "end": await pg.evaluate("(ps)=>__S.end(ps)", (ROB + HAND + ACT + TEL + SEN)[:48])
            for i in range(n):
                f = f0 + i; u = i / max(1, n - 1)
                if kind == "site":
                    (x0, y0, z0), (x1, y1, z1) = cam; v = eo(i / 8)  # snap: most of the move in the first 8 frames
                    await pg.evaluate("([x,y,z])=>__R.cam(x,y,z)", [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, z0 * (z1 / z0) ** v])
                    if s.get("fx") == "draw": await pg.evaluate("(p)=>__R.draw(p)", min(1, u / 0.7))
                    if s.get("count"): await pg.evaluate("([sel,to,p])=>__R.count(sel,to,p)", [".totals", s["count"], min(1, u / 0.6)])
                elif kind == "product": await pg.evaluate("([i,n,d])=>__S.productAt(i,n,d)", [i, n, dirn])
                elif kind == "grid": await pg.evaluate("([i,n])=>__S.gridAt(i,n)", [i, n])
                elif kind == "hook": await pg.evaluate("([i,n,b])=>__S.hookAt(i,n,b)", [i, n, BPF])
                elif kind == "slam": await pg.evaluate("([i,n])=>__S.slamAt(i,n)", [i, n])
                elif kind == "type": await pg.evaluate("([i,n])=>__S.typeAt(i,n)", [i, n])
                elif kind == "end": await pg.evaluate("([i,n])=>__S.endAt(i,n)", [i, n])
                if kind != "site":  # shake on every beat of the drop, gone in ~4 frames
                    beat_i = f % BPF; amt = 12 * math.exp(-beat_i / 1.6) if 8 * BPF <= f < 40 * BPF else 0
                    await pg.evaluate("([a,s])=>__S.shake(a,s)", [amt, f])
                await pg.screenshot(path=f"{OUT}/{f:05d}.jpg", type="jpeg", quality=93)
            print(k, kind, f"{f0}-{f1-1}", flush=True)
        await b.close()

asyncio.run(main(*map(int, sys.argv[1:3])))
