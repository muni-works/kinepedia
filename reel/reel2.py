# kinepedia hype reel, draft 1: every frame is the real built site (dist/, served on :4400) rendered by headless Chrome,
# with a camera (translate+scale on <body>, so zooms stay vector-sharp) and per-frame effects driven from python.
# v2: robots and accessories, darker. usage: uvx --with playwright python reel2.py [first last] ; then SEQ=seq2 AUDIO=audio/temp2.wav OUT=kinepedia-reel-v2 ./cut.sh
# timing is in beats at 90 bpm, 30 fps: one beat = 20 frames. a shot spans [b0, b1).
import asyncio, json, os, sys, math
from playwright.async_api import async_playwright
W, H, FPS, BPF = 1080, 1920, 30, 20  # 90 bpm: one beat = 20 frames
BASE = "http://127.0.0.1:4400"
OUT = os.path.join(os.path.dirname(__file__), "frames", "seq2")
os.makedirs(OUT, exist_ok=True)
fr = lambda b: round(b * BPF)

# camera keyframes: (cx, cy, scale) in document px at a 1080-wide layout; the point (cx,cy) sits at frame centre.
G1 = "/robots/unitree-g1/"
A = lambda spec, ax=0.5, ay=0.5, z=1.0: ("A", spec, ax, ay, z)
CHART = "svg:has(g.links)"; PLOT = "text:Price vs mass"
# a product shot: the page at phone width (540 css px, rendered 2x), framed from the photo down to the price
def P(b0, b1, url, push=1.035, **k): return dict(b=(b0, b1), url=url, mob=True, hero=push, dark=True, **k)
R_, H_, T_, AC, S_ = "/robots/", "/hands/", "/teleop/", "/actuators/", "/sensors/"
SHOTS = [
  # intro: two robots, slow
  P(0, 4, R_+"unitree-g1/", 1.06, fade=12, ease="io"),
  P(4, 8, R_+"unitree-h2/", 1.06, ease="io"),
  # build: a robot, then a part, one per beat
  P(8, 9, R_+"unitree-h1/"), P(9, 10, H_+"shadow-robot/shadow-dexterous-hand/"),
  P(10, 11, R_+"boston-dynamics-atlas/"), P(11, 12, AC+"cubemars/ak80-64/"),
  P(12, 13, R_+"apptronik-apollo/"), P(13, 14, T_+"manus/metagloves-pro/"),
  P(14, 15, R_+"agility-digit-5/"), P(15, 16, S_+"livox-mid-360/"),
  # drop: a count, then four of them on half beats
  dict(b=(16, 17), card=("103", "robots")),
  P(17, 17.5, R_+"ubtech-walker-s2/"), P(17.5, 18, R_+"unitree-r1/"), P(18, 18.5, R_+"booster-k1/"), P(18.5, 19, R_+"xpeng-iron/"),
  dict(b=(19, 20), card=("42", "hands")),
  P(20, 20.5, H_+"brainco/revo-2-touch/"), P(20.5, 21, H_+"sharpa/wave/"), P(21, 21.5, H_+"unitree/dex5-1/"), P(21.5, 22, H_+"wuji/wuji-hand-2/"),
  dict(b=(22, 23), card=("115", "actuators")),
  P(23, 23.5, AC+"damiao/dm-j8009p-2ec/"), P(23.5, 24, AC+"encos/ec-a10020-p1-12/"),
  dict(b=(24, 25), url="/actuators/", dark=True, cam=[A("table", .3, .06, 3.2), A("table", .3, .14, 3.2)], ease="lin"),
  dict(b=(25, 26), card=("14", "teleop rigs")),
  P(26, 26.5, T_+"apple/vision-pro/"), P(26.5, 27, T_+"senseglove/nova-2/"), P(27, 27.5, T_+"meta/quest-3/"), P(27.5, 28, T_+"rokoko/smartgloves-ii/"),
  dict(b=(28, 29), card=("202", "other parts")),
  P(29, 29.5, S_+"realsense-d435i/"), P(29.5, 30, S_+"zed-x/"), P(30, 30.5, S_+"unitree-l2/"), P(30.5, 31, S_+"hesai-jt128/"),
  # the one supply-chain moment, then the market
  dict(b=(31, 33), url=G1, dark=True, fx="draw", cam=[A(CHART, .45, .5, 1.5), A(CHART, .5, .5, 1.08)], draw=(0, 0.75), ease="o"),
  dict(b=(33, 35), url="/robots/", dark=True, fx="pop", region=PLOT, cam=[A(PLOT, .45, .5, 2.1), A(PLOT, .5, .5, 2.3)]),
  P(35, 35.5, R_+"anybotics-anymal-d/"), P(35.5, 36, R_+"boston-dynamics-spot/"), P(36, 36.5, R_+"kepler-k2-bumblebee/"), P(36.5, 37, R_+"fourier-gr-3/"),
  dict(b=(37, 39), url="/build/", dark=True, fx="preset", count=19513, cam=[A(".totals", .5, .5, 2.4), A(".totals", .5, .5, 2.6)]),
  dict(b=(39, 40), card=("100%", "of values sourced")),
  # out
  dict(b=(40, 44), url="/", dark=True, fx="type", sel="h1", cam=[A("h1", .5, .5, 1.9), A("h1", .5, .5, 1.98)]),
  dict(b=(44, 48), end=True, dark=True),
]

ease = {"lin": lambda u: u, "io": lambda u: u*u*(3-2*u), "o": lambda u: 1-(1-u)**3, "i": lambda u: u**3}
JS = open(os.path.join(os.path.dirname(__file__), "fx.js")).read()

async def frame(pg, path):
    await pg.screenshot(path=path, type="jpeg", quality=93)

async def main(start=0, end=999):
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="chrome", headless=True, args=["--font-render-hinting=none"])
        desk = await b.new_page(viewport={"width": W, "height": H})
        mob = await b.new_page(viewport={"width": W // 2, "height": H // 2}, device_scale_factor=2)
        for k, s in enumerate(SHOTS):
            if k < start or k > end: continue
            f0, f1 = fr(s["b"][0]), fr(s["b"][1]); n = f1 - f0
            pg = mob if s.get("mob") else desk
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
                if s.get("count"): s["fx"] = "count"; s["sel"] = ".totals"; s["to"] = s["count"]
                cam = []
                if s.get("hero"):
                    cx, cy, zf = await pg.evaluate("()=>__R.hero()"); cam = [(cx, cy, zf), (cx, cy, zf * s["hero"])]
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
                elif fx == "count" or s.get("count"): await pg.evaluate("([sel,to,p])=>__R.count(sel,to,p)", [s["sel"], s["to"], q])
                elif fx == "type": await pg.evaluate("([sel,p])=>__R.type(sel,p)", [s["sel"], min(1, u * 1.6)])
                elif fx == "hl": await pg.evaluate("([sel,p])=>__R.hl(sel,p)", [s["sel"], u])
                if s.get("end"): await pg.evaluate("(t)=>__R.blink(t)", i / FPS)
                if s.get("fade"): await pg.evaluate("(a)=>document.documentElement.style.filter=`brightness(${a})`", min(1, i / s["fade"]))
                await frame(pg, f"{OUT}/{f0+i:05d}.jpg")
            print(k, s.get("url") or s.get("card") or "end", f"frames {f0}-{f1-1}", flush=True)
        await b.close()

asyncio.run(main(*map(int, sys.argv[1:3])))
