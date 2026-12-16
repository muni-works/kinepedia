// per-frame effects for reel.py, injected into each real page. nothing here touches the site's source.
(() => {
  const W = innerWidth, H = innerHeight;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const R = {};
  R.prep = () => {
    document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = 'eager'));
    const st = document.createElement('style');
    st.textContent = `html{overflow:hidden!important;scroll-behavior:auto!important}
      body{transform-origin:0 0;will-change:transform}
      *{transition:none!important;animation-play-state:paused!important;caret-color:transparent}
      header,[class*=sticky]{position:relative!important}
      .reel-hl{outline:2px solid var(--sel)!important;background:color-mix(in srgb,var(--sel) 22%,transparent)!important}`;
    document.head.appendChild(st);
    // pin the doc height so transforms never reflow
    document.body.style.minHeight = document.documentElement.scrollHeight + 'px';
  };
  R.cam = (cx, cy, s) => {
    scrollTo(0, 0);
    document.body.style.transform = `translate(${W / 2 - s * cx}px,${H / 2 - s * cy}px) scale(${s})`;
  };
  // supply-chain chart: lines draw left to right, boxes fade in behind the pen
  let chart = null;
  const getChart = () => {
    if (chart) return chart;
    const svg = document.querySelector('g.links').closest('svg');
    const paths = [...svg.querySelectorAll('g.links path')].map((p) => {
      const L = p.getTotalLength(); const bb = p.getBBox();
      p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      return { p, L, x0: bb.x, x1: bb.x + bb.width };
    });
    const vb = svg.viewBox.baseVal; const w = vb && vb.width ? vb.width : svg.getBBox().width;
    const nodes = [...svg.querySelectorAll('g.node')].map((g) => ({ g, x: g.getBBox().x / w }));
    chart = { paths, nodes, w };
    return chart;
  };
  let hidden = false;
  R.hide = () => { hidden = true; const c = getChart(); c.nodes.forEach((n) => (n.g.style.opacity = 0)); };
  R.draw = (p) => {
    const c = getChart(); const sweep = p * 1.15; // pen position across the chart, 0..1
    c.paths.forEach(({ p: el, L, x0, x1 }) => {
      const a = x0 / c.w, b = x1 / c.w; const k = clamp((sweep - a) / Math.max(0.05, b - a));
      el.style.strokeDashoffset = L * (1 - k);
    });
    c.nodes.forEach((n) => (n.g.style.opacity = hidden ? clamp((sweep - 1.0) / 0.12) : clamp((sweep - n.x) / 0.12)));
  };
  // dots and marks inside a region pop in left to right
  let pops = null;
  R.pop = (r, sel, p) => {
    if (!pops) {
      const [x, y, w, h] = r; const inR = (b) => b.x >= x - 2 && b.y + scrollY >= y - 2 && b.x + b.width <= x + w + 2 && b.y + scrollY <= y + h + 2;
      const els = sel ? [...document.querySelectorAll(sel)] : [...document.querySelectorAll('body *')].filter((e) => {
        const b = e.getBoundingClientRect(); return b.width > 1 && b.width <= 12 && b.height > 1 && b.height <= 12 && !e.children.length && inR(b);
      });
      pops = els.filter((e) => inR(e.getBoundingClientRect())).map((e) => { const b = e.getBoundingClientRect(); return { e, k: (b.x - x) / w + Math.random() * 0.15, ox: b.x + b.width / 2, oy: b.y + b.height / 2 }; });
      pops.forEach((d) => { d.e.style.transformBox = 'fill-box'; d.e.style.transformOrigin = 'center'; });
    }
    pops.forEach((d) => {
      const t = clamp((p * 1.2 - d.k) / 0.12); const s = t < 1 ? t * 1.5 - 0.5 * t * t : 1; // overshoot then settle
      d.e.style.transform = `scale(${t === 0 ? 0 : 0.2 + 0.8 * s + 0.35 * Math.sin(Math.PI * t) * (1 - t)})`;
      d.e.style.opacity = t > 0 ? 1 : 0;
    });
  };
  // a price counting up: the first $ figure inside sel
  let cnt = null;
  R.count = (sel, to, p) => {
    if (!cnt) {
      const root = document.querySelector(sel); const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let n; while ((n = tw.nextNode())) if (/\$[\d,]+/.test(n.nodeValue)) break;
      cnt = n;
      if (cnt) cnt.orig = cnt.nodeValue;
    }
    if (!cnt) return;
    const e = 1 - Math.pow(1 - p, 3);
    cnt.nodeValue = cnt.orig.replace(/\$[\d,]+/, '$' + Math.round(to * e).toLocaleString('en-US'));
  };
  let typ = null;
  R.type = (sel, p) => {
    const el = document.querySelector(sel); if (!typ) typ = el.textContent;
    const n = Math.round(typ.length * p);
    el.innerHTML = typ.slice(0, n) + `<span style="display:inline-block;width:.5em;height:.85em;margin-left:.04em;vertical-align:-.05em;background:var(--sel)"></span>` + `<span style="visibility:hidden">${typ.slice(n)}</span>`;
  };
  R.hl = (sel, p) => {
    const rows = [...document.querySelectorAll(sel)]; rows.forEach((r) => r.classList.remove('reel-hl'));
    const i = Math.min(rows.length - 1, Math.floor(p * 3)); if (rows[0] && p > 0.15) rows[0].classList.add('reel-hl');
  };
  R.preset = () => { const b = [...document.querySelectorAll('button')].find((b) => /G1-like/.test(b.textContent)); b && b.click(); };
  R.box = (spec) => {
    const tf = document.body.style.transform; document.body.style.transform = 'none'; scrollTo(0, 0);
    let el = null;
    if (spec.startsWith('text')) {
      const exact = spec.startsWith('text-exact:'); const text = spec.slice(spec.indexOf(':') + 1);
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
      while ((n = tw.nextNode())) if (n.nodeValue.includes(text)) break;
      if (n && exact) { let d = n.parentElement.closest('details'); while (d) { d.open = true; d = d.parentElement.closest('details'); } const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); document.body.style.transform = tf; return [b.x, b.y + scrollY, Math.min(b.width, 900), b.height]; }
      el = n && n.parentElement; while (el && el.getBoundingClientRect().height < 200) el = el.parentElement;
    } else { const [sel, i] = spec.split('@'); el = document.querySelectorAll(sel)[+(i || 0)]; }
    const b = el ? el.getBoundingClientRect() : { x: 0, y: 0, width: W, height: H };
    document.body.style.transform = tf;
    return [b.x, b.y + scrollY, b.width, b.height];
  };
  // product pages at phone width: frame from the photo's top down to the big price (or the name)
  R.hero = () => {
    const img = document.querySelector('main img'); const ib = img.getBoundingClientRect();
    let end = null;
    for (const e of document.querySelectorAll('main *')) {
      if (e.children.length) continue; const t = (e.textContent || '').trim(); const fs = parseFloat(getComputedStyle(e).fontSize);
      const b = e.getBoundingClientRect(); if (b.top < ib.bottom || !b.height) continue;
      if (fs >= 26 && /^[$€£¥][\d,]+/.test(t)) { end = b; break; }
    }
    if (!end) end = document.querySelector('h1').getBoundingClientRect();
    const top = ib.top + scrollY, bot = end.bottom + scrollY + 20;
    const z = W / (ib.width + 44); // photo nearly edge to edge; text at the page margin stays in frame
    return [W / 2, top - 36 / z + H / (2 * z), z];
  };
  R.find = (text) => {
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) if (n.nodeValue.includes(text)) { const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); return [b.x + Math.min(b.width, 520) / 2, b.y + scrollY + b.height / 2]; }
    return [540, 960];
  };
  // full-frame cards: Pilot Light, built from the site's own tokens and fonts
  const shell = (inner) => {
    document.body.innerHTML = `<div class="reel-card">${inner}</div>`;
    const st = document.createElement('style');
    st.textContent = `html,body{margin:0;background:var(--bg);overflow:hidden}
      .reel-card{position:fixed;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 72px;color:var(--text);background:var(--bg)}
      .n{font:600 420px/0.95 var(--mono);letter-spacing:-0.04em;white-space:nowrap}
      .n.long{font-size:220px}
      .l{display:flex;align-items:center;gap:26px;margin-top:48px;font:500 72px/1 var(--mono);color:var(--text)}
      .sq{width:44px;height:44px;background:var(--sel);flex:none}
      .url{font:600 112px/1 var(--mono);letter-spacing:-0.04em;white-space:nowrap}
      .cur{display:inline-block;width:52px;height:96px;background:var(--sel);vertical-align:-12px;margin-left:8px}
      .sub{font:400 96px/1.08 var(--serif);margin-bottom:48px;color:var(--text)}
      .foot{position:absolute;left:72px;bottom:140px;font:500 38px/1 var(--mono);color:var(--label)}`;
    document.head.appendChild(st);
  };
  R.card = (n, l) => shell(n ? `<div class="n${n.length > 4 ? ' long' : ''}">${n}</div><div class="l"><span class="sq"></span>${l}</div>` : '');
  R.end = () => shell(`<div class="sub">What robots<br>are made of.</div><div class="url">kinepedia.com<span class="cur"></span></div><div class="foot">an open database of robot parts</div>`);
  R.blink = (t) => { const c = document.querySelector('.cur'); if (c) c.style.opacity = Math.floor(t * 2) % 2 === 0 ? 1 : 0; };
  window.__R = R;
})();
