# pull photo, maker, name and headline price from each product page (phone layout) into products.json
import asyncio, json
from playwright.async_api import async_playwright
CAT = {
 "robot": "unitree-g1 unitree-h2 unitree-h1 unitree-r1 ubtech-walker-s2 figure-ai-figure-03 boston-dynamics-atlas boston-dynamics-spot agility-digit-5 apptronik-apollo 1x-neo fourier-gr-3 booster-t1 booster-k1 engineai-pm01 engineai-t800 xpeng-iron agibot-a2-ultra agibot-x2-neo leju-kuavo-5 neura-4ne1-gen-3-5 pal-talos limx-dynamics-oli-edu k-scale-labs-k-bot unitree-b2 anybotics-anymal-d galbot-et1 dobot-atom-w kepler-k2-bumblebee hightorque-mini-pi-plus tesla-optimus".split(),
 "hand": "shadow-robot/shadow-dexterous-hand brainco/revo-2-touch sharpa/wave unitree/dex5-1 wuji/wuji-hand-2 inspire/rh56dftp psyonic/ability-hand robotera/xhand1-pro linkerbot/linker-hand-l20 wonik/allegro-hand-v5-plus".split(),
 "actuator": "cubemars/ak80-64 damiao/dm-j8009p-2ec encos/ec-a10020-p1-12 cubemars/ak10-9 damiao/dm-j4340-2ec encos/ec-a8112-p1-18 cubemars/ak70-10 damiao/dm-jh11-2ec-101".split(),
 "teleop": "apple/vision-pro manus/metagloves-pro senseglove/nova-2 meta/quest-3 rokoko/smartgloves-ii manus/quantum-metagloves".split(),
 "sensor": "livox-mid-360 realsense-d435i zed-x unitree-l2 hesai-jt128 oak-1-w realsense-d405 zed-mini".split(),
}
PATH = {"robot": "/robots/", "hand": "/hands/", "actuator": "/actuators/", "teleop": "/teleop/", "sensor": "/sensors/"}
JS = """()=>{const img=document.querySelector('main img');const h1=document.querySelector('h1');if(!img||!h1)return null;
 let maker='';let e=h1.previousElementSibling;while(e&&!maker){maker=(e.textContent||'').trim();e=e.previousElementSibling}
 const ib=img.getBoundingClientRect();let price='';
 for(const x of document.querySelectorAll('main *')){if(x.children.length)continue;const t=(x.textContent||'').trim();const b=x.getBoundingClientRect();
   if(b.top<ib.bottom||!b.height)continue;if(parseFloat(getComputedStyle(x).fontSize)>=26&&/^[$€£¥][\\d,]+/.test(t)){price=t;break}}
 return {img:img.currentSrc||img.src,w:img.naturalWidth,h:img.naturalHeight,name:h1.textContent.trim().replace(/\\s+/g,' '),maker,price}}"""
async def main():
    out = []
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="chrome", headless=True)
        pg = await b.new_page(viewport={"width": 540, "height": 960}, device_scale_factor=2)
        for cat, slugs in CAT.items():
            for s in slugs:
                r = await pg.goto(f"http://127.0.0.1:4400{PATH[cat]}{s}/", wait_until="networkidle")
                d = await pg.evaluate(JS) if r.status == 200 else None
                if not d: print("miss", cat, s); continue
                d.update(cat=cat, slug=s); out.append(d)
        await b.close()
    json.dump(out, open("products.json", "w"), indent=1, ensure_ascii=False)
    for d in out: print(d["cat"], "|", d["maker"][:22], "|", d["name"][:28], "|", d["price"], "|", d["w"], "x", d["h"])
asyncio.run(main())
