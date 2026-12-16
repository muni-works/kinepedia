# kinepedia hype reel, draft 1: every frame is the real built site (dist/, served on :4400) rendered by headless Chrome,
# with a camera (translate+scale on <body>, so zooms stay vector-sharp) and per-frame effects driven from python.
# usage: uvx --with playwright python reel.py [first_shot_index] ; then ./cut.sh
# timing is in beats at 120 bpm, 30 fps: one beat = 15 frames. a shot spans [b0, b1).
import asyncio, json, os, sys, math
from playwright.async_api import async_playwright
W, H, FPS, BPF = 1080, 1920, 30, 15
BASE = "http://127.0.0.1:4400"
OUT = os.path.join(os.path.dirname(__file__), "frames", "seq")
os.makedirs(OUT, exist_ok=True)
fr = lambda b: round(b * BPF)

# camera keyframes: (cx, cy, scale) in document px at a 1080-wide layout; the point (cx,cy) sits at frame centre.
G1 = "/robots/unitree-g1/"
# camera keyframes: (cx, cy, z) in document px, or A(spec, ax, ay, z) = a point inside an element's box, measured at
# render time after images load. spec: css selector, optional "@i" index, or "text:..." (the panel holding that text).
A = lambda spec, ax=0.5, ay=0.5, z=1.0: ("A", spec, ax, ay, z)
CHART = "svg:has(g.links)"; WORLD = "svg:has(path.land)@0"; CHINA = "svg:has(path.land)@1"; PLOT = "text:Price vs mass"
SHOTS = [
  # intro: lines only, out of the dark
  dict(b=(0, 8), url=G1, dark=True, fx="draw", hide=True, cam=[A(CHART, .22, .45, 2.6), A(CHART, .5, .5, 1.08)], ease="io", draw=(0.04, 0.9)),
  # build: one idea every two beats, then every beat
  dict(b=(8, 10), url="/", dark=False, fx="type", sel="h1", cam=[A("h1", .5, .5, 1.85), A("h1", .5, .5, 1.98)]),
  dict(b=(10, 12), url="/", dark=True, cam=[A("main img@0", .5, .55, 3.22), A("main img@3", .5, .55, 3.22)], ease="io"),
  dict(b=(12, 14), url="/robots/", dark=False, fx="pop", region=PLOT, cam=[A(PLOT, .45, .5, 2.10), A(PLOT, .5, .5, 2.27)]),
  dict(b=(14, 16), url=G1, dark=True, fx="count", sel=".price", to=13500, cam=[A("main img@0", .5, .5, 2.24), A(".price", .3, .5, 3.36)], ease="io"),
  dict(b=(16, 17), url="/actuators/", dark=False, cam=[A("table", .35, .08, 2.38), A("table", .35, .3, 2.38)], ease="lin"),
  dict(b=(17, 18), url="/supply-map/", dark=True, fx="pop", region=CHINA, psel="g.mk", cam=[A(CHINA, .5, .5, 2.66), A(CHINA, .5, .5, 2.94)]),
  dict(b=(18, 19), url="/suppliers/", dark=False, fx="hl", sel="table tbody tr", cam=[A("table tbody tr@0", .25, .5, 3.64), A("table tbody tr@0", .3, .5, 3.92)]),
  dict(b=(19, 20), url="/build/", dark=True, fx="preset", cam=[A(".totals", .5, .5, 2.38), A(".totals", .5, .5, 2.59)]),
  dict(b=(20, 22), url=G1, dark=False, fx="draw", cam=[A(CHART, .45, .5, 1.3), A(CHART, .5, .5, 1.05)], draw=(0, 0.7), ease="o"),
  dict(b=(22, 23.5), url=G1, strobe=2, cam=[A(CHART, .5, .5, 1.05), A(CHART, .55, .45, 1.9)], ease="i"),
  dict(b=(23.5, 24), card=("", ""), dark=True),
  # drop: half-beat cuts
  dict(b=(24, 25), card=("103", "robots")),
  dict(b=(25, 25.5), url="/", dark=False, cam=[A("main img@0", .5, .5, 4.76), A("main img@0", .5, .5, 5.04)]),
  dict(b=(25.5, 26), url="/", dark=True, cam=[A("main img@2", .5, .5, 4.76), A("main img@2", .5, .5, 5.04)]),
  dict(b=(26, 27), card=("115", "actuators"), dark=False),
  dict(b=(27, 27.5), url="/actuators/", dark=True, cam=[A("table", .3, .1, 3.64), A("table", .3, .16, 3.64)], ease="lin"),
  dict(b=(27.5, 28), url="/robots/", dark=False, cam=[A("table", .3, .1, 3.64), A("table", .3, .16, 3.64)], ease="lin"),
  dict(b=(28, 29), card=("21", "supply chains")),
  dict(b=(29, 31), url=G1, dark=True, fx="draw", cam=[A(CHART, .5, .5, 1.5), A(CHART, .5, .5, 1.08)], draw=(0, 0.6), ease="o"),
  dict(b=(31, 32), card=("426", "sourced prices"), dark=False),
  dict(b=(32, 32.5), url=G1, dark=True, fx="count", sel=".price", to=13500, cam=[A(".price", .25, .5, 4.20), A(".price", .25, .5, 4.48)], fast=True),
  dict(b=(32.5, 33), url="/build/", dark=False, fx="preset", cam=[A(".totals", .5, .5, 3.22), A(".totals", .5, .5, 3.50)], fast=True),
  dict(b=(33, 34), card=("11 / 21", "run on NVIDIA"), dark=True),
  dict(b=(34, 36), url="/supply-map/", dark=False, fx="pop", region=WORLD, psel="g.mk", cam=[A(WORLD, .5, .5, 1.1), A(WORLD, .88, .4, 3.4)], ease="io"),
  dict(b=(36, 37), card=("100%", "of values sourced"), dark=False),
  dict(b=(37, 38), url=G1, dark=True, css=".k-quote{display:inline!important}", cam=[A("text-exact:零部件定制采购", .35, .5, 3.0), A("text-exact:零部件定制采购", .4, .5, 3.3)]),
  dict(b=(38, 40), url="/", strobe=1, cam=[A("main img@4", .5, .5, 1.82), A("main img@4", .5, .5, 2.38)], ease="lin"),
  dict(b=(40, 41), url="/robots/", dark=True, fx="pop", region=PLOT, cam=[A(PLOT, .5, .5, 2.31), A(PLOT, .5, .5, 2.45)], fast=True),
  dict(b=(41, 42), url="/supply-map/", dark=True, fx="pop", region=CHINA, psel="g.mk", cam=[A(CHINA, .5, .5, 3.22), A(CHINA, .5, .5, 3.43)], fast=True),
  dict(b=(42, 44), url=G1, strobe=1, fx="draw", cam=[A(CHART, .4, .45, 2.2), A(CHART, .5, .5, 1.08)], draw=(0, 0.9), ease="o"),
  # hold: the whole chain, slowly
  dict(b=(44, 52), url=G1, dark=False, cam=[A(CHART, .5, .5, 1.6), A(CHART, .5, .5, 1.05)], ease="io"),
  dict(b=(52, 56), url="/", dark=True, fx="type", sel="h1", cam=[A("h1", .5, .5, 1.9), A("h1", .5, .5, 1.98)]),
  # end
  dict(b=(56, 64), end=True, dark=False),
]

ease = {"lin": lambda u: u, "io": lambda u: u*u*(3-2*u), "o": lambda u: 1-(1-u)**3, "i": lambda u: u**3}
JS = open(os.path.join(os.path.dirname(__file__), "fx.js")).read()

async def frame(pg, path):
    await pg.screenshot(path=path, type="jpeg", quality=93)

async def main(start=0, end=999):
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="chrome", headless=True, args=["--font-render-hinting=none"])
        pg = await b.new_page(viewport={"width": W, "height": H})
        for k, s in enumerate(SHOTS):
            if k < start or k > end: continue
            f0, f1 = fr(s["b"][0]), fr(s["b"][1]); n = f1 - f0
            dark = s.get("dark", True)
            await pg.emulate_media(color_scheme="dark" if dark else "light")
            if "card" in s or s.get("end"):
                await pg.goto(BASE + "/about/", wait_until="networkidle")
                await pg.evaluate(JS);
                if s.get("end"): await pg.evaluate("()=>__R.end()")
                else: await pg.evaluate("([a,b])=>__R.card(a,b)", list(s["card"]))
            else:
                await pg.goto(BASE + s["url"], wait_until="networkidle")
                await pg.evaluate(JS); await pg.evaluate("()=>__R.prep()")
                if s.get("css"): await pg.add_style_tag(content=s["css"])
                await pg.wait_for_timeout(250)
                if s.get("fx") == "preset":
                    await pg.get_by_text("A G1-like humanoid").first.click(); await pg.wait_for_timeout(500)
                cam = []
                for kf in s.get("cam") or []:
                    if kf[0] == "A":
                        x, y, w, h = await pg.evaluate("(s)=>__R.box(s)", kf[1]); cam.append((x + w * kf[2], y + h * kf[3], kf[4]))
                    else: cam.append(kf)
                region = s.get("region")
                if isinstance(region, str): region = await pg.evaluate("(s)=>__R.box(s)", region)
                if s.get("hide"): await pg.evaluate("()=>__R.hide()")
            e = ease[s.get("ease", "o" if s.get("fast") else "lin")]
            for i in range(n):
                u = i / max(1, n - 1); v = e(u)
                if s.get("strobe"):
                    d = (i // s["strobe"] // 2) % 2 == 0
                    await pg.emulate_media(color_scheme="dark" if d else "light")
                if "card" not in s and not s.get("end") and cam:
                    (x0, y0, z0), (x1, y1, z1) = cam
                    z = z0 * (z1 / z0) ** v  # zoom in log space so it reads even
                    await pg.evaluate("([x,y,z])=>__R.cam(x,y,z)", [x0 + (x1-x0)*v, y0 + (y1-y0)*v, z])
                fx = s.get("fx")
                q = min(1, u * (2.2 if s.get("fast") else 1.25))  # effects finish before the cut
                if fx == "draw":
                    a, c = s.get("draw", (0, 1)); await pg.evaluate("(p)=>__R.draw(p)", min(1, max(0, (u - a) / max(1e-6, c - a))))
                elif fx == "pop": await pg.evaluate("([r,sel,p])=>__R.pop(r,sel,p)", [list(region), s.get("psel"), q])
                elif fx == "count": await pg.evaluate("([sel,to,p])=>__R.count(sel,to,p)", [s["sel"], s["to"], q])
                elif fx == "type": await pg.evaluate("([sel,p])=>__R.type(sel,p)", [s["sel"], min(1, u * 1.6)])
                elif fx == "hl": await pg.evaluate("([sel,p])=>__R.hl(sel,p)", [s["sel"], u])
                if s.get("end"): await pg.evaluate("(t)=>__R.blink(t)", i / FPS)
                await frame(pg, f"{OUT}/{f0+i:05d}.jpg")
            print(k, s.get("url") or s.get("card") or "end", f"frames {f0}-{f1-1}", flush=True)
        await b.close()

asyncio.run(main(*map(int, sys.argv[1:3])))
