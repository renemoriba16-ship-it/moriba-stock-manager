// La galaxie : une planète par matière, construite en 3D à partir de formes simples.
const Monde = (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), RAY = 3, HAUT = V(0, 1, 0);
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let ren, scene, cam, soleil, lumiere, robot, yeux, police, mats = {}, W, H, etoileFilante, fete = null;
  let mode = 'galaxie', cible = null, station = -1, planetes = [], cb = {}, actif = true;
  let vol = null, vue = { x: 0, y: 0 }, vueC = { x: 0, y: 0 }, tourne = 0, vit = { x: 0, y: 0 }, rot = null;
  const camPos = V(0, 24, 40), camVise = V(0, 0, 0);

  // ---------- hasard et bruit
  const graine = n => () => (n = Math.imul(n ^ n >>> 15, 1 | n), n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n, ((n ^ n >>> 14) >>> 0) / 4294967296);
  const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const li = (a, b, t) => a + (b - a) * t, lis = t => t * t * (3 - 2 * t);
  function bruit(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = lis(x - X), v = lis(y - Y), w = lis(z - Z), g = (a, b, c) => h3(X + a, Y + b, Z + c); return li(li(li(g(0, 0, 0), g(1, 0, 0), u), li(g(0, 1, 0), g(1, 1, 0), u), v), li(li(g(0, 0, 1), g(1, 0, 1), u), li(g(0, 1, 1), g(1, 1, 1), u), v), w); }
  const fbm = (x, y, z, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * bruit(x, y, z); x = x * 2.03 + 11; y = y * 2.03 + 7; z = z * 2.03 + 3; a *= .5; } return s; };

  // ---------- fabrique de formes
  const C = c => new T.Color(c);
  const F3 = (g, c, x = 0, y = 0, z = 0, o = {}) => { const m = new T.Mesh(g); m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); if (o.s) m.scale.set(...o.s); m.userData = { c: C(c).convertSRGBToLinear(), l: o.l }; return m; };
  const G = (...m) => { const g = new T.Group(); m.flat().forEach(x => g.add(x)); return g; };
  const bte = (x, y, z) => new T.BoxGeometry(x, y, z), cyl = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n), cone = (r, h, n = 8) => new T.ConeGeometry(r, h, n), bou = (r, d = 1) => new T.IcosahedronGeometry(r, d), tore = (r, e, a = 24) => new T.TorusGeometry(r, e, 6, a);
  function txt(s, taille = .5, ep = .14) { const g = new T.TextGeometry(s, { font: police, size: taille, height: ep, curveSegments: 4, bevelEnabled: true, bevelThickness: .015, bevelSize: .012, bevelSegments: 1 }); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.max.x + b.min.x) / 2, 0, -ep / 2); return g; }
  // Fusionne tout un groupe en un ou deux maillages : peu d'appels de dessin, donc fluide sur téléphone.
  function fusion(groupe) {
    groupe.updateMatrixWorld(true); const lots = [{ p: [], n: [], c: [] }, { p: [], n: [], c: [] }];
    groupe.traverse(m => { if (!m.isMesh) return; let g = m.geometry; if (g.index) g = g.toNonIndexed(); else g = g.clone(); g.applyMatrix4(m.matrixWorld); g.computeVertexNormals(); const L = lots[m.userData.l ? 1 : 0], p = g.attributes.position.array, n = g.attributes.normal.array, c = m.userData.c; for (let i = 0; i < p.length; i += 3) { L.p.push(p[i], p[i + 1], p[i + 2]); L.n.push(n[i], n[i + 1], n[i + 2]); L.c.push(c.r, c.g, c.b); } });
    const out = new T.Group(); lots.forEach((L, i) => { if (!L.p.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(L.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(L.c, 3)); const m = new T.Mesh(g, i ? mats.lum : mats.mat); m.castShadow = !i; m.receiveShadow = !i; out.add(m); }); return out;
  }

  // ---------- décors
  const arbre = (a, b) => r => G(F3(cyl(.03, .045, .22, 6), '#7a4a2a', 0, .1), F3(cone(.17, .3, 7), a, 0, .32), F3(cone(.12, .24, 7), b || a, 0, .48));
  const immeuble = (cs, l) => r => { const h = .25 + r() * .6, g = [F3(bte(.2, h, .2), cs[r() * cs.length | 0], 0, h / 2)]; for (let y = .09; y < h - .04; y += .1) g.push(F3(bte(.205, .025, .12), l, 0, y, 0, { l: 1 })); return G(g); };
  const colonne = c => r => { const h = .35 + r() * .35; return G(F3(bte(.24, .05, .24), c, 0, .02), F3(cyl(.07, .085, h, 10), c, 0, h / 2 + .04), F3(bte(.2, .05, .2), c, 0, h + .06)); };
  const DEC = {
    lettre: cs => r => { const s = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[r() * 26 | 0], t = .34 + r() * .36; return G(F3(txt(s, t, .15), cs[r() * cs.length | 0], 0, -.03, 0, { r: [(r() - .5) * .3, r() * 6, (r() - .5) * .35] })); },
    livres: cs => r => G([0, 1, 2].slice(0, 2 + r() * 2 | 0).map(i => F3(bte(.34 - i * .03, .07, .24), cs[(i + r() * 4 | 0) % cs.length], 0, .04 + i * .075, 0, { r: [0, (r() - .5) * .8, 0] }))),
    plume: () => () => G(F3(cyl(.012, .012, .5, 5), '#fff4e0', 0, .25, 0, { r: [0, 0, .25] }), F3(cone(.08, .42, 5), '#ffffff', -.07, .42, 0, { r: [0, 0, .25], s: [1, 1, .25] }), F3(cyl(.1, .12, .13, 9), '#2b1a3f', .06, .06)),
    solide: cs => r => { const c = cs[r() * cs.length | 0], k = r() * 5 | 0, g = [bte(.28, .28, .28), cone(.18, .36, 4), new T.OctahedronGeometry(.2), cyl(.13, .13, .3, 18), new T.DodecahedronGeometry(.18)][k]; return G(F3(cyl(.2, .22, .04, 6), '#ffffff', 0, .01), F3(g, c, 0, .3, 0, { r: [k ? 0 : .5, r() * 3, k ? 0 : .6] })); },
    chiffre: cs => r => G(F3(txt('0123456789+=×π'[r() * 14 | 0], .3 + r() * .25, .12), cs[r() * cs.length | 0], 0, 0, 0, { r: [0, r() * 6, (r() - .5) * .3] })),
    pyramide: c => r => { const s = .25 + r() * .25; return G(F3(cone(s, s * 1.15, 4), c, 0, s * .5)); },
    tour: c => r => { const h = .4 + r() * .25, g = [F3(cyl(.13, .16, h, 10), c, 0, h / 2), F3(cyl(.17, .14, .08, 10), c, 0, h)]; for (let i = 0; i < 6; i++) g.push(F3(bte(.05, .07, .05), c, .14 * Math.cos(i * 1.047), h + .07, .14 * Math.sin(i * 1.047))); g.push(F3(bte(.05, .1, .02), '#5a2f12', 0, .06, .16)); return G(g); },
    temple: (c, t) => () => { const g = [F3(bte(.62, .06, .42), c, 0, .03), F3(bte(.62, .06, .42), c, 0, .42)]; for (const x of [-.25, -.08, .08, .25]) for (const z of [-.16, .16]) g.push(F3(cyl(.03, .035, .32, 8), c, x, .22, z)); g.push(F3(cyl(.38, .38, .4, 3), t, 0, .52, 0, { r: [Math.PI / 2, Math.PI, 0], s: [.85, 1, .42] })); return G(g); },
    drapeau: () => () => G(F3(cyl(.012, .015, .6, 6), '#e8e8f0', 0, .3), F3(bte(.11, .2, .015), '#2340c8', .065, .48), F3(bte(.11, .2, .015), '#ffffff', .175, .48), F3(bte(.11, .2, .015), '#e8323c', .285, .48)),
    urne: () => () => G(F3(bte(.26, .22, .2), '#cfe4ff', 0, .12), F3(bte(.28, .03, .22), '#5b3aa0', 0, .24), F3(bte(.1, .13, .01), '#ffffff', 0, .3)),
    mont: (a, b) => r => { const h = .4 + r() * .4; return G(F3(cone(h * .6, h, 6), a, 0, h * .42, 0, { r: [0, r() * 3, 0] }), F3(cone(h * .23, h * .38, 6), b, 0, h * .75)); },
    fiole: cs => r => { const c = cs[r() * cs.length | 0]; return G(F3(cone(.17, .28, 12), c, 0, .13, 0, { l: 1 }), F3(cyl(.045, .045, .2, 10), '#e8f6ff', 0, .32), F3(cyl(.06, .06, .03, 10), '#ffffff', 0, .42)); },
    cristal: cs => r => G([0, 1, 2].map(i => F3(new T.OctahedronGeometry(.1), cs[i % cs.length], (r() - .5) * .22, .14, (r() - .5) * .22, { s: [.7, 1.6 + r() * 1.6, .7], r: [(r() - .5) * .6, 0, (r() - .5) * .6], l: r() > .6 }))),
    adn: () => () => { const g = []; for (let i = 0; i < 13; i++) { const a = i * .55, y = .05 + i * .065, x = .12 * Math.cos(a), z = .12 * Math.sin(a); g.push(F3(bou(.035, 0), '#fff1f7', x, y, z), F3(bou(.035, 0), '#7ce0ff', -x, y, -z), F3(cyl(.01, .01, .24, 4), i % 2 ? '#ffd23f' : '#8cf0a8', 0, y, 0, { r: [0, -a, Math.PI / 2] })); } return G(g); },
    champi: cs => r => { const h = .15 + r() * .22; return G(F3(cyl(.035, .05, h, 8), '#fff0e6', 0, h / 2), F3(new T.SphereGeometry(.15, 12, 6, 0, 7, 0, 1.6), cs[r() * cs.length | 0], 0, h - .02)); },
    cellule: () => r => G(F3(bou(.17, 2), '#ff9cc7', 0, .15), F3(bou(.07, 1), '#7a1650', .09, .2, .09, { l: 1 })),
    puce: () => r => { const g = [F3(bte(.3, .07, .3), '#16222c', 0, .05), F3(bte(.12, .02, .12), '#4df0c0', 0, .1, 0, { l: 1 })]; for (const i of [-.1, 0, .1]) g.push(F3(bte(.4, .02, .03), '#d7dee4', 0, .03, i), F3(bte(.03, .02, .4), '#d7dee4', i, .03, 0)); return G(g); },
    antenne: () => () => G(F3(cyl(.015, .03, .45, 6), '#e6edf2', 0, .22), F3(new T.SphereGeometry(.16, 12, 6, 0, 7, 0, 1.1), '#ffffff', 0, .56, 0, { r: [2.5, 0, 0] }), F3(bou(.035, 0), '#ff5a3c', .0, .52, .1, { l: 1 })),
    engrenage: cs => r => { const c = cs[r() * cs.length | 0], g = [F3(cyl(.17, .17, .07, 16), c, 0, .22, 0, { r: [1.57, 0, 0] }), F3(cyl(.05, .05, .09, 10), '#16222c', 0, .22, 0, { r: [1.57, 0, 0] })]; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.push(F3(bte(.07, .07, .07), c, .19 * Math.cos(a), .22 + .19 * Math.sin(a), 0, { r: [0, 0, a] })); } return G(g); },
    bigben: () => () => G(F3(bte(.17, .62, .17), '#e9c98b', 0, .31), F3(bte(.21, .16, .21), '#d9ab5c', 0, .66), F3(cyl(.06, .06, .22, 14), '#ffffff', 0, .66, 0, { r: [1.57, 0, 0], l: 1 }), F3(cone(.16, .28, 4), '#2f6b5c', 0, .88, 0, { r: [0, .785, 0] })),
    bulle: cs => r => { const w = ['Hi!', 'Yes', 'Why?', 'OK', 'Go!'][r() * 5 | 0]; return G(F3(cyl(.012, .012, .3, 5), '#fff', 0, .15), F3(bte(.44, .26, .07), cs[r() * cs.length | 0], 0, .42), F3(cone(.06, .12, 4), '#ffffff', -.1, .26, 0, { r: [Math.PI, 0, 0] }), F3(txt(w, .12, .1), '#ffffff', 0, .37)); },
    cabine: () => () => G(F3(bte(.18, .42, .18), '#e0202e', 0, .21), F3(bte(.12, .28, .185), '#cdeffb', 0, .22, 0, { l: 1 }), F3(bte(.185, .28, .12), '#cdeffb', 0, .22, 0, { l: 1 }), F3(bte(.2, .05, .2), '#b8101d', 0, .43))
  };
  // sol : [profond, bas, moyen, haut] ; eau, nuages, relief, décors, anneau
  const STYLE = {
    maths: { sol: ['#123a9c', '#2264e8', '#4c93ff', '#e6f3ff'], halo: '#5aa2ff', amp: .34, pas: 7, dec: [DEC.solide(['#ffd23f', '#ff5d73', '#36e0c8', '#ffffff']), DEC.chiffre(['#ffffff', '#ffd23f', '#9fe8ff'])], anneau: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '×', '÷', '=', 'π', '√', '%'], enc: ['#ffffff', '#ffd23f'] },
    francais: { sol: ['#8c1626', '#e23b3b', '#ff7a5c', '#fff3e2'], halo: '#ff8a7a', amp: .3, pas: 6, nuages: '#fff3ea', dec: [DEC.lettre(['#fff8ec', '#ffd23f', '#4a1a6e', '#38c6bf']), DEC.lettre(['#fff8ec', '#ffb14a', '#4a1a6e']), DEC.livres(['#ffd23f', '#3ec6c0', '#5b1230', '#fff8ec']), DEC.plume()], anneau: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], enc: ['#fff8ec', '#ffd23f'] },
    histoire: { sol: ['#9a5a10', '#e2a01c', '#f7c64a', '#fff0bf'], halo: '#ffd873', amp: .36, pas: 8, dec: [DEC.pyramide('#ffdf8a'), DEC.tour('#e8d7b4'), colonne('#fffaf0'), DEC.temple('#fffaf0', '#c8452c')], anneau: ['476', '1492', '1789', '1914', '1945', '1989'], enc: ['#fff6dc', '#ff7a3c'] },
    geographie: { sol: ['#0c5f8f', '#e9d79a', '#38b464', '#1f8a4c'], halo: '#6fe3c2', amp: .5, eau: '#1fa4e0', nuages: '#ffffff', dec: [arbre('#1c8f4e', '#37c06c'), DEC.mont('#7d8a78', '#ffffff'), immeuble(['#f4f6f8', '#ff8a5c', '#ffd23f'], '#fff3b0')], anneau: ['N', 'E', 'S', 'O'], enc: ['#ffffff', '#ffd23f'], rares: 1 },
    emc: { sol: ['#3a1a7a', '#6a3cc0', '#a27af0', '#f3eaff'], halo: '#b996ff', amp: .28, pas: 6, dec: [DEC.temple('#ffffff', '#ffd23f'), DEC.drapeau(), DEC.urne(), colonne('#ffffff')], anneau: ['LIBERTÉ', 'ÉGALITÉ', 'FRATERNITÉ'], enc: ['#6f95ff', '#ffffff', '#ff5c66'] },
    physique: { sol: ['#4a1420', '#8a2c1c', '#cf5420', '#ffb85a'], halo: '#ffa052', amp: .42, eau: '#ff7a1a', lave: 1, dec: [DEC.fiole(['#4df0ff', '#b6ff5c', '#ff6fd0']), DEC.cristal(['#ffe58a', '#ff6f3c', '#4df0ff']), DEC.mont('#8a3514', '#ffcf5c')], anneau: ['H', 'He', 'C', 'N', 'O', 'Na', 'Cl', 'Fe', 'Cu', 'Zn'], enc: ['#fff0d0', '#6ff3ff'], atomes: 1 },
    svt: { sol: ['#7d1650', '#e0528f', '#ff93be', '#ffe6f0'], halo: '#ff9cc9', amp: .4, eau: '#38c9c4', nuages: '#fff0f7', dec: [DEC.adn(), DEC.champi(['#ff5d73', '#ffd23f', '#8d5cf0']), DEC.cellule(), arbre('#23b384', '#7fe8a4')], anneau: ['A', 'T', 'G', 'C', 'A', 'T', 'G', 'C'], enc: ['#ffd23f', '#8cf0d0', '#ffffff', '#ff7ab0'], rares: 1 },
    techno: { sol: ['#1c2a36', '#40566a', '#7890a4', '#dfe8ee'], halo: '#6ff0d0', amp: .3, pas: 5, dec: [DEC.puce(), DEC.antenne(), DEC.engrenage(['#ffb224', '#dfe8ee', '#ff6a3c']), immeuble(['#24323e', '#3a4d5e'], '#4df0c0')], anneau: [...'0110100101100101'], enc: ['#4df0c0', '#e8fff8'] },
    anglais: { sol: ['#075a66', '#10a5ae', '#4fd6cc', '#e4fff8'], halo: '#6cf0e6', amp: .4, eau: '#1877d8', nuages: '#ffffff', dec: [DEC.bigben(), DEC.bulle(['#e0202e', '#24349c', '#ff9a2e']), DEC.cabine(), arbre('#1f9a6a', '#7fe08c')], anneau: ['HELLO', 'WHY', 'HOW', 'WHEN', 'WHO'], enc: ['#ffffff', '#ff6a70'] }
  };

  function hauteur(d, s, sd) { let n = fbm(d.x * 1.5 + sd, d.y * 1.5, d.z * 1.5 - sd); n = (n - .47) * 2.4; if (s.pas) n = Math.round(n * s.pas) / s.pas; return Math.max(-.6, Math.min(1, n)); }
  function planete(m, i, det) {
    const s = STYLE[m.id], r = graine(97 + i * 131), sd = i * 17.3, P = { id: m.id, m, s, g: new T.Group(), spin: new T.Group(), sts: [], phase: r() * 6 };
    const geo = new T.IcosahedronGeometry(1, det), p = geo.attributes.position, col = new Float32Array(p.count * 3), pal = s.sol.map(c => C(c).convertSRGBToLinear()), d = V(), ray = n => RAY * (1 + n * s.amp * .28);
    for (let k = 0; k < p.count; k++) { d.fromBufferAttribute(p, k).normalize(); const n = hauteur(d, s, sd); d.multiplyScalar(ray(n)); p.setXYZ(k, d.x, d.y, d.z); }
    const c = C(0), a = V(), b = V(), e = V();
    for (let k = 0; k < p.count; k += 3) { const h = (a.fromBufferAttribute(p, k).length() + b.fromBufferAttribute(p, k + 1).length() + e.fromBufferAttribute(p, k + 2).length()) / 3; let t = ((h / RAY - 1) / (s.amp * .28) + .5) / 1.35 * 3; t = Math.max(0, Math.min(2.999, t)); c.copy(pal[t | 0]).lerp(pal[(t | 0) + 1], t % 1).multiplyScalar(.93 + r() * .14); for (let j = 0; j < 3; j++) col.set([c.r, c.g, c.b], (k + j) * 3); }
    geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const sol = new T.Mesh(geo, mats.mat); sol.receiveShadow = sol.castShadow = true; P.spin.add(sol);
    if (s.eau) { const w = new T.Mesh(new T.IcosahedronGeometry(RAY * 1.0, 24), s.lave ? new T.MeshBasicMaterial({ color: s.eau, toneMapped: false }) : new T.MeshStandardMaterial({ color: s.eau, roughness: .12, metalness: .25, transparent: true, opacity: .88 })); w.receiveShadow = true; P.spin.add(w); }
    // balises des chapitres, en spirale
    const N = m.chap.length, or = Math.PI * (3 - Math.sqrt(5));
    m.chap.forEach((ch, k) => { const y = li(.55, -.55, N > 1 ? k / (N - 1) : .5), q = Math.sqrt(1 - y * y), th = k * or * (N < 8 ? .72 : 1), dir = V(Math.sin(th) * q, y, Math.cos(th) * q), g = new T.Group(), h = Math.max(0, hauteur(dir, s, sd));
      const socle = new T.Mesh(cyl(.17, .21, .09, 8), mats.socle), lampe = new T.Mesh(bou(.085, 1), new T.MeshBasicMaterial({ color: '#fff' })), rai = new T.Mesh(new T.CylinderGeometry(.03, .13, 1.1, 14, 1, true), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .4, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      socle.castShadow = true; lampe.position.y = .15; rai.position.y = .62; g.add(socle, lampe, rai); g.position.copy(dir).multiplyScalar(ray(h) + .02); g.quaternion.setFromUnitVectors(HAUT, dir); g.visible = false; P.spin.add(g); P.sts.push({ dir, g, lampe, rai, ch }); });
    // décors posés sur le sol
    const tout = new T.Group(), nb = 42; let pose = 0, essais = 0; const dirs = [];
    while (pose < nb && essais++ < 900) { const v = V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); if (v.lengthSq() > 1 || v.lengthSq() < .1) continue; v.normalize(); const n = hauteur(v, s, sd); if (s.eau && n < .06) continue; if (P.sts.some(x => x.dir.dot(v) > .975) || dirs.some(x => x.dot(v) > .984)) continue; dirs.push(v); const o = s.dec[pose % s.dec.length](r), k = 1 + r() * .5; o.scale.setScalar(k); o.position.copy(v).multiplyScalar(ray(n) - .02); o.quaternion.setFromUnitVectors(HAUT, v); tout.add(o); pose++; }
    P.spin.add(fusion(tout));
    // anneau de lettres, chiffres, dates…
    const an = new T.Group(), RA = RAY * 1.5; let mots = s.anneau, tl = mots.some(x => x.length > 2) ? .4 : .44;
    const suite = []; const reps = s.rares ? 1 : Math.max(1, Math.round((mots.length > 14 ? 1 : 17 / (mots.join('').length + mots.length)))); for (let k = 0; k < reps; k++) mots.forEach((w, j) => { suite.push(...[...w].map(x => [x, s.enc[(mots.length > 8 ? (j % 5 ? 0 : 1) : j) % s.enc.length], w.length > 1])); suite.push(null); });
    const pasA = Math.PI * 2 / suite.reduce((q, x) => q + (x ? 1 : .8), 0); let ang = 0; suite.forEach(x => { if (x) { const me = F3(txt(x[0], tl, .12), x[1], Math.sin(ang) * RA, -.25, Math.cos(ang) * RA); me.rotation.y = ang; an.add(me); ang += pasA; } else ang += pasA * .8; });
    P.anneau = fusion(an); P.anneau.traverse(o => { o.castShadow = false; }); const inc = new T.Group(); inc.rotation.set(.42, 0, (i % 2 ? 1 : -1) * .3); inc.add(P.anneau); P.g.add(inc);
    const fil = new T.Mesh(new T.TorusGeometry(RA, .012, 4, 90), new T.MeshBasicMaterial({ color: s.halo, transparent: true, opacity: .5 })); fil.rotation.x = Math.PI / 2; fil.position.y = -.4; inc.add(fil);
    if (s.nuages) { const n = new T.Group(); for (let k = 0; k < 13; k++) { const v = V(r() - .5, (r() - .5) * .9, r() - .5).normalize(), o = G([0, 1, 2, 3].map(q => F3(bou(.13 + r() * .11, 1), s.nuages, (q - 1.5) * .19, r() * .06, (r() - .5) * .14))); o.position.copy(v).multiplyScalar(RAY * 1.27); o.quaternion.setFromUnitVectors(HAUT, v); n.add(o); } P.nuages = fusion(n); P.g.add(P.nuages); }
    if (s.atomes) { P.atomes = []; for (let k = 0; k < 3; k++) { const at = new T.Group(); at.add(fusion(G([0, 1, 2, 3, 4].map(q => F3(bou(.12, 1), q % 2 ? '#ff4d5e' : '#ffe58a', Math.cos(q * 1.26) * .11, Math.sin(q * 1.26) * .11, (q % 2) * .1))))); for (let q = 0; q < 3; q++) { const o = new T.Group(), t2 = new T.Mesh(tore(.5, .008, 48), new T.MeshBasicMaterial({ color: '#9ff6ff' })), el = new T.Mesh(bou(.06, 1), new T.MeshBasicMaterial({ color: '#dffcff' })); el.position.x = .5; o.add(t2, el); o.rotation.set(q * 1.05, q * 2.1, 0); at.add(o); } const v = V(Math.sin(k * 2.1 + .5), .55 - k * .5, Math.cos(k * 2.1 + .5)).normalize().multiplyScalar(RAY * 1.42); at.position.copy(v); P.spin.add(at); P.atomes.push(at); } }
    // halo d'atmosphère
    const halo = new T.Mesh(new T.IcosahedronGeometry(RAY * 1.3, 20), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, uniforms: { c: { value: C(s.halo) } }, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*position);v=normalize(p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;varying vec3 n,v;void main(){float f=pow(clamp(dot(n,v),0.,1.)*1.55,3.2);gl_FragColor=vec4(c,min(f*.5,.62));}' })); P.g.add(halo);
    P.g.add(P.spin); scene.add(P.g); return P;
  }

  // Emplacements choisis pour que tout soit visible : large (4 + 2 + 3) ou portrait (2 colonnes, le soleil au milieu)
  const LARGE = [[3.4, 11.5], [14.6, 10.4], [23.4, 0], [19.5, -11.5], [6.7, -13], [-6.7, -13], [-19.5, -11.5], [-23, 1], [-8, 11]], PORT = [[-5.2, 20], [5.2, 22], [5.4, 10.5], [-5.4, 8.6], [-5.4, -2.6], [5.2, -12], [-5.2, -14], [5, -24], [-5, -26]], portrait = () => W / H < 1.1;
  function place(P, i, t) { const q = (portrait() ? PORT : LARGE)[i % 9]; P.g.position.set(q[0] + (calme ? 0 : Math.sin(t * .23 + P.phase) * .35), calme ? 0 : Math.sin(t * .5 + P.phase) * .4, q[1] * (portrait() ? .86 : 1)); }
  const posSoleil = () => portrait() ? V(5, 0, -.8) : V(0, 0, -1);
  const camGal = () => { const k = portrait() ? Math.max(1, .46 / (W / H)) : Math.max(1, 1.66 / (W / H)), d = V(Math.sin(tourne) * 14, 0, 0); return portrait() ? [V(0, 70 * k, 28).add(d), V(0, 0, 2)] : [V(0, 27 * k, 39 * k).add(d), V(0, 0, 1.2)]; };
  function objectif() { // où la caméra doit être
    if (mode === 'galaxie') return camGal(); const p = cible.g.position, dir = V(0, .3, 1).normalize(), port = portrait(), d = port ? 15.5 : 13.4; if (station >= 0) return [p.clone().add(V(0, 4.9, 7.4)), p.clone().add(V(0, 2.75, .4))]; return [p.clone().addScaledVector(dir, d), p.clone()];
  }
  function voler() { if (calme) { vol = null; const o = objectif(); camPos.copy(o[0]); camVise.copy(o[1]); return; } vol = { t: 0, a: camPos.clone(), b: camVise.clone(), d: camPos.distanceTo(objectif()[0]) > 12 ? 1.9 : 1 }; }
  function versStation(k) { const st = cible.sts[k], w = st.dir.clone().applyQuaternion(cible.spin.quaternion), c = (station >= 0 ? V(0, .84, .54) : V(0, .3, 1)).normalize(); rot = new T.Quaternion().setFromUnitVectors(w, c).multiply(cible.spin.quaternion); if (calme) { cible.spin.quaternion.copy(rot); rot = null; } vit.x = vit.y = 0; }

  function ciel() {
    const w = 640, h = 320, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w, h), D = im.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const th = i / w * 6.2832, ph = j / h * Math.PI, X = Math.sin(ph) * Math.cos(th), Y = Math.cos(ph), Z = Math.sin(ph) * Math.sin(th), a = Math.max(0, fbm(X * 2 + 5, Y * 2, Z * 2, 5) - .42) * 3, b = Math.max(0, fbm(X * 1.7 - 9, Y * 1.7 + 4, Z * 1.7, 5) - .46) * 3, k = (j * w + i) * 4; D[k] = 7 + a * 105 + b * 6; D[k + 1] = 9 + a * 22 + b * 86; D[k + 2] = 30 + a * 82 + b * 104; D[k + 3] = 255; }
    x.putImageData(im, 0, 0); const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; scene.add(new T.Mesh(new T.SphereGeometry(400, 32, 20), new T.MeshBasicMaterial({ map: tx, side: T.BackSide, depthWrite: false, toneMapped: false })));
    const r = graine(5), n = 2600, p = new Float32Array(n * 3), c = new Float32Array(n * 3), v = V(), te = ['#ffffff', '#bfe0ff', '#ffe2b8', '#ffc6d8'].map(C); for (let i = 0; i < n; i++) { v.set(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(200 + r() * 150); p.set([v.x, v.y, v.z], i * 3); const q = te[r() * 4 | 0], l = .35 + r() * .65; c.set([q.r * l, q.g * l, q.b * l], i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); scene.add(new T.Points(g, new T.PointsMaterial({ size: 3.4, map: lueur('#fff', .15), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })));
  }
  function lueur(c, dur = 0) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, c); g.addColorStop(.2 + dur, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(cv); }
  function lumineux(c, s, o = 1) { const m = new T.Sprite(new T.SpriteMaterial({ map: lueur(c), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, toneMapped: false })); m.scale.set(s, s, 1); return m; }
  function faireSoleil() { soleil = new T.Group(); const b = new T.Mesh(new T.IcosahedronGeometry(2.7, 3), new T.MeshBasicMaterial({ color: '#ffd75e', toneMapped: false })), b2 = new T.Mesh(new T.IcosahedronGeometry(2.95, 1), new T.MeshBasicMaterial({ color: '#fff3c0', wireframe: true, transparent: true, opacity: .5, toneMapped: false })); soleil.add(b, b2, lumineux('rgba(255,170,60,.75)', 20), lumineux('rgba(255,235,170,.9)', 10)); soleil.userData.cage = b2; scene.add(soleil);
  }
  function faireRobot() {
    robot = new T.Group(); robot.add(fusion(G(F3(new T.SphereGeometry(.42, 24, 16), '#ffffff', 0, .5, 0, { s: [1.1, .92, .95] }), F3(new T.SphereGeometry(.35, 24, 16), '#101a3a', 0, .5, .12, { s: [1.05, .78, .95] }), F3(cyl(.05, .05, .1, 10), '#ff6a8a', -.5, .5, 0, { r: [0, 0, 1.57], s: [2.2, 1, 2.2] }), F3(cyl(.05, .05, .1, 10), '#ff6a8a', .5, .5, 0, { r: [0, 0, 1.57], s: [2.2, 1, 2.2] }), F3(cyl(.012, .012, .22, 6), '#dfe6f5', 0, .98), F3(bou(.055, 1), '#ffd23f', 0, 1.12, 0, { l: 1 }), F3(new T.SphereGeometry(.27, 20, 14), '#ffffff', 0, -.05, 0, { s: [1, 1.05, .9] }), F3(bou(.07, 1), '#4df0ff', 0, .02, .23, { l: 1 }), F3(bou(.09, 1), '#ffffff', -.37, .0, .08), F3(bou(.09, 1), '#ffffff', .37, .08, .08), F3(cone(.13, .26, 10), '#ffb03c', 0, -.45, 0, { r: [Math.PI, 0, 0], l: 1 }))));
    yeux = new T.Group(); for (const x of [-.13, .13]) { const o = new T.Mesh(new T.SphereGeometry(.055, 12, 8), new T.MeshBasicMaterial({ color: '#6ff6ff', toneMapped: false })); o.position.set(x, .53, .45); o.scale.set(1, 1.5, .4); yeux.add(o); } robot.add(yeux); robot.scale.setScalar(.6); cam.add(robot);
  }

  function taille() { W = innerWidth; H = innerHeight; ren.setSize(W, H, false); cam.aspect = W / H; cam.fov = W / H < .8 ? 46 : 40; cam.updateProjectionMatrix(); soleil.position.copy(posSoleil()); }
  function projette(v) { const q = v.clone().project(cam); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H, z: q.z }; }
  let avant = 0, temps = 0;
  function image(ms) {
    requestAnimationFrame(image); if (document.hidden || !actif) return; const dt = Math.min(.05, (ms - avant) / 1000 || .016); avant = ms; temps += dt; const t = temps;
    planetes.forEach((P, i) => { if (mode === 'galaxie' || (vol && P !== cible)) place(P, i, t); if (!calme) { P.anneau.rotation.y += dt * .13; if (P.nuages) P.nuages.rotation.y += dt * .035; P.atomes?.forEach((a, k) => { a.rotation.y += dt * 1.5; a.rotation.x += dt * (.5 + k * .2); }); } });
    if (!calme) planetes.forEach(P => { if (P !== cible) P.spin.rotateOnWorldAxis(HAUT, dt * .16); });
    if (cible) { if (rot) { cible.spin.quaternion.slerp(rot, 1 - Math.exp(-dt * 5)); if (cible.spin.quaternion.angleTo(rot) < .004) rot = null; } else if (!doigt && station < 0) { cible.spin.rotateOnWorldAxis(HAUT, vit.x * dt + (calme ? 0 : dt * .05)); cible.spin.rotateOnWorldAxis(V(1, 0, 0), vit.y * dt); vit.x *= Math.exp(-dt * 2.4); vit.y *= Math.exp(-dt * 2.4); } }
    else if (!doigt) { tourne = Math.max(-.7, Math.min(.7, tourne - vit.x * dt * .06)); vit.x *= Math.exp(-dt * 2.4); }
    const o = objectif(); let fov = W / H < .8 ? 46 : 40;
    if (vol) { vol.t += dt / vol.d; const e = vol.t >= 1 ? 1 : vol.t < .5 ? 4 * vol.t ** 3 : 1 - (-2 * vol.t + 2) ** 3 / 2; camPos.lerpVectors(vol.a, o[0], e); camVise.lerpVectors(vol.b, o[1], e); if (vol.d > 1.5) fov += Math.sin(e * Math.PI) * 20; if (vol.t >= 1) vol = null; } else { const k = 1 - Math.exp(-dt * 6); camPos.lerp(o[0], k); camVise.lerp(o[1], k); }
    cam.position.copy(camPos); cam.lookAt(camVise); cam.fov = fov; const kv = calme ? 1 : 1 - Math.exp(-dt * 4); vueC.x += (vue.x - vueC.x) * kv; vueC.y += (vue.y - vueC.y) * kv; cam.setViewOffset(W, H, vueC.x, vueC.y, W, H); cam.updateMatrixWorld();
    const foc = cible ? cible.g.position : V(0, 0, 0); lumiere.position.copy(foc).add(V(-9, 13, 12)); lumiere.target.position.copy(foc); lumiere.target.updateMatrixWorld();
    soleil.visible = mode === 'galaxie' || !!vol; if (!calme) { soleil.userData.cage.rotation.y += dt * .2; soleil.userData.cage.rotation.x += dt * .1; }
    if (!vol && cible) planetes.forEach(P => P.g.visible = P === cible); else planetes.forEach(P => P.g.visible = true);
    const port = portrait(), rx = port ? -(W / H) * (mode === 'galaxie' ? 1.62 : 1.45) : -(W / H) * 1.62; robot.visible = !(port && station >= 0); robot.position.set((port ? rx : rx) + vueC.x / H * 5.1, (port ? (mode === 'galaxie' ? -1.62 : 1.35) : -1.32) - vueC.y / H * 5.1 + (calme ? 0 : Math.sin(t * 1.8) * .07), -7); robot.scale.setScalar(port ? (mode === 'galaxie' ? .32 : .42) : .62); robot.rotation.set(.05, .38 + (calme ? 0 : Math.sin(t * .8) * .18), 0); yeux.scale.y = !calme && t % 4.2 < .12 ? .12 : 1;
    if (cible) cible.sts.forEach((s, i) => { const v = mode !== 'galaxie'; s.g.visible = v; s.rai.material.opacity = (s.o || .3) * (calme ? 1 : .8 + .2 * Math.sin(t * 2.4 + i)); s.rai.scale.y = i === station ? 1.5 : 1; });
    if (!calme) { etoileFilante.t += dt; const f = etoileFilante; if (f.t > 6) { f.t = 0; f.a.set((Math.random() - .5) * 90, 25 + Math.random() * 25, -90).add(camVise); } f.position.copy(f.a).add(V(f.t * 60, -f.t * 18, 0)); f.material.opacity = f.t < 1 ? Math.sin(f.t * 3.14) : 0; }
    if (fete) { fete.t += dt; const p = fete.geometry.attributes.position; for (let i = 0; i < fete.v.length; i++) { const v = fete.v[i]; v.multiplyScalar(1 - dt * .9); p.setXYZ(i, p.getX(i) + v.x * dt, p.getY(i) + v.y * dt, p.getZ(i) + v.z * dt); } p.needsUpdate = true; fete.material.opacity = Math.max(0, 1 - fete.t / 2.6); if (fete.t > 2.6) { scene.remove(fete); fete.geometry.dispose(); fete = null; } }
    ren.render(scene, cam); etiquettes();
  }
  function etiquettes() {
    if (mode === 'galaxie') { if (!vol) cb.galaxie(planetes.map(P => { const c = projette(P.g.position), b = projette(P.g.position.clone().add(V(0, -RAY * 1.12, 0).applyQuaternion(cam.quaternion))); return { id: P.id, x: c.x, y: b.y }; }), projette(soleil.position.clone().add(V(0, -3.2, 0).applyQuaternion(cam.quaternion)))); else cb.galaxie(null); }
    else cb.stations(vol && vol.d > 1.5 ? null : cible.sts.map(s => { const w = s.dir.clone().applyQuaternion(cible.spin.quaternion), p = w.clone().multiplyScalar(RAY * 1.16).add(cible.g.position), f = w.dot(cam.position.clone().sub(p).normalize()), q = projette(p); return { x: q.x, y: q.y, f }; }), station);
  }
  // ---------- doigt et souris
  let doigt = null;
  function gestes(el) {
    el.addEventListener('pointerdown', e => { doigt = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }; vit.x = vit.y = 0; rot = station >= 0 ? rot : null; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!doigt) return; const dx = e.clientX - doigt.x, dy = e.clientY - doigt.y; doigt.x = e.clientX; doigt.y = e.clientY; const k = .0052; if (cible && station < 0) { cible.spin.rotateOnWorldAxis(HAUT, dx * k); cible.spin.rotateOnWorldAxis(V(1, 0, 0), dy * k); vit.x = dx * k * 45; vit.y = dy * k * 45; } else if (!cible) { tourne = Math.max(-.7, Math.min(.7, tourne - dx * .0022)); vit.x = dx * .3; } });
    const fin = e => { if (!doigt) return; const tap = Math.hypot(e.clientX - doigt.x0, e.clientY - doigt.y0) < 8 && performance.now() - doigt.t < 500; doigt = null; if (!tap || e.type !== 'pointerup') return; const r = new T.Raycaster(); r.setFromCamera({ x: e.clientX / W * 2 - 1, y: 1 - e.clientY / H * 2 }, cam); if (robot.visible && r.intersectObject(robot, true).length) return cb.robot(); if (mode !== 'galaxie') return; let best = null, bd = 1e9; planetes.forEach(P => { const d = r.ray.distanceToPoint(P.g.position), z = P.g.position.distanceTo(cam.position); if (d < RAY * 1.35 && z < bd) { bd = z; best = P; } }); if (best) cb.planete(best.id); else if (r.ray.distanceToPoint(soleil.position) < 3.4) cb.soleil(); };
    el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
  }

  return {
    async init(canvas, rappels, avance) {
      cb = rappels; ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); ren.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
      scene = new T.Scene(); cam = new T.PerspectiveCamera(40, 1, .1, 900); scene.add(cam); police = new T.Font(POLICE3D);
      mats.mat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .72, metalness: .04 }); mats.lum = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); mats.socle = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .4, flatShading: true });
      scene.add(new T.HemisphereLight('#dfe6ff', '#3a2560', .72)); lumiere = new T.DirectionalLight('#fff2dc', 1.75); lumiere.castShadow = true; lumiere.shadow.mapSize.set(2048, 2048); Object.assign(lumiere.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 45 }); lumiere.shadow.bias = -.0012; lumiere.shadow.normalBias = .03; scene.add(lumiere, lumiere.target);
      const contre = new T.DirectionalLight('#7fa8ff', .5); contre.position.set(10, -4, -12); scene.add(contre);
      ciel(); faireSoleil(); faireRobot(); etoileFilante = new T.Mesh(new T.CylinderGeometry(0, .12, 9, 5), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, blending: T.AdditiveBlending })); etoileFilante.rotation.z = -1.28 + Math.PI / 1; etoileFilante.t = 3; etoileFilante.a = V(); scene.add(etoileFilante);
      W = innerWidth; H = innerHeight; const det = Math.min(W, H) < 600 ? 20 : 30;
      for (let i = 0; i < MATIERES.length; i++) { planetes.push(planete(MATIERES[i], i, det)); avance((i + 1) / MATIERES.length); await new Promise(r => setTimeout(r)); }
      taille(); addEventListener('resize', taille); const o = camGal(); camPos.copy(o[0]).multiplyScalar(calme ? 1 : 2.1); camVise.copy(o[1]); gestes(canvas); voler(); requestAnimationFrame(image);
    },
    galaxie() { if (mode === 'galaxie') return; cible && cible.sts.forEach(s => s.g.visible = false); mode = 'galaxie'; station = -1; cible = null; rot = null; voler(); },
    planete(id) { const P = planetes.find(x => x.id === id); if (cible === P && station < 0) return; const loin = cible !== P; if (cible && loin) cible.sts.forEach(s => s.g.visible = false); cible = P; mode = 'planete'; station = -1; if (loin) versStation(0); voler(); },
    station(id, k) { const P = planetes.find(x => x.id === id); if (cible && cible !== P) cible.sts.forEach(s => s.g.visible = false); cible = P; mode = 'planete'; station = k; versStation(k); voler(); },
    decale(x, y) { vue.x = x; vue.y = y; },
    actif(v) { actif = v; },
    etats(f) { planetes.forEach(P => P.sts.forEach(s => { const e = f(P.id, s.ch), c = e === 2 ? '#ffc72e' : e === 1 ? '#ffffff' : '#8a90ad'; s.lampe.material.color.set(c); s.rai.material.color.set(c); s.o = e === 2 ? .75 : e === 1 ? .42 : .1; })); },
    feter() { if (calme || !cible || station < 0) return; const n = 260, v = [], p = new Float32Array(n * 3), c = new Float32Array(n * 3), w = cible.sts[station].dir.clone().applyQuaternion(cible.spin.quaternion).multiplyScalar(RAY * 1.25).add(cible.g.position), pal = ['#ffd23f', '#ff6a8a', '#6ff6ff', '#ffffff'].map(C); for (let i = 0; i < n; i++) { v.push(V(Math.random() - .5, Math.random() - .2, Math.random() - .3).normalize().multiplyScalar(1 + Math.random() * 4)); p.set([w.x, w.y, w.z], i * 3); const q = pal[i % 4]; c.set([q.r, q.g, q.b], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); if (fete) scene.remove(fete); fete = new T.Points(g, new T.PointsMaterial({ size: .16, map: lueur('#fff', .3), vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); fete.v = v; fete.t = 0; scene.add(fete); }
  };
})();
