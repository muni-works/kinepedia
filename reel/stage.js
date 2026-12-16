// v3 stage: full-frame layouts built from the site's own photos, fonts and tokens (Pilot Light, dark).
// every function takes the shot-local frame i and the shot length n, so python drives time exactly.
(() => {
  const W = innerWidth, H = innerHeight;
  const cl = (x) => Math.max(0, Math.min(1, x));
  const eo = (u) => 1 - Math.pow(1 - cl(u), 3);
  const S = {};
  const css = `html,body{margin:0;background:#120e0a;overflow:hidden}
    .st{position:fixed;inset:0;overflow:hidden;background:#120e0a;color:#efe7d8;font-family:var(--sans)}
    .ph{position:absolute;left:0;top:0;width:100%;height:71%;overflow:hidden;background:#e9e2d5}
    .ph img{width:100%;height:100%;display:block;will-change:transform,filter}
    .ph.cover img{object-fit:cover}.ph.contain img{object-fit:contain;padding:70px;box-sizing:border-box;mix-blend-mode:multiply}
    .band{position:absolute;left:0;right:0;top:71%;bottom:0;padding:44px 64px 0}
    .mk{display:flex;align-items:center;gap:18px;font:500 36px/1 var(--mono);color:#b9a98f}
    .sq{width:26px;height:26px;background:var(--sel);flex:none}
    .nm{font:400 150px/0.98 var(--serif);letter-spacing:-0.02em;margin-top:22px;white-space:nowrap;will-change:transform}
    .pr{font:600 112px/1 var(--mono);letter-spacing:-0.04em;margin-top:26px;color:#efe7d8}
    .tag{position:absolute;left:40px;top:40px;font:600 30px/1 var(--mono);color:#efe7d8;background:#120e0aee;padding:14px 18px;letter-spacing:.02em}
    .tag b{color:var(--sel);font-weight:600}
    .grid{position:absolute;inset:0;display:grid;gap:6px;background:#120e0a}
    .grid div{background:#e9e2d5;overflow:hidden}
    .grid img{width:100%;height:100%;object-fit:cover;display:block}
    .grid div.contain img{object-fit:contain;padding:10%;box-sizing:border-box;mix-blend-mode:multiply}
    .scrim{position:absolute;inset:0;background:#120e0a}
    .big{position:absolute;left:64px;right:64px;top:50%;transform:translateY(-50%)}
    .num{font:600 400px/0.9 var(--mono);letter-spacing:-0.05em}
    .lbl{display:flex;align-items:center;gap:24px;margin-top:36px;font:500 76px/1 var(--mono)}
    .lbl .sq{width:46px;height:46px}
    .line{font:400 150px/1.0 var(--serif);letter-spacing:-0.02em}
    .line i{font-style:normal;color:var(--sel)}
    .slam{font:600 260px/0.95 var(--mono);letter-spacing:-0.05em}
    .url{font:600 112px/1 var(--mono);letter-spacing:-0.04em;white-space:nowrap}
    .cur{display:inline-block;width:52px;height:96px;background:var(--sel);vertical-align:-12px;margin-left:8px}
    .sub{font:400 120px/1.02 var(--serif);margin-bottom:56px}
    .foot{position:absolute;left:64px;bottom:150px;font:500 38px/1 var(--mono);color:#8a7a64}`;
  const root = (html) => {
    document.body.innerHTML = `<div class="st">${html}</div>`;
    if (!document.getElementById('stcss')) { const s = document.createElement('style'); s.id = 'stcss'; s.textContent = css; document.head.appendChild(s); }
  };
  const isStudio = (p) => p.cat !== 'robot' || p.studio;
  const fitText = (el, max) => { let fs = parseFloat(getComputedStyle(el).fontSize); while (el.scrollWidth > max && fs > 40) { fs -= 4; el.style.fontSize = fs + 'px'; } };
  const num = (s) => +String(s).replace(/[^\d]/g, '');
  const money = (s, v) => s.replace(/[\d,]+/, Math.round(v).toLocaleString('en-US'));
  let cur = null;
  // ---- product card: photo whips in and snaps, name slams up, price ticks up
  S.product = (p, k) => {
    root(`<div class="ph ${isStudio(p) ? 'contain' : 'cover'}"><img src="${p.img}"></div>
      <div class="tag">${k.tag || ''}</div>
      <div class="band"><div class="mk"><span class="sq"></span>${p.maker}</div><div class="nm">${p.name}</div><div class="pr">${p.price || ''}</div></div>`);
    cur = { p, k, img: document.querySelector('.ph img'), nm: document.querySelector('.nm'), pr: document.querySelector('.pr'), mk: document.querySelector('.mk') };
    fitText(cur.nm, W - 128);
    return new Promise((r) => (cur.img.complete ? r() : (cur.img.onload = cur.img.onerror = r)));
  };
  S.productAt = (i, n, dir) => {
    const { img, nm, pr, mk, p } = cur; const fast = n <= 12;
    const a = eo(i / (fast ? 3 : 4)); // entry: 3-4 frames
    const dx = (1 - a) * 220 * dir, blur = (1 - a) * 18, sc = 1.16 - 0.16 * a + 0.03 * (i / n);
    img.style.transform = `translateX(${dx}px) scale(${sc})`; img.style.filter = blur > 0.3 ? `blur(${blur}px)` : 'none';
    const b = eo((i - 1) / 3); nm.style.transform = `translateY(${(1 - b) * 90}px)`; nm.style.opacity = b; mk.style.opacity = eo(i / 2);
    // counting only where it lands on the real figure with frames to spare; short shots show the price as is
    if (p.price) { const c = n >= 10 ? (i >= Math.min(n - 3, 7) ? 1 : eo((i - 1) / 6)) : 1; pr.textContent = c >= 1 ? p.price : money(p.price, num(p.price) * c); pr.style.opacity = i >= 1 ? 1 : 0; }
  };
  // ---- grid that assembles cell by cell, with a counter and label on a scrim
  S.grid = (ps, cols, k) => {
    const rows = Math.ceil(ps.length / cols);
    root(`<div class="grid" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)">${ps.map((p) => `<div class="${isStudio(p) ? 'contain' : ''}"><img src="${p.img}"></div>`).join('')}</div>
      <div class="scrim"></div>${k.count != null ? `<div class="big"><div class="num">0</div><div class="lbl"><span class="sq"></span>${k.label}</div></div>` : ''}${k.text ? `<div class="big"><div class="line">${k.text}</div></div>` : ''}`);
    cur = { cells: [...document.querySelectorAll('.grid div')], scrim: document.querySelector('.scrim'), num: document.querySelector('.num'), k, order: ps.map((_, j) => j).sort(() => Math.random() - 0.5) };
    return Promise.all([...document.images].map((im) => (im.complete ? 1 : new Promise((r) => (im.onload = im.onerror = r)))));
  };
  S.gridAt = (i, n) => {
    const { cells, scrim, num, k, order } = cur; const per = Math.max(0.35, (n * 0.6) / cells.length);
    order.forEach((j, r) => { const t = cl((i - r * per) / 3); const c = cells[j]; c.style.opacity = t > 0 ? 1 : 0; c.style.transform = `scale(${0.6 + 0.4 * eo(t)})`; });
    scrim.style.opacity = k.count != null || k.text ? 0.62 : 0;
    if (num) num.textContent = Math.round(k.count * eo(i / (n * 0.8))).toString();
  };
  // ---- big words, one phrase per beat, over a grid
  S.hook = (ps, cols, lines) => S.grid(ps, cols, { text: '&nbsp;' }).then(() => { cur.lines = lines; });
  S.hookAt = (i, n, bpf) => {
    S.gridAt(i, n); const j = Math.min(cur.lines.length - 1, Math.floor(i / bpf)); const li = document.querySelector('.line');
    const t = (i % bpf); li.innerHTML = cur.lines[j]; li.style.transform = `scale(${1.25 - 0.25 * eo(t / 3)})`; li.style.transformOrigin = 'left center';
    cur.scrim.style.opacity = 0.7;
  };
  // ---- price slam: photo fills the frame, the price lands huge over it
  S.slam = (p, k) => {
    root(`<div class="ph ${isStudio(p) ? 'contain' : 'cover'}" style="height:100%"><img src="${p.img}"></div><div class="scrim" style="background:linear-gradient(#120e0a00 30%,#120e0aee 78%)"></div>
      <div class="band" style="top:auto;bottom:220px"><div class="mk"><span class="sq"></span>${p.maker} ${p.name}</div><div class="slam">${p.price}</div></div>`);
    cur = { p, img: document.querySelector('.ph img'), sl: document.querySelector('.slam') };
    fitText(cur.sl, W - 128);
    return new Promise((r) => (cur.img.complete ? r() : (cur.img.onload = cur.img.onerror = r)));
  };
  S.slamAt = (i, n) => {
    const { img, sl } = cur; img.style.transform = `scale(${1.08 - 0.08 * eo(i / 5) + 0.02 * i / n})`;
    const a = eo((i - 2) / 3); sl.style.transform = `scale(${1.6 - 0.6 * a})`; sl.style.transformOrigin = 'left bottom'; sl.style.opacity = i >= 2 ? 1 : 0;
  };
  // ---- type line and end card
  S.type = (text) => { root(`<div class="big"><div class="line" id="ty" style="font-size:136px"></div></div>`); cur = { text }; };
  S.typeAt = (i, n) => {
    const k = Math.min(cur.text.length, Math.round(cur.text.length * eo(i / (n * 0.55))));
    document.getElementById('ty').innerHTML = cur.text.slice(0, k).replace('\n', '<br>') + `<span style="display:inline-block;width:.5em;height:.82em;background:var(--sel);vertical-align:-.04em;margin-left:.05em;opacity:${Math.floor(i / 10) % 2 || k < cur.text.length ? 1 : 0}"></span>`;
  };
  S.end = (ps) => S.grid(ps, 6, {}).then(() => { cur.scrim.style.background = '#120e0a'; document.querySelector('.st').insertAdjacentHTML('beforeend', `<div class="big" id="endc"><div class="sub">What robots<br>are made of.</div><div class="url">kinepedia.com<span class="cur"></span></div></div><div class="foot">an open database of robot parts</div>`); });
  S.endAt = (i, n) => { S.gridAt(i, n * 1.6); cur.scrim.style.opacity = 0.86; const c = document.querySelector('.cur'); c.style.opacity = Math.floor(i / 15) % 2 === 0 ? 1 : 0; const b = document.getElementById('endc'); b.style.opacity = eo(i / 4); b.style.transform = `translateY(-50%) scale(${1.08 - 0.08 * eo(i / 6)})`; };
  // ---- camera shake on the kick, for any layout
  S.shake = (amt, seed) => { const st = document.querySelector('.st') || document.body; const a = amt * Math.sin(seed * 12.9898) , b = amt * Math.cos(seed * 78.233); st.style.translate = `${a}px ${b}px`; };
  window.__S = S;
})();
