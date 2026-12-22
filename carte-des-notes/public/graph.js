// Le cerveau : des milliers de particules en 3D (WebGL2), et les noms par-dessus (canvas 2D).
// Repère : x = avant du cerveau, y = haut, z = vers la personne qui regarde.
const Graph = (() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const cv = document.getElementById('map'), cx = cv.getContext('2d'), sky = document.getElementById('sky');
  const COUNT = Math.min(screen.width, innerWidth) < 700 ? 20000 : 45000;
  let W = 1, H = 1, dpr = 1;
  let nodes = [], links = [], byId = new Map(), adj = new Map(), sig = '';
  let hover = null, sel = null, focus = null, linking = false, rubber = null, dropOn = null, drag = null, on = {}, mouse = [-999, -999];
  const inset = {r: 0, b: 0, cr: 0, cb: 0};
  const HOME = {yaw: -.32, pitch: .16, z: 1, x: 0, y: -.06, w: 0};
  const cam = {...HOME}, to = {...HOME};           // z : zoom ; x, y, w : point regardé
  let swayT = 0, sway = 0, last = 0, start = performance.now(), waves = [];

  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3;
  const spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(9 * t);
  const rng = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = s => { let h = 9; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 387420489); return h ^ h >>> 9; };
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);

  /* ---------- Forme du cerveau ---------- */
  // home : x y z + éclat ; seed : hasard
  const home = new Float32Array(COUNT * 4), seed = new Float32Array(COUNT), own = new Float32Array(COUNT * 2);
  {
    const R = rng(7), dir = () => { const z = R() * 2 - 1, a = R() * 6.2832, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z]; };
    const fold = (x, y, z) => { const g = Math.sin(7.5 * x + 2.3 * Math.sin(4.2 * y + 1.3) + 1.7 * Math.sin(5.1 * z)) + Math.sin(8.2 * y + 2.4 * Math.sin(4.7 * x + .7) + 1.6 * Math.sin(4 * z + 2)) + .6 * Math.sin(9 * z + 2 * Math.sin(5 * x)); return Math.exp(-((g / .55) ** 2)); };
    for (let i = 0; i < COUNT; i++) {
      let p, b = 1;
      for (;;) {
        const k = R(), u = dir();
        if (k < .05) { const t = R(), r = .115 - .035 * t, a = R() * 6.28; p = [-.2 - .16 * t + r * Math.cos(a), -.42 - .5 * t, r * Math.sin(a)]; b = .55; break; }
        if (k < .17) { p = [-.6 + .33 * u[0], -.5 + .2 * u[1], .4 * u[2]]; const s = Math.abs(Math.sin(p[1] * 46 + p[0] * 9)); if (R() > s * s + .08) continue; b = .75; break; }
        const inner = k > .9, temporal = k < .3;
        if (temporal) { const s = R() < .5 ? -1 : 1; p = [.12 + .52 * u[0], -.36 + .2 * u[1] + .05 * u[0], s * .4 + .2 * u[2]]; }
        else { p = [u[0], u[1] * (u[1] > 0 ? .72 : .36), u[2] * .62]; p[1] -= .1 * Math.max(0, -u[0]) ** 2; p[2] *= 1 - .22 * Math.max(0, u[0]) ** 2;
          const gap = Math.exp(-((p[2] / .055) ** 2)); if (gap > .35 && R() < gap) continue; p[1] -= u[1] > 0 ? gap * .16 : 0; }
        if (inner) { const r = Math.cbrt(R()) * .92; p = p.map(v => v * r); b = .3; break; }
        const s = fold(...p); if (R() < s * .97) continue;
        const f = 1 - .07 * s + (R() - .5) * .018; p = p.map(v => v * f); b = (1.2 - 1.05 * s) * (!temporal && u[1] < -.25 ? .4 : 1); break;
      }
      home.set([...p, b], i * 4); seed[i] = R();
    }
  }
  // Garde un point à l'intérieur du cerveau.
  function hold(n) {
    const sy = n.ty > 0 ? .72 : .4, q = Math.hypot(n.tx, n.ty / sy, n.tz / .6), max = n.box ? .7 : .86;
    if (q > max) { const f = max / q; n.tx *= f; n.ty *= f; n.tz *= f; }
  }

  /* ---------- Place de chaque note ---------- */
  function layout(fresh) {
    const l = nodes.filter(n => !n.dying), N = l.length; if (!N) return;
    const s = Math.min(.46, 1.9 / Math.sqrt(N)), it = Math.max(24, Math.min(260, 5e6 / (N * N) | 0));
    for (let i = 0; i < it; i++) {
      const temp = (fresh ? .09 : .045) * (1 - i / it) + .001;
      for (const n of l) n.ax = n.ay = n.az = 0;
      for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
        const p = l[a], q = l[b]; let x = p.tx - q.tx, y = p.ty - q.ty, z = (p.tz - q.tz) * .3; const d2 = x * x + y * y + z * z + 1e-5;
        if (d2 > s * s * 4.5) continue; const f = s * s / d2 * .16; x *= f; y *= f * 1.15; z *= f;
        p.ax += x; p.ay += y; p.az += z; q.ax -= x; q.ay -= y; q.az -= z;
      }
      for (const {source: p, target: q, box} of links) {
        const x = q.tx - p.tx, y = q.ty - p.ty, z = q.tz - p.tz, d = Math.hypot(x, y, z) || .01, f = (box ? .16 : .035) * Math.max(0, d - s * .55) / d;
        p.ax += x * f; p.ay += y * f; p.az += z * f; q.ax -= x * f; q.ay -= y * f; q.az -= z * f;
      }
      for (const n of l) { const d = Math.hypot(n.ax, n.ay, n.az) || 1, m = Math.min(d, temp) / d; n.tx += n.ax * m; n.ty += n.ay * m; n.tz += n.az * m; hold(n); }
    }
    // Chaque particule prend la couleur de la note la plus proche.
    const reach = s * .85, r2 = reach * reach;
    for (let i = 0; i < COUNT; i++) {
      let best = 0, bd = 9; const x = home[i * 4], y = home[i * 4 + 1], z = home[i * 4 + 2];
      for (const n of l) { const a = x - n.tx, b = y - n.ty, c = (z - n.tz) * .62, d = a * a + b * b + c * c; if (d < bd) { bd = d; best = n.i; } }
      own[i * 2] = best; own[i * 2 + 1] = Math.exp(-bd / r2 * 1.3);
    }
  }

  function wrap(s) {
    const out = [''];
    for (const w of s.split(/\s+/)) { const cur = out[out.length - 1]; if (cur && (cur + ' ' + w).length > 19) out.push(w); else out[out.length - 1] = cur ? cur + ' ' + w : w; }
    return out.length > 3 ? [out[0], out[1], out[2].slice(0, 16) + '…'] : out.map(l => l.length > 24 ? l.slice(0, 23) + '…' : l);
  }

  // items: {id,title,color,box,parent}  edges: {a,b,box}
  function sync(items, edges) {
    const now = performance.now(), seen = new Set(), first = !nodes.length, sg = items.map(i => i.id + i.parent).join() + '|' + edges.map(e => e.a + e.b).join();
    let k = 0;
    for (const it of items) {
      seen.add(it.id); let n = byId.get(it.id);
      if (!n || n.dying) {
        if (n) nodes.splice(nodes.indexOf(n), 1);
        const R = rng(hash(it.id)), near = byId.get(it.parent), a = R() * 6.28, d = near ? .22 : .5;
        n = {id: it.id, tx: (near?.tx || 0) + Math.cos(a) * d, ty: (near?.ty || 0) + Math.sin(a) * d * .7, tz: (near?.tz || 0) + (R() - .5) * .7, glow: 1, ph: R() * 6.3, lab: 0, born: first ? Math.max(now, start + 1100) + Math.min(k * 70, 1800) : now + 100};
        k++; nodes.push(n); byId.set(it.id, n); if (!first) wave(n, 250);
      }
      if (n.title !== it.title) { n.title = it.title; n.lines = wrap(it.title); }
      n.color = it.color; n.rgb = rgb(it.color); n.box = it.box; n.main = it.main; n.deg = n.kids = 0;
    }
    for (const n of nodes) if (!seen.has(n.id) && !n.dying) n.dying = now;
    const old = new Map(links.map(l => [l.key, l])); links = []; adj = new Map(items.map(i => [i.id, new Set()]));
    for (const e of edges) {
      const s = byId.get(e.a), t = byId.get(e.b); if (!s || !t) continue;
      const key = (e.box ? 'b' : 'l') + [e.a, e.b].sort().join('~'), l = old.get(key) || {key, box: e.box, born: now + 200};
      l.source = s; l.target = t; links.push(l); if (e.box) s.kids++; else { s.deg++; t.deg++; }
      adj.get(e.a).add(e.b); adj.get(e.b).add(e.a);
    }
    for (const n of nodes) n.r = n.box ? Math.min(.062 + .006 * Math.sqrt(n.kids), .09) : Math.min(.026 + .011 * Math.sqrt(n.deg), .08);
    if (sg !== sig) {
      sig = sg; index(); layout(first);
      if (first) for (const n of nodes) { n.x = n.tx; n.y = n.ty; n.z = n.tz; }
      else for (const n of nodes) if (n.x === undefined) { const p = nodes.find(m => adj.get(n.id)?.has(m.id) && m.x !== undefined) || n; n.x = p.x ?? n.tx; n.y = p.y ?? n.ty; n.z = p.z ?? n.tz; }
      GPU?.build();
    }
  }
  const index = () => nodes.forEach((n, i) => n.i = i);
  function wave(n, wait = 0) { waves.push({n, t: performance.now() + wait}); if (waves.length > 4) waves.shift(); }

  /* ---------- Caméra ---------- */
  let cy = 1, sy = 0, cp = 1, sp = 0, F = 1, ox = 0, oy = 0; const D = 3.4;
  function aimCam() {
    const y = cam.yaw + sway, p = cam.pitch; cy = Math.cos(y); sy = Math.sin(y); cp = Math.cos(p); sp = Math.sin(p);
    const w = Math.max(W - inset.cr, 120), h = Math.max(H - inset.cb, 120), pad = inset.cb > 10 ? 0 : 60;
    F = Math.min(w / 2.12, (h - pad) / 1.72) * D * cam.z * .93; ox = w / 2; oy = (h - pad) / 2 + 4;
  }
  function proj(x, y, z) {
    x -= cam.x; y -= cam.y; z -= cam.w;
    const a = cy * x + sy * z, c = -sy * x + cy * z, b = cp * y - sp * c, d = sp * y + cp * c, q = F / Math.max(.25, D - d);
    return [ox + a * q, oy - b * q, d, q];
  }
  function unproj(sx, sY, d) {
    const q = F / Math.max(.25, D - d), a = (sx - ox) / q, b = (oy - sY) / q, y = cp * b + sp * d, c = -sp * b + cp * d;
    return [cy * a - sy * c + cam.x, y + cam.y, sy * a + cy * c + cam.w];
  }
  const fit = () => { Object.assign(to, HOME); to.yaw += Math.round((cam.yaw - HOME.yaw) / 6.2832) * 6.2832; };
  function zoom(f) { to.z = Math.max(.45, Math.min(6, to.z * f)); if (hover && f > 1) { to.x += (hover.x - to.x) * .25; to.y += (hover.y - to.y) * .25; to.w += (hover.z - to.w) * .25; } }
  function reveal(id) {
    const n = byId.get(id); if (!n) return;
    let y = Math.atan2(-n.tx * .45, n.tz || .001); y += Math.round((cam.yaw - y) / 6.2832) * 6.2832;
    Object.assign(to, {yaw: y, pitch: Math.max(-.35, Math.min(.5, n.ty * .5)), z: Math.max(to.z, 1.75), x: n.tx * .85, y: n.ty * .9, w: n.tz * .5}); wave(n);
  }

  function lit() {
    const h = rubber?.a || hover;
    if (h) return new Set([h.id, ...(adj.get(h.id) || [])]);
    if (focus) return focus;
    return sel ? new Set([sel, ...(adj.get(sel) || [])]) : null;
  }

  /* ---------- Particules sur la carte graphique ---------- */
  const GPU = (() => {
    const gl = sky.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'}); if (!gl) return null;
    const HEAD = `#version 300 es
precision highp float;
uniform sampler2D T; uniform vec4 V,R,C; uniform vec3 M; uniform float t,dpr,form,still; uniform vec4 Wv[4]; uniform float hot,dim;
out vec4 col;
vec4 nd(float i,int r){return texelFetch(T,ivec2(int(i+.5),r),0);}
vec3 view(vec3 p){p-=C.xyz;float a=R.x*p.x+R.y*p.z,c=-R.y*p.x+R.x*p.z;return vec3(a,R.z*p.y-R.w*c,R.w*p.y+R.z*c);}
void put(vec3 v,float size){float q=V.z/max(.25,${D}-v.z);vec2 s=vec2(V.w+v.x*q,C.w-v.y*q);gl_Position=vec4(s.x/V.x*2.-1.,1.-s.y/V.y*2.,0,1);gl_PointSize=clamp(size*q,.9,90.)*dpr;}
vec2 scr(vec3 v){float q=V.z/max(.25,${D}-v.z);return vec2(V.w+v.x*q,C.w-v.y*q);}
float wave(vec3 p){float s=0.;for(int i=0;i<4;i++){float a=Wv[i].w;if(a<0.||a>1.)continue;float d=distance(p,Wv[i].xyz)-a*1.7;s+=exp(-d*d*90.)*(1.-a);}return s;}
`;
    const FRAG = `#version 300 es
precision mediump float; in vec4 col; out vec4 o;
void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=1.-d;o=vec4(col.rgb*col.a*mix(a*a,smoothstep(0.,.5,a),step(0.,col.a)*.6),1.);}`;
    const SRC = {
      brain: HEAD + `layout(location=0) in vec4 h;layout(location=1) in float s;layout(location=2) in vec2 w;
void main(){vec3 p=h.xyz;
 float k=clamp((form*1.6-s*.6),0.,1.);k=1.-pow(1.-k,3.);float an=(1.-k)*(2.+3.*s);
 vec3 far=normalize(p+vec3(sin(s*91.),cos(s*57.),sin(s*133.)))*(2.2+2.*fract(s*17.));far.xz=mat2(cos(an),sin(an),-sin(an),cos(an))*far.xz;p=mix(far,p,k);
 p+=still*.007*vec3(sin(t*.9+s*80.),cos(t*.8+s*120.),sin(t*.7+s*200.));
 float wv=wave(p);p*=1.+wv*.07;
 vec3 v=view(p);vec2 q=scr(v);vec2 dm=q-M.xy;float md=length(dm);float push=exp(-md*md/2600.)*M.z*smoothstep(-.3,.4,v.z);v.xy+=vec2(dm.x,-dm.y)/max(md,1.)*push*.05;
 vec4 c=nd(w.x,1),z=nd(w.x,0);float on=w.y*clamp(z.w,0.,1.);
 float dp=smoothstep(-.75,.6,v.z);float tw=.82+.18*sin(t*1.7+s*300.)*still;
 vec3 base=mix(vec3(.50,.47,.62),vec3(.78,.76,.86),s);vec3 cc=mix(base*.62,c.rgb*1.15,smoothstep(.08,.62,on));
 float g=mix(dim,c.a,smoothstep(.08,.5,on));
 col=vec4(cc+wv*.8,(h.w*(.07+1.15*dp*dp)*(.62+.6*on)*tw*g+wv*.5+push*.25)*mix(.35,1.,k));
 put(v,(.0052+.0046*s)*(1.+wv*.9));}`,
      core: HEAD + `layout(location=0) in vec4 o;layout(location=1) in float i;
void main(){vec4 a=nd(i,0),c=nd(i,1),b=nd(i,2);float s=o.w;vec3 d=o.xyz;float w=t*(.25+.5*fract(s*7.))*still;
 vec3 p;float sz;float al;
 if(s<0.){p=a.xyz;sz=b.x*(b.y>.5?2.1:3.4);al=b.y>.5?.20:.5;}
 else if(b.y>.5){float r=b.x*(.93+.14*fract(s*31.));float an=s*6.2832+t*.35*still;vec3 e=vec3(cos(an),sin(an),0.);float ti=b.z+floor(fract(s*13.)*2.)*1.3;e=vec3(e.x,e.y*cos(ti*.4),e.y*sin(ti*.4));p=a.xyz+e*r*a.w;sz=.0125;al=.8;}
 else{float cw=cos(w),sw=sin(w);d.xz=mat2(cw,sw,-sw,cw)*d.xz;p=a.xyz+d*b.x*1.15*a.w;sz=.008+.006*fract(s*11.);al=.6;}
 vec3 v=view(p);float dp=.35+.65*smoothstep(-.6,.35,v.z);
 col=vec4(mix(c.rgb,vec3(1),s<0.?.0:.22*fract(s*5.)),al*c.a*dp*clamp(a.w,0.,1.)*(1.+b.w*.5));put(v,sz*max(a.w,0.));}`,
      flow: HEAD + `layout(location=0) in vec4 l;layout(location=1) in vec2 e;
void main(){vec4 a=nd(l.x,0),b=nd(l.y,0),ca=nd(l.x,1),cb=nd(l.y,1);bool box=e.y>.5;
 bool h=abs(l.x-hot)<.5||abs(l.y-hot)<.5;float dir=h&&abs(l.y-hot)<.5?-1.:1.;
 float u=fract(l.z+t*(box?.012:.03)*still*dir);float grow=clamp((t-e.x)/.9,0.,1.);
 vec3 m=(a.xyz+b.xyz)*.5;m*=1.+.16/max(.35,length(m));vec3 p=mix(mix(a.xyz,m,u),mix(m,b.xyz,u),u);
 float r1=fract(l.w*17.),r2=fract(l.w*91.);p+=sin(u*3.1416)*.011*vec3(sin(l.w*90.+t*.6*still),cos(l.w*70.+t*.5*still),sin(l.w*50.));
 float beat=pow(.5+.5*cos(6.2832*(u-t*(h?.35:.16)*still*dir+fract((l.x*3.+l.y*7.)*.137))),14.);
 vec3 v=view(p);float g=min(ca.a,cb.a)*(.3+.7*smoothstep(-.6,.4,v.z));
 col=vec4(mix(ca.rgb,cb.rgb,u)*.85+.15+beat*.25,step(u,grow)*min(clamp(a.w,0.,1.),clamp(b.w,0.,1.))*g*(box?.55:1.)*((h?1.1:.9)*(.55+.45*r1)+beat*.9));
 put(v,(box?.0046:.0058)+.0025*r2+beat*.0035+(h?.0012:0.));}`
    };
    let P = {}, B = {}, tex, nCore = 0, nFlow = 0, data = new Float32Array(12);
    const UN = ['T', 'V', 'R', 'C', 'M', 't', 'dpr', 'form', 'still', 'Wv', 'hot', 'dim'];
    function init() {
      P = {}; for (const k in SRC) {
        const p = gl.createProgram(); for (const [ty, s] of [[gl.VERTEX_SHADER, SRC[k]], [gl.FRAGMENT_SHADER, FRAG]]) { const h = gl.createShader(ty); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(k + ' ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
        gl.linkProgram(p); P[k] = {p, u: Object.fromEntries(UN.map(n => [n, gl.getUniformLocation(p, n)]))};
      }
      const vao = list => { const v = gl.createVertexArray(), bs = []; gl.bindVertexArray(v); list.forEach((n, i) => { const b = gl.createBuffer(); bs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); }); return {v, b: bs}; };
      B = {brain: vao([4, 1, 2]), core: vao([4, 1]), flow: vao([4, 2])};
      fill(B.brain.b[0], home); fill(B.brain.b[1], seed);
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); build();
    }
    const fill = (b, d) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); };
    function build() {
      fill(B.brain.b[2], own); const R = rng(3), per = Math.max(8, Math.min(150, 16000 / (nodes.length || 1) | 0)), o = [], ix = [];
      for (const n of nodes) { o.push(0, 0, 0, -1); ix.push(n.i); for (let j = 0; j < per; j++) { const z = R() * 2 - 1, a = R() * 6.28, q = Math.sqrt(1 - z * z), r = Math.pow(R(), .55); o.push(q * Math.cos(a) * r, q * Math.sin(a) * r, z * r, R()); ix.push(n.i); } }
      nCore = ix.length; fill(B.core.b[0], new Float32Array(o)); fill(B.core.b[1], new Float32Array(ix));
      const l = [], e = [], pl = Math.max(10, Math.min(130, 45000 / (links.length || 1) | 0));
      for (const k of links) { const c = k.box ? pl >> 1 : pl; for (let j = 0; j < c; j++) { l.push(k.source.i, k.target.i, (j + R()) / c, R()); e.push((k.born - start) / 1000, k.box ? 1 : 0); } }
      nFlow = l.length / 4; fill(B.flow.b[0], new Float32Array(l)); fill(B.flow.b[1], new Float32Array(e));
    }
    function draw(now, L) {
      const N = Math.max(nodes.length, 1), hotN = byId.get(rubber?.a?.id || hover?.id || sel); if (data.length !== N * 12) data = new Float32Array(N * 12);
      for (const n of nodes) { data.set([n.dx, n.dy, n.dz, n.s], n.i * 4); data.set([...n.rgb, n.glow], (N + n.i) * 4); data.set([n.r * n.big, n.box ? 1 : 0, n.ph, n === hotN ? 1 : 0], (2 * N + n.i) * 4); }
      gl.viewport(0, 0, sky.width, sky.height); gl.clearColor(.067, .063, .078, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 3, 0, gl.RGBA, gl.FLOAT, data);
      const wv = new Float32Array(16).fill(-1); waves.forEach((w, i) => wv.set([w.n.dx || 0, w.n.dy || 0, w.n.dz || 0, calm.matches ? -1 : (now - w.t) / 1500], i * 4));
      const T = (now - start) / 1000, form = calm.matches ? 1 : Math.min(1, T0(now) / 2.4);
      for (const [k, c] of [['brain', COUNT * power | 0], ['flow', nFlow], ['core', nCore]]) {
        const {p, u} = P[k]; gl.useProgram(p); gl.uniform1i(u.T, 0); gl.uniform4f(u.V, W, H, F, ox); gl.uniform4f(u.R, cy, sy, cp, sp); gl.uniform4f(u.C, cam.x, cam.y, cam.w, oy);
        gl.uniform3f(u.M, mouse[0], mouse[1], drag ? 0 : 1); gl.uniform1f(u.t, T); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.form, form); gl.uniform1f(u.still, calm.matches ? 0 : 1); gl.uniform4fv(u.Wv, wv); gl.uniform1f(u.hot, hotN ? hotN.i : -9); gl.uniform1f(u.dim, dimmed);
        gl.bindVertexArray(B[k].v); if (c) gl.drawArrays(gl.POINTS, 0, c);
      }
    }
    try { init(); } catch (e) { console.warn(e); return null; }
    let dead = false; sky.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; }); sky.addEventListener('webglcontextrestored', () => { init(); dead = false; });
    return {build: () => dead || build(), draw: (a, b) => dead || draw(a, b)};
  })();
  // Appareil lent : on dessine moins de particules (leur ordre est aléatoire, la forme reste entière).
  let power = 1, slow = 0;
  let formAt = start, dimmed = 1; const T0 = now => (now - formAt) / 1000;

  /* ---------- Chaque image ---------- */
  function frame(now) {
    const still = calm.matches, dt = Math.min(50, now - last || 16); last = now; const f = still ? 1 : 1 - Math.exp(-dt / 170);
    if (!hover && !drag && !linking && !still) swayT += dt; const amp = sel ? .07 : .3; sway += ((still ? 0 : Math.sin(swayT / 5200) * amp) - sway) * f;
    for (const k in cam) cam[k] += (to[k] - cam[k]) * f; inset.cr += (inset.r - inset.cr) * f; inset.cb += (inset.b - inset.cb) * f; aimCam();
    slow = document.hidden ? 0 : slow * .97 + dt * .03; if (slow > 38 && power > .3 && now - start > 4000) { power *= .7; slow = 16; }
    const L = lit(); dimmed += ((L ? .3 : 1) - dimmed) * f; waves = waves.filter(w => now - w.t < 1500);

    let gone = false;
    for (const n of nodes) {
      n.s = n.dying ? 1 - ease((now - n.dying) / (still ? 1 : 350)) : still ? 1 : spring((now - n.born) / 900); if (n.dying && n.s <= 0) gone = true;
      const h = n === drag?.n && n.held, g = h ? .6 : f * .6; const [a, b, c] = h || [n.tx, n.ty, n.tz]; n.x += (a - n.x) * g; n.y += (b - n.y) * g; n.z += (c - n.z) * g;
      const w = still ? 0 : .006; n.dx = n.x + Math.sin(now / 1900 + n.ph) * w; n.dy = n.y + Math.cos(now / 2300 + n.ph * 1.7) * w; n.dz = n.z;
      n.big = (n.big ?? 1) + ((n === dropOn ? 1.6 : n === hover || n.id === sel || n === rubber?.b ? 1.3 : 1) - (n.big ?? 1)) * f * 1.3;
      n.glow += ((!L || L.has(n.id) ? 1 : .2) - n.glow) * f;
      const p = proj(n.dx, n.dy, n.dz); n.sx = p[0]; n.sy = p[1]; n.d = p[2]; n.pr = n.r * n.big * p[3];
    }
    if (gone) { nodes = nodes.filter(n => { if (n.dying && n.s <= 0) { if (byId.get(n.id) === n) byId.delete(n.id); return false; } return true; }); index(); layout(false); GPU?.build(); }
    GPU?.draw(now, L);

    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    if (!GPU) plain();
    if (rubber) { cx.strokeStyle = '#d6caff'; cx.lineWidth = 2.5; cx.setLineDash([2, 7]); cx.lineCap = 'round'; cx.lineDashOffset = -now / 40; cx.beginPath(); cx.moveTo(rubber.a.sx, rubber.a.sy); cx.lineTo(rubber.b ? rubber.b.sx : rubber.x, rubber.b ? rubber.b.sy : rubber.y); cx.stroke(); cx.setLineDash([]); }
    names(L, f); requestAnimationFrame(frame);
  }
  // Une étiquette qui en recouvrirait une plus importante passe au-dessus, sinon s'efface ; elle revient en tournant ou en zoomant.
  function names(L, f) {
    const small = W < 620, fs = small ? 12 : Math.min(17, 13.5 * Math.sqrt(cam.z)), put = [];
    const rank = n => (n === hover || n === rubber?.b ? 1e4 : 0) + (n.id === sel ? 5e3 : 0) + (L?.has(n.id) ? 1e3 : 0) + (n.shown ? 3 : 0) + (n.main ? 40 : n.box ? 5 : Math.min(n.deg, 9)) + n.d * 14;
    // Vue d'ensemble d'un cerveau bien rempli : seulement les matières et les projets. Les autres noms viennent en zoomant.
    const wide = nodes.length > 120 && cam.z < 1.6;
    cx.textAlign = 'center'; cx.textBaseline = 'top'; cx.lineJoin = 'round';
    const lh = fs * 1.22;
    for (const n of [...nodes].sort((a, b) => rank(b) - rank(a))) {
      const w = Math.max(...n.lines.map(s => s.length)) * fs * .26, r = n.pr + 6, h = n.lines.length * lh;
      const spot = up => { const y = up ? n.sy - r - h : n.sy + r, b = [n.sx - w, y + 1, n.sx + w, y + h - 2]; return put.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) ? null : b; };
      const quiet = wide && !n.main && n !== hover && n.id !== sel && n !== rubber?.b && !L?.has(n.id);
      let b = quiet ? null : spot(n.up); if (!quiet && !b && (b = spot(!n.up))) { n.up = !n.up; n.lab = 0; }
      n.shown = !!b; if (b) put.push(b); n.lab += ((n.shown ? 1 : 0) - n.lab) * f;
      const top = n === hover || n.id === sel, a = n.lab * Math.max(0, Math.min(1, n.s)) * (top ? 1 : (L && !L.has(n.id) ? .12 : Math.max(.45, Math.min(1, .75 + n.d))));
      if (a < .03) continue;
      cx.globalAlpha = a; cx.font = `${n.box ? 700 : 500} ${fs}px Inter,system-ui,sans-serif`; cx.strokeStyle = '#111014'; cx.lineWidth = 4.5; cx.fillStyle = '#fff';
      const y = n.up ? n.sy - r - h : n.sy + r; n.lines.forEach((s, i) => { cx.strokeText(s, n.sx, y + i * lh); cx.fillText(s, n.sx, y + i * lh); });
    }
    cx.globalAlpha = 1;
  }
  // Sans WebGL2 : version simple, avec moins de particules.
  const dust = Array.from({length: 130}, (_, i) => { const R = rng(i + 50), z = R() * 2 - 1, a = R() * 6.28, q = Math.sqrt(1 - z * z), k = Math.pow(R(), .6); return [q * Math.cos(a) * k, q * Math.sin(a) * k, z * k, R()]; });
  function plain() {
    const T = calm.matches ? 0 : performance.now() / 1000, dot = (p, size, al) => { const w = Math.max(1, size * p[3]); cx.globalAlpha = Math.max(0, Math.min(1, al)); cx.fillRect(p[0] - w / 2, p[1] - w / 2, w, w); };
    cx.fillStyle = '#111014'; cx.fillRect(0, 0, W, H); let ink = '';
    for (let i = 0; i < COUNT; i += 6) { const p = proj(home[i * 4], home[i * 4 + 1], home[i * 4 + 2]), n = nodes[own[i * 2]], c = n && own[i * 2 + 1] > .25 ? n.color : '#77728a'; if (c !== ink) cx.fillStyle = ink = c; dot(p, .0055, (.2 + .6 * Math.max(0, p[2])) * home[i * 4 + 3] * (n?.glow ?? 1)); }
    const hot = rubber?.a?.id || hover?.id || sel, per = Math.max(6, Math.min(56, 5000 / (links.length || 1) | 0));
    for (const l of links) {
      const {source: a, target: b} = l, h = a.id === hot || b.id === hot, g = Math.min(a.glow, b.glow) * Math.min(1, Math.max(0, a.s)) * Math.min(1, Math.max(0, b.s)), c = l.box ? per >> 1 : per;
      const m = [(a.dx + b.dx) / 2, (a.dy + b.dy) / 2, (a.dz + b.dz) / 2], k = 1 + .16 / Math.max(.35, Math.hypot(...m));
      for (let j = 0; j < c; j++) {
        const s = dust[j][3], u = ((j + s) / c + T * (l.box ? .012 : .03)) % 1, v = 1 - u, w = Math.sin(u * 3.14) * .011, beat = (.5 + .5 * Math.cos(6.2832 * (u - T * (h ? .35 : .16) + a.ph))) ** 14, q = (x, y, z) => v * v * x + 2 * u * v * z * k + u * u * y;
        const col = u < .5 ? a.color : b.color; if (col !== ink) cx.fillStyle = ink = col;
        dot(proj(q(a.dx, b.dx, m[0]) + Math.sin(s * 90) * w, q(a.dy, b.dy, m[1]) + Math.cos(s * 70) * w, q(a.dz, b.dz, m[2])), .0035 + beat * .004, g * ((h ? .9 : l.box ? .4 : .6) + beat * .5));
      }
    }
    const grains = Math.max(14, Math.min(120, 6000 / (nodes.length || 1) | 0));
    for (const n of nodes) {
      cx.fillStyle = ink = n.color; const R = n.r * n.big * n.s;
      for (let j = 0; j < grains; j++) { const [x, y, z, s] = dust[j], an = n.box ? s * 6.2832 + T * .35 : T * (.25 + s * .4), c = Math.cos(an), d = Math.sin(an);
        dot(n.box ? proj(n.dx + c * R, n.dy + d * R * Math.cos(n.ph * .4), n.dz + d * R * Math.sin(n.ph * .4)) : proj(n.dx + (c * x - d * z) * R, n.dy + y * R, n.dz + (d * x + c * z) * R), .006 + .004 * s, n.glow * .9); }
    }
    cx.globalAlpha = 1;
  }

  /* ---------- Souris et doigts ---------- */
  const fingers = new Map(); let pinch = 0, lastTap = 0;
  const pos = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  function at(x, y, pad = 7, skip) {
    let best = null, bs = 1e9;
    for (const n of nodes) { if (n.dying || n === skip) continue; const d = Math.hypot(n.sx - x, n.sy - y) - Math.max(n.pr, 5); if (d < pad) { const s = Math.max(d, -4) - n.d * 9; if (s < bs) { bs = s; best = n; } } }
    return best;
  }
  function release() { drag = null; rubber = null; dropOn = null; for (const n of nodes) n.held = null; }
  function turn(dx, dy) { to.yaw += dx * .0062; to.pitch = Math.max(-1.2, Math.min(1.2, to.pitch + dy * .005)); }
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    const [x, y] = pos(e); cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [x, y]);
    if (fingers.size === 2) { release(); const [p, q] = [...fingers.values()]; pinch = Math.hypot(p[0] - q[0], p[1] - q[1]); return; }
    if (e.button === 1) return; const n = e.button ? null : at(x, y, e.pointerType === 'touch' ? 16 : 7);
    drag = {n, x, y, lx: x, ly: y, moved: false, pan: e.button === 2};
    if (n && (linking || e.shiftKey)) { rubber = {a: n, x, y}; drag.link = true; }
  });
  cv.addEventListener('pointermove', e => {
    const [x, y] = pos(e); if (e.pointerType !== 'touch') mouse = [x, y];
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [x, y]);
    if (fingers.size === 2) { const [p, q] = [...fingers.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) zoom(d / pinch); pinch = d; return; }
    if (!drag) { hover = e.pointerType === 'touch' ? null : at(x, y); cv.style.cursor = hover ? (linking ? 'crosshair' : 'pointer') : 'grab'; return; }
    if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 5) return; drag.moved = true;
    if (drag.link) { rubber.x = x; rubber.y = y; const t = at(x, y, 14, drag.n); rubber.b = t; }
    else if (drag.pan) { const [a, b, c] = unproj(drag.lx, drag.ly, 0), [p, q, r] = unproj(x, y, 0); to.x += a - p; to.y += b - q; to.w += c - r; }
    else if (drag.n) { drag.n.held = unproj(x, y, Math.max(drag.n.d, .1)); const t = at(x, y, 12, drag.n); dropOn = t?.box ? t : null; }
    else turn(x - drag.lx, y - drag.ly);
    drag.lx = x; drag.ly = y;
  });
  function up(e) {
    fingers.delete(e.pointerId); if (fingers.size < 2) pinch = 0;
    const d = drag, r = rubber, t = dropOn; release(); if (!d || d.pan || e.type === 'pointercancel') return;
    if (d.link && d.moved) { if (r.b) on.link?.(d.n.id, r.b.id); return; }
    if (t) { wave(t); on.move?.(d.n.id, t.id); return; }
    if (d.moved) return; if (d.n) return on.open?.(d.n.id);
    const now = performance.now(); if (now - lastTap < 350) { lastTap = 0; on.create?.(); } else { lastTap = now; on.blank?.(); }
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => { mouse = [-999, -999]; if (!drag) hover = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0014) * (e.deltaMode ? 20 : 1))); }, {passive: false});
  function measure() { W = cv.clientWidth || 1; H = cv.clientHeight || 1; dpr = Math.min(devicePixelRatio || 1, 2); for (const c of [cv, sky]) { c.width = W * dpr; c.height = H * dpr; } }
  const size = new ResizeObserver(measure); size.observe(cv); measure(); requestAnimationFrame(frame);

  return {
    sync, fit, zoom, reveal, on: h => on = h, select: id => sel = id, focus: s => focus = s,
    link: v => { linking = v; cv.style.cursor = v ? 'crosshair' : 'grab'; },
    inset: (r, b) => { inset.r = r; inset.b = b; },
    replay(order) { const now = performance.now(), step = Math.min(220, 8000 / (order.length || 1)); formAt = now; order.forEach((id, i) => { const n = byId.get(id); if (n) n.born = now + 1500 + i * step; }); fit(); },
    at: id => { const n = byId.get(id); return n && [n.sx, n.sy]; }, count: COUNT, gpu: !!GPU
  };
})();
