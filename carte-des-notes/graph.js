// La carte : simulation de forces (d3) + dessin sur canvas.
const Graph = (() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const cv = document.getElementById('map'), cx = cv.getContext('2d');
  let W = 1, H = 1, dpr = 1;
  let nodes = [], links = [], byId = new Map(), adj = new Map();
  const cam = {x: 0, y: 0, k: .8}, to = {x: 0, y: 0, k: .8};
  let auto = true, hover = null, sel = null, focus = null, linking = false, rubber = null, dropOn = null;
  let on = {}, waves = [];
  const inset = {r: 0, b: 0};

  const linkF = d3.forceLink([]).id(n => n.id)
    .distance(l => l.box ? 95 : 150).strength(l => l.box ? .1 : .28 / Math.sqrt(Math.min(l.source.deg, l.target.deg) || 1));
  const sim = d3.forceSimulation([])
    .force('link', linkF)
    .force('charge', d3.forceManyBody().strength(n => n.box ? -500 : -900).distanceMax(900))
    .force('x', d3.forceX().strength(.055)).force('y', d3.forceY().strength(.075))
    .force('hit', d3.forceCollide(n => n.r + 48).strength(.8))
    .alphaDecay(.018).velocityDecay(.38).stop();
  const heat = a => sim.alpha(Math.max(sim.alpha(), a));

  const spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(9 * t);
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3;

  function wrap(s) {
    const out = ['']; 
    for (const w of s.split(/\s+/)) {
      const cur = out[out.length - 1];
      if (cur && (cur + ' ' + w).length > 19) out.push(w); else out[out.length - 1] = cur ? cur + ' ' + w : w;
    }
    return out.length > 3 ? [out[0], out[1], out[2].slice(0, 16) + '…'] : out.map(l => l.length > 24 ? l.slice(0, 23) + '…' : l);
  }

  // items: {id,title,color,box,parent}  edges: {a,b,box}
  function sync(items, edges) {
    if (W === 1) measure();
    const now = performance.now(), seen = new Set(), first = !nodes.length;
    let changed = false, fresh = 0;
    for (const it of items) {
      seen.add(it.id);
      let n = byId.get(it.id);
      if (!n || n.dying) {
        const near = byId.get(it.parent) || byId.get(edges.find(e => e.a === it.id)?.b) || byId.get(edges.find(e => e.b === it.id)?.a);
        const a = nodes.length * 2.4, d = first ? 40 + 26 * Math.sqrt(nodes.length) * 1.5 : 90;
        const x = (near ? near.x : 0) + Math.cos(a) * d, y = (near ? near.y : 0) + Math.sin(a) * d;
        if (n) nodes.splice(nodes.indexOf(n), 1);
        n = {id: it.id, x, y, glow: 1, ph: Math.random() * 6.3, born: now + (first ? Math.min(fresh * 70, 1600) : 0), from: first ? null : near || null, r: 10, rr: 10};
        fresh++; nodes.push(n); byId.set(it.id, n); changed = true;
        if (!first) waves.push({n, t: now + 150});
      }
      if (n.title !== it.title) { n.title = it.title; n.lines = wrap(it.title); }
      n.color = it.color; n.box = it.box; n.deg = 0; n.kids = 0;
    }
    for (const n of nodes) if (!seen.has(n.id) && !n.dying) { n.dying = now; changed = true; }
    const old = new Map(links.map(l => [l.key, l]));
    adj = new Map(items.map(i => [i.id, new Set()]));
    const next = [];
    for (const e of edges) {
      const s = byId.get(e.a), t = byId.get(e.b);
      if (!s || !t) continue;
      const key = (e.box ? 'b' : 'l') + [e.a, e.b].sort().join('~');
      next.push(old.get(key) || (changed = true, {key, box: e.box, source: s, target: t, born: now + 250}));
      const l = next[next.length - 1]; l.source = s; l.target = t;
      if (e.box) s.kids++; else { s.deg++; t.deg++; }
      adj.get(e.a).add(e.b); adj.get(e.b).add(e.a);
    }
    if (next.length !== links.length) changed = true;
    links = next;
    for (const n of nodes) n.r = n.box ? Math.min(20 + 3 * Math.sqrt(n.kids), 34) : Math.min(10 + 6 * Math.sqrt(n.deg), 42);
    if (changed) {
      sim.nodes(nodes.filter(n => !n.dying)); linkF.links(links);
      if (first && nodes.length) { sim.alpha(1); for (let i = 0; i < 140; i++) sim.tick(); auto = true; snap(); }
      heat(first ? .25 : .45);
    }
  }

  function box(list) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (const n of list) { const w = Math.max(n.r, 62); a = Math.min(a, n.x - w); c = Math.max(c, n.x + w); b = Math.min(b, n.y - n.r); d = Math.max(d, n.y + n.r + 48); }
    return [a, b, c, d];
  }
  function aim(list) {
    if (!list.length) return;
    const [a, b, c, d] = box(list), w = Math.max(W - inset.r, 120), h = Math.max(H - inset.b, 120);
    const top = 34, bot = inset.b ? 20 : 78;
    to.k = Math.max(.12, Math.min(1.25, (w - 32) / (c - a), (h - top - bot) / (d - b)));
    to.x = (a + c) / 2 + inset.r / 2 / to.k; to.y = (b + d) / 2 + (inset.b / 2 + (bot - top) / 2) / to.k;
  }
  const live = () => nodes.filter(n => !n.dying);
  const fit = () => { auto = true; aim(live()); };
  const snap = () => { aim(live()); Object.assign(cam, to); };
  function zoom(f, sx = W / 2, sy = H / 2) {
    auto = false;
    const k = Math.max(.1, Math.min(3.5, to.k * f)), wx = to.x + (sx - W / 2) / to.k, wy = to.y + (sy - H / 2) / to.k;
    to.k = k; to.x = wx - (sx - W / 2) / k; to.y = wy - (sy - H / 2) / k;
  }
  function reveal(id) {
    const n = byId.get(id); if (!n) return;
    auto = false; to.k = Math.max(to.k, .75); to.x = n.x + inset.r / 2 / to.k; to.y = n.y + inset.b / 2 / to.k;
  }

  function lit() {
    const h = rubber?.a || hover;
    if (h) return new Set([h.id, ...(adj.get(h.id) || [])]);
    if (focus) return focus;
    if (sel) return new Set([sel, ...(adj.get(sel) || [])]);
    return null;
  }

  function draw(now) {
    const still = calm.matches;
    if (sim.alpha() > .003) { sim.tick(); if (still) while (sim.alpha() > .02) sim.tick(); }
    if (auto) aim(live());
    const f = still ? 1 : .13;
    for (const p of ['x', 'y', 'k']) cam[p] += (to[p] - cam[p]) * f;
    const {k} = cam, L = lit(), hot = rubber?.a?.id || hover?.id || sel, sway = still || nodes.length > 300 ? 0 : 2.2;

    for (const n of nodes) {
      const t = still ? 1 : (now - n.born) / 800;
      n.s = n.dying ? 1 - ease((now - n.dying) / (still ? 1 : 320)) : spring(t);
      let x = n.x, y = n.y;
      if (n.from && t < 1) { const e = ease(t); x = n.from.x + (x - n.from.x) * e; y = n.from.y + (y - n.from.y) * e; }
      if (n !== drag?.n) { x += Math.sin(now / 1900 + n.ph) * sway; y += Math.cos(now / 2300 + n.ph * 1.7) * sway; }
      n.sx = (x - cam.x) * k + W / 2; n.sy = (y - cam.y) * k + H / 2;
      n.rr += (n.r * (n === hover || n.id === sel ? 1.12 : 1) * (n === dropOn ? 1.35 : 1) - n.rr) * (still ? 1 : .2);
      n.glow += ((!L || L.has(n.id) ? 1 : .16) - n.glow) * (still ? 1 : .14);
    }
    if (nodes.some(n => n.dying && n.s <= 0)) nodes = nodes.filter(n => { if (n.dying && n.s <= 0) { if (byId.get(n.id) === n) byId.delete(n.id); return false; } return true; });

    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    for (const l of links) {
      const a = l.source, b = l.target, p = still ? 1 : ease((now - Math.max(l.born, a.born + 200, b.born + 200)) / 600);
      if (p <= 0) continue;
      const strong = hot && (a.id === hot || b.id === hot), g = Math.min(a.glow, b.glow);
      const ex = a.sx + (b.sx - a.sx) * p, ey = a.sy + (b.sy - a.sy) * p;
      cx.globalAlpha = g * (l.box ? .5 : .8); cx.strokeStyle = strong ? '#c9bcff' : '#7d7d7d';
      cx.lineWidth = strong && !l.box ? 2 : 1.2; cx.setLineDash(l.box ? [3, 6] : []);
      if (l.box && !still) cx.lineDashOffset = -now / 90;
      cx.beginPath(); cx.moveTo(a.sx, a.sy); cx.lineTo(ex, ey); cx.stroke();
      if (strong && !still && !l.box) {
        const o = a.id === hot ? [a, b] : [b, a];
        cx.fillStyle = o[0].color;
        for (let i = 0; i < 2; i++) { const q = (now / 1500 + i / 2 + a.ph) % 1; cx.globalAlpha = Math.sin(q * Math.PI); cx.beginPath(); cx.arc(o[0].sx + (o[1].sx - o[0].sx) * q, o[0].sy + (o[1].sy - o[0].sy) * q, 3, 0, 7); cx.fill(); }
      }
    }
    cx.setLineDash([]);
    waves = waves.filter(w => { const t = (now - w.t) / 900; if (t >= 1 || still) return false; if (t > 0) { cx.globalAlpha = (1 - t) * .7; cx.strokeStyle = w.n.color; cx.lineWidth = 2; cx.beginPath(); cx.arc(w.n.sx, w.n.sy, (w.n.r + ease(t) * 60) * k, 0, 7); cx.stroke(); } return true; });
    if (rubber) {
      cx.globalAlpha = 1; cx.strokeStyle = '#a68bff'; cx.lineWidth = 2.5; cx.setLineDash([7, 6]); cx.lineDashOffset = -now / 40;
      cx.beginPath(); cx.moveTo(rubber.a.sx, rubber.a.sy); cx.lineTo(rubber.b ? rubber.b.sx : rubber.x, rubber.b ? rubber.b.sy : rubber.y); cx.stroke(); cx.setLineDash([]);
    }
    const fs = Math.max(11, Math.min(17, 14.5 * k)), showAll = Math.min(1, Math.max(0, (k - .3) / .15));
    cx.textAlign = 'center'; cx.textBaseline = 'top'; cx.lineJoin = 'round';
    for (const n of nodes) {
      if (n.s <= 0) continue;
      const r = Math.max(2.5, n.rr * k) * n.s;
      cx.globalAlpha = n.glow; 
      if (n.id === sel || n === rubber?.b) { cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.beginPath(); cx.arc(n.sx, n.sy, r + 5, 0, 7); cx.stroke(); }
      cx.beginPath(); cx.arc(n.sx, n.sy, r, 0, 7);
      if (n.box) { cx.fillStyle = '#1e1e1e'; cx.fill(); cx.globalAlpha = n.glow * .22; cx.fillStyle = n.color; cx.fill(); cx.globalAlpha = n.glow; cx.strokeStyle = n.color; cx.lineWidth = Math.max(1.5, 3.5 * k); cx.stroke(); }
      else { cx.fillStyle = n.color; cx.fill(); }
    }
    // Une étiquette qui en recouvrirait une plus importante s'efface ; elle revient en zoomant.
    const rank = n => (n === hover ? 1e4 : 0) + (n.id === sel ? 5e3 : 0) + (L?.has(n.id) ? 1e3 : 0) + (n.shown ? 3 : 0) + (n.box ? 4 : n.deg), put = [];
    for (const n of [...nodes].sort((a, b) => rank(b) - rank(a))) {
      const w = Math.max(...n.lines.map(s => s.length)) * fs * .235, r = Math.max(2.5, n.rr * k) + 7, h = n.lines.length * fs * 1.25;
      const spot = up => { const y = up ? n.sy - r - h : n.sy + r, b = [n.sx - w, y + 2, n.sx + w, y + h - 3]; return put.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) ? null : b; };
      let b = spot(n.up); if (!b && (b = spot(!n.up))) { n.up = !n.up; n.lab = 0; }
      n.shown = !!b; if (b) put.push(b);
      n.lab = (n.lab ?? 0) + ((n.shown ? 1 : 0) - (n.lab ?? 0)) * (still ? 1 : .15);
    }
    for (const n of nodes) {
      const a = n.glow * n.lab * Math.min(1, Math.max(0, n.s)) * (L?.has(n.id) && L.size < 60 ? 1 : showAll);
      if (a < .03) continue;
      cx.globalAlpha = a; cx.font = `${n.box ? 700 : 500} ${fs}px Inter,system-ui,sans-serif`;
      const y = n.up ? n.sy - Math.max(2.5, n.rr * k) - 7 - n.lines.length * fs * 1.25 : n.sy + Math.max(2.5, n.rr * k) + 7;
      cx.strokeStyle = '#1e1e1e'; cx.lineWidth = 4; cx.fillStyle = '#f4f4f4';
      n.lines.forEach((s, i) => { cx.strokeText(s, n.sx, y + i * fs * 1.25); cx.fillText(s, n.sx, y + i * fs * 1.25); });
    }
    cx.globalAlpha = 1;
    requestAnimationFrame(draw);
  }

  // Souris et doigts
  let drag = null; const fingers = new Map(); let pinch = 0, lastTap = 0;
  const pos = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  function at(x, y, pad = 6, skip) {
    let best = null, bd = 1e9;
    for (const n of nodes) { if (n.dying || n === skip) continue; const d = Math.hypot(n.sx - x, n.sy - y) - Math.max(n.rr * cam.k, 4); if (d < pad && d < bd) { bd = d; best = n; } }
    return best;
  }
  const world = (x, y) => [cam.x + (x - W / 2) / cam.k, cam.y + (y - H / 2) / cam.k];
  function release() { if (drag?.n) { drag.n.fx = drag.n.fy = null; for (const n of nodes) if (n.box) n.fx = n.fy = null; } drag = null; rubber = null; dropOn = null; }
  cv.addEventListener('pointerdown', e => {
    const [x, y] = pos(e); cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [x, y]);
    if (fingers.size === 2) { release(); const [p, q] = [...fingers.values()]; pinch = Math.hypot(p[0] - q[0], p[1] - q[1]); return; }
    if (e.button) return;
    const n = at(x, y, e.pointerType === 'touch' ? 16 : 6);
    drag = {n, x, y, lx: x, ly: y, moved: false};
    if (n && !n.box && (linking || e.shiftKey)) { rubber = {a: n, x, y}; drag.link = true; }
  });
  cv.addEventListener('pointermove', e => {
    const [x, y] = pos(e);
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [x, y]);
    if (fingers.size === 2) { const [p, q] = [...fingers.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) zoom(d / pinch, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); pinch = d; return; }
    if (!drag) { hover = e.pointerType === 'touch' ? null : at(x, y); cv.style.cursor = hover ? (linking ? 'crosshair' : 'pointer') : 'grab'; return; }
    if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 5) return;
    if (!drag.moved) { drag.moved = true; auto = false; if (drag.n && !drag.link) for (const n of nodes) if (n.box && n !== drag.n) { n.fx = n.x; n.fy = n.y; } }
    if (drag.link) { rubber.x = x; rubber.y = y; const t = at(x, y, 14, drag.n); rubber.b = t && !t.box ? t : null; }
    else if (drag.n) {
      [drag.n.fx, drag.n.fy] = world(x, y); drag.n.x = drag.n.fx; drag.n.y = drag.n.fy; heat(.22);
      const t = drag.n.box ? null : at(x, y, 4, drag.n); dropOn = t?.box ? t : null;
    } else { to.x -= (x - drag.lx) / cam.k; to.y -= (y - drag.ly) / cam.k; cam.x = to.x; cam.y = to.y; }
    drag.lx = x; drag.ly = y;
  });
  function up(e) {
    fingers.delete(e.pointerId); if (fingers.size < 2) pinch = 0;
    const d = drag, r = rubber, t = dropOn; release();
    if (!d || e.type === 'pointercancel') return;
    if (d.link && d.moved) { if (r.b) on.link?.(d.n.id, r.b.id); return; }
    if (t) { on.move?.(d.n.id, t.id); return; }
    if (d.moved) { if (d.n) heat(.2); return; }
    if (d.n) return on.open?.(d.n.id);
    const now = performance.now();
    if (now - lastTap < 350) { lastTap = 0; on.create?.(); } else { lastTap = now; on.blank?.(); }
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => { if (!drag) hover = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = pos(e); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016) * (e.deltaMode ? 20 : 1)), x, y); }, {passive: false});
  function measure() { W = cv.clientWidth || 1; H = cv.clientHeight || 1; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr;
    const tall = Math.max(.6, Math.min(1.7, H / W)); sim.force('x').strength(.06 * tall); sim.force('y').strength(.06 / tall); }
  const size = new ResizeObserver(measure);
  size.observe(cv); requestAnimationFrame(draw);

  return {
    sync, fit, zoom, reveal, on: h => on = h,
    select: id => sel = id, focus: s => focus = s,
    link: v => { linking = v; cv.style.cursor = v ? 'crosshair' : 'grab'; },
    inset: (r, b) => { inset.r = r; inset.b = b; },
    replay(order) {
      const now = performance.now(), step = Math.min(260, 9000 / (order.length || 1)), done = new Set();
      order.forEach((id, i) => { const n = byId.get(id); if (!n) return; n.born = now + 250 + i * step; n.from = [...(adj.get(id) || [])].filter(x => done.has(x)).map(x => byId.get(x))[0] || null; done.add(id); waves.push({n, t: n.born + 100}); });
      fit(); return order.length * step + 1200;
    },
    at: id => { const n = byId.get(id); return n && [n.sx, n.sy]; }
  };
})();
