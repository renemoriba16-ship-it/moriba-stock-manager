{
const UNIT = {}; for (const b of LESSONS.split("\n#").slice(1)) { const [id, ...ls] = b.trim().split("\n"), g = k => ls.filter(x => x.startsWith(k + " ")).map(x => x.slice(2));
  const nz = x => x === "(rien)" ? "Ø (rien)" : x;
  UNIT[id] = { rule:g("R"), words:g("W")[0].split(";").map(w => { const [en, fr] = w.split("="); return { en:en.trim(), fr:fr.trim() }; }),
    drills:[...g("C").map(x => { const [q, a, b, c, why] = x.split("|"); return { t:"choice", q, good:nz(a), options:[a, b, c].map(nz), why }; }), ...g("S").map(x => { const [fr, en, ...alts] = x.split("|"); return { t:"say", fr, en, alts, why:"" }; }), ...g("F").map(x => { const [bad, en, why] = x.split("|"); return { t:"fix", bad, en, alts:[], why }; })] }; }
const lines = t => t.split("\n").map(x => { const [say, fr, todo, model, keys] = x.split("|"); return { say, fr, todo, model, keys:keys ? keys.split(",").map(k => k.split("/")) : [] }; });
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const str = v => typeof v === "string" ? v.trim() : "";
const arr = v => Array.isArray(v) ? v : [];
const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-"); };
const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
const ls = { get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k,v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  stop: svg('<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>'),
  play: svg('<path d="M8 5l11 7-11 7z" fill="currentColor"/>'),
  wave: svg('<path d="M3 12h2M7 8v8M11 4v16M15 8v8M19 11v2"/>'),
  ear: svg('<path d="M7 9a5 5 0 0 1 10 0c0 4-4 4-4 8a3 3 0 0 1-5 2M10 9a2 2 0 0 1 4 0"/>'),
  pen: svg('<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>'),
  chart: svg('<path d="M5 20v-6M12 20V5M19 20v-9"/>'), dots: ""
};

/* ---------- Données : navigateur d'abord, puis base privée du compte ---------- */
const LS = "bille-v1";
const old = ls.get(LS) || {};
const S = { profile:{ main:{ level:"B1", goal:10, accent:"en-US", rate:1, voice:true, live:true, ...(old.profile?.main) } }, days:old.days||{}, cards:old.cards||{}, sessions:old.sessions||{}, skills:old.skills||{}, lessons:old.lessons||{} };
const dirty = new Set(old.dirty || []);
const DEV = old.dev || Math.random().toString(36).slice(2, 8);
const P = () => S.profile.main;
let U = { tab:"progres", view:"home", les:null, test:null, mono:null, conv:null, sound:"th", pi:0, extra:{}, lm:"dictee", di:0, topic:"", draft:"", wr:null, dlg:null, ...(old.ui) };
const keep = () => ls.set(LS, { ...S, dirty:[...dirty], dev:DEV, ui:U });
let db = null, uid = null; const chains = {}, synced = {};
const col = k => k === "profile" ? "data/users/" + uid : `data/users/${uid}/lists/${k}`;
function put(kind, id, val) {
  if (val) S[kind][id] = val; else delete S[kind][id];
  dirty.add(kind + "|" + id); keep(); push(kind + "|" + id);
}
function push(key) {
  const [kind, id] = key.split("|");
  if (!db || !synced[kind]) return;
  chains[key] = (chains[key] || Promise.resolve()).then(async () => {
    if (!dirty.has(key)) return;
    const v = S[kind][id], j = JSON.stringify(v), ref = db.doc(col(kind) + "/" + id);
    try { v ? await ref.set(JSON.parse(j)) : await ref.delete(); if (JSON.stringify(S[kind][id]) === j) { dirty.delete(key); keep(); } } catch {}
  });
}
async function cloud() {
  if (!window.claude?.use) return;
  const [d, user] = await Promise.all([claude.use("db"), claude.use("user")]);
  if (!d || !user) return;
  try { uid = await user.id(); } catch {}
  if (!uid) return;
  db = d;
  for (const kind of ["profile","days","cards","sessions","skills","lessons"]) try {
    db.collection(col(kind)).onSnapshot(q => {
      const live = !q.metadata?.fromCache, next = {};
      q.docs.forEach(x => { if (kind !== "profile" || x.id === "main") next[x.id] = JSON.parse(JSON.stringify(x.data())); });
      const base = live && kind !== "profile" ? {} : { ...S[kind] };
      const out = { ...base, ...next };
      for (const k of dirty) { const [a, id] = k.split("|"); if (a === kind) { if (S[kind][id]) out[id] = S[kind][id]; else delete out[id]; } }
      if (kind === "profile") out.main = { ...P(), ...out.main };
      S[kind] = out; keep();
      if (live) { synced[kind] = true; for (const k of [...dirty]) if (k.startsWith(kind + "|")) push(k); }
      head(); if (U.tab === "progres" && U.view === "home" && !rev) draw();
    }, () => {});
  } catch {}
}
const stat = (k, n = 1) => { const id = day() + "~" + DEV, d = { date:day(), ...(S.days[id]) }; d[k] = (d[k] || 0) + n; put("days", id, d); head(); };
const total = (date, k) => Object.values(S.days).reduce((a, d) => a + (d.date === date ? +d[k] || 0 : 0), 0);
const active = date => ["say","listen","write","cards"].some(k => total(date, k));
const streak = () => { let n = 0, i = active(day()) ? 0 : -1; while (active(day(i))) { n++; i--; } return n; };
const due = () => Object.entries(S.cards).filter(([, c]) => c.due <= day()).sort((a, b) => a[1].due < b[1].due ? -1 : 1);
const skill = (tag, d) => { if (!(TAGS[tag] || /^son_/.test(tag))) return; const k = S.skills[tag] || { m:50, n:0 }; put("skills", tag, { m:Math.max(0, Math.min(100, k.m + d)), n:k.n + 1, at:day() }); };
const ranked = () => Object.entries(S.skills).filter(([t]) => TAGS[t]).sort((a, b) => a[1].m - b[1].m);
const weak = () => ranked().filter(x => x[1].m < 50).slice(0, 4).map(x => x[0]);
function addCard(fr, en, why) {
  fr = str(fr); en = str(en); if (!fr || !en || en.length > 220) return;
  const id = hash(en.toLowerCase());
  if (S.cards[id]) put("cards", id, { ...S.cards[id], box:0, due:day() });
  else put("cards", id, { fr, en, why:str(why), box:0, due:day() });
}

/* ---------- Voix : l'app parle ---------- */
let orbState = "idle", sayN = 0;
function orb(s, icon) {
  orbState = s; const o = $("#orb"); o.className = s === "idle" ? "" : s;
  $(".hero").classList.toggle("live", s === "listening" || s === "speaking");
  o.innerHTML = s === "listening" || s === "speaking" ? IC.stop : s === "thinking" ? "" : IC[icon || idleIcon()];
  o.setAttribute("aria-label", { listening:"J'ai fini de parler", speaking:"Couper la voix", thinking:"Annuler", idle: idleIcon() === "play" ? "Écouter" : "Parler" }[s]);
}
const idleIcon = () => U.tab === "ecouter" ? "play" : "mic";
function cap(t, words) { $("#cap h1").textContent = t; $("#cap").classList.toggle("words", !!words); }
function hush() { sayN++; try { speechSynthesis.cancel(); } catch {} if (orbState === "speaking") orb("idle"); }
async function say(text, rate = P().rate) {
  hush(); const n = sayN, lines = Array.isArray(text) ? text : [{ text }];
  orb("speaking");
  try {
    if (!("speechSynthesis" in window)) { cap("La voix n'est pas disponible dans ce navigateur."); return; }
    for (const l of lines) { if (n !== sayN) return; await new Promise(done => {
      const u = new SpeechSynthesisUtterance(l.text); u.lang = P().accent; u.rate = rate; if (l.voice === "airy") u.pitch = 1.3;
      const vs = speechSynthesis.getVoices().filter(v => v.lang.replace("_","-") === P().accent), v = vs.find(v => /premium|enhanced|natural|google/i.test(v.name)) || vs.find(v => /samantha|daniel|karen|serena/i.test(v.name)) || vs[0]; if (v) u.voice = v;
      u.onend = u.onerror = done; setTimeout(done, 4000 + l.text.length * 160); speechSynthesis.speak(u);
    }); }
  } finally { if (n === sayN && orbState === "speaking") orb("idle"); }
}

/* ---------- Micro : l'app écoute ---------- */
let lastSec = 0, micOff = false, ear = null;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const canHear = () => !micOff && !!SR;
function hear() {
  if (!canHear()) return byKeyboard();
  hush();
  const e = ear = { fin:"", part:"", t0:Date.now(), done:false };
  const show = () => cap((e.fin + " " + e.part).trim() || "Je t'écoute… touche la bille quand tu as fini", !!(e.fin || e.part));
  orb("listening"); show();
  e.finish = why => {
    if (e.done) return; e.done = true; e.off?.(); if (ear === e) ear = null;
    const text = (e.fin + " " + e.part).replace(/\s+/g, " ").trim();
    orb("idle");
    if (["not_granted","unavailable","not-allowed","service-not-allowed","audio-capture"].includes(why)) { micOff = true; return byKeyboard(); }
    if (!text) return cap(why === "rate_limited" ? "Le micro est occupé. Réessaie dans un instant." : "Je n'ai rien entendu. Touche la bille et réessaie.");
    lastSec = Math.max(1, Math.round((Date.now() - e.t0) / 1000)); stat("sec", Math.min(180, lastSec));
    spoken(text);
  };
  {
    const r = new SR(); r.lang = P().accent; r.interimResults = true; r.continuous = true;
    r.onresult = v => { e.fin = ""; e.part = ""; for (const x of v.results) x.isFinal ? e.fin += " " + x[0].transcript : e.part += " " + x[0].transcript; show(); };
    r.onerror = v => { if (v.error !== "no-speech" && v.error !== "aborted") e.finish(v.error); };
    r.onend = () => e.finish("stopped");
    e.stop = () => { r.stop(); setTimeout(() => e.finish("stopped"), 1500); };
    try { r.start(); } catch { e.finish("not-allowed"); }
  }
}
function byKeyboard() {
  comp();
  cap("Le micro n'est pas accessible ici. Touche le champ, puis le micro de ton clavier (en anglais).");
  (U.tab === "ecrire" ? $("#draft") : $("#typed"))?.focus();
}
function spoken(text) {
  if (U.tab === "parler") return U.mono ? monoEnd(text) : U.conv ? turn(text) : null;
  if (U.tab === "prononcer") return judge(text);
  if (U.tab === "ecrire") { U.draft = (U.draft + " " + text).trim(); keep(); const d = $("#draft"); if (d) d.value = U.draft; return cap("Ajouté à ton texte. Relis la ponctuation."); }
  if (U.tab === "progres" && U.view === "test") return testNext(text);
  if (U.tab === "progres" && U.view === "lesson") return drillSaid(text);
  if (U.tab === "progres" && rev) { rev.said = text; rev.open = true; stat("say"); draw(); comp(); cap("Compare, puis juge-toi honnêtement."); }
}

/* ---------- Comparaison mot à mot ---------- */
const CON = {"i'm":"i am","it's":"it is","he's":"he is","she's":"she is","that's":"that is","what's":"what is","there's":"there is","where's":"where is","let's":"let us","won't":"will not","can't":"can not","cannot":"can not","gonna":"going to","wanna":"want to"};
const NUM = ["zero","one","two","three","four","five","six","seven","eight","nine","ten"]; const NUM2 = { 20:"twenty", 30:"thirty", 33:"thirty three", "3rd":"third", "8:00":"eight", "7:00":"seven" };
const SAME = { their:"there","they're":"there", too:"to", two:"to", know:"no", hear:"here", write:"right", sea:"see", for:"four", ate:"eight", wait:"weight", weather:"whether", your:"you're", red:"read", its:"it's", clothes:"close", okay:"ok", our:"hour", buy:"by", won:"one", practice:"practise", favourite:"favorite" };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k) && k !== "length" ? o[k] : "";
const norm = w => {
  w = w.toLowerCase().replace(/[’]/g, "'").replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
  if (!w) return [];
  w = own(CON, w) || own(NUM, w) || own(NUM2, w) || w.replace(/n't$/, " not").replace(/'re$/, " are").replace(/'ve$/, " have").replace(/'ll$/, " will").replace(/'d$/, " would");
  return w.split(/[\s-]+/).map(x => own(SAME, x) || x);
};
function compare(target, said) {
  const show = target.split(/\s+/), a = [], b = said.split(/[\s]+/).flatMap(norm);
  show.forEach((w, i) => norm(w).forEach(x => a.push([x, i])));
  const L = Array.from({ length:a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i][0] === b[j] ? 1 + L[i+1][j+1] : Math.max(L[i+1][j], L[i][j+1]);
  const bad = new Set(); let i = 0, j = 0, hit = 0;
  while (i < a.length) { if (j < b.length && a[i][0] === b[j] ) { hit++; i++; j++; } else if (j < b.length && L[i][j+1] >= L[i+1][j]) j++; else bad.add(a[i++][1]); }
  return { words:show.map((w, k) => ({ w, ok:!bad.has(k) })), score:a.length ? Math.round(100 * hit / a.length) : 0 };
}
const wordsHtml = r => r.words.map(x => `<button type="button" data-a="word" data-w="${esc(x.w)}" class="${x.ok ? "" : "no"}">${esc(x.w)}</button>`).join(" ");
const fixHtml = f => !f ? "" : `<div class="fix">${arr(f.errors).length ? `<p>Plus naturel : <b lang="en">${esc(f.better)}</b></p><ul>${arr(f.errors).map(x => `<li><s lang="en">${esc(x?.wrong)}</s> <mark lang="en">${esc(x?.right)}</mark><br>${esc(x?.why)}</li>`).join("")}</ul>` : `<p><b>Rien à corriger.</b>${f.better ? ` Autre façon de le dire : <span lang="en">${esc(f.better)}</span>` : ""}</p>`}${f.word?.en ? `<p>À retenir : <b lang="en">${esc(f.word.en)}</b>, ${esc(f.word.fr)}</p>` : ""}</div>`;

/* ---------- Parler ---------- */
let report = null;
function start(sc) {
  report = null; const all = sc.id === "libre" ? shuffle(lines(FREE)).slice(0, 6) : lines(TALK[sc.id]);
  U.mono = null; U.conv = { id:sc.id, t:sc.t, s:all, turns:[{ i:0 }], at:Date.now(), lesson:sc.lesson }; keep(); go("parler");
  cap(all[0].todo); if (P().voice) say(all[0].say);
}
function turn(text) {
  const c = U.conv, t = c.turns[c.turns.length - 1], l = c.s[t.i]; if (t.said) return;
  const r = CHECK(text), low = " " + text.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9' ]/g, " ") + " ";
  t.said = text; t.err = r.errors.slice(0, 3); t.better = r.better; t.hit = l.keys.filter(k => k.some(w => low.includes(" " + w + " "))).length;
  t.ok = t.hit >= l.keys.length; stat("say"); r.errors.forEach(x => skill(x.tag, -6)); if (r.errors.length) addCard("Corrige : " + text, r.better, r.errors[0].why);
  if (t.i + 1 < c.s.length) { c.turns.push({ i:t.i + 1 }); keep(); draw(); cap(c.s[t.i + 1].todo); if (P().voice) say(c.s[t.i + 1].say); } else { keep(); draw(); cap("Conversation terminée"); }
}
function finish() {
  const c = U.conv, done = c.turns.filter(t => t.said); hush();
  if (!done.length) { U.conv = null; keep(); return go("parler"); }
  const errs = done.flatMap(t => t.err), n = done.reduce((a, t) => a + t.said.split(/\s+/).length, 0), avg = Math.round(n / done.length), miss = done.filter(t => !t.ok).length;
  const good = [], todo = [];
  if (!errs.length) good.push("Aucune des erreurs fréquentes que je sais repérer."); if (!miss) good.push("Tu as répondu à toutes les consignes."); if (avg >= 10) good.push(`Des réponses développées : ${avg} mots en moyenne.`);
  if (avg < 7) todo.push(`Tes réponses sont courtes (${avg} mots en moyenne). Ajoute une raison avec « because ».`); if (miss) todo.push(`${miss} réponse${miss > 1 ? "s" : ""} à côté de la consigne : relis les modèles et recommence.`); [...new Set(errs.map(e => e.tag))].slice(0, 2).forEach(t => todo.push(`À revoir : ${TAGS[t].toLowerCase()}.`));
  report = { title:c.t, id:c.id, date:day(), n:done.length, level:P().level, summary:miss + errs.length === 0 ? "Très belle conversation. Refais-la sans lire les consignes." : "Refais cette conversation demain : la deuxième fois, tu parleras bien plus vite.", strengths:good, priorities:todo, words:n };
  done.filter(t => !t.ok).slice(0, 2).forEach(t => addCard(c.s[t.i].fr + " " + c.s[t.i].todo, c.s[t.i].model, ""));
  if (c.lesson && S.lessons[c.lesson]) put("lessons", c.lesson, { ...S.lessons[c.lesson], spoke:day() });
  put("sessions", Date.now().toString(36), report); U.conv = null; keep(); go("parler"); cap("Ton bilan est prêt");
}
const repHtml = r => `<p>${esc(r.summary)}</p>${r.strengths.length ? `<h3>Ce qui marche</h3><ul class="list">${r.strengths.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${r.priorities.length ? `<h3>À travailler</h3><ul class="list">${r.priorities.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}`;
function monoEnd(text) {
  const m = U.mono, w = text.toLowerCase().split(/\s+/), k = CHECK(text); stat("say");
  m.said = text; m.r = { n:w.length, wpm:lastSec > 4 ? Math.round(60 * w.length / lastSec) : 0, uniq:new Set(w).size, errors:k.errors.slice(0, 6), better:k.better };
  k.errors.forEach(e => skill(e.tag, -5)); if (k.errors.length) addCard("Corrige : " + k.errors[0].wrong, k.errors[0].right, k.errors[0].why); keep(); draw(); cap(m.r.wpm >= 100 ? "Bon rythme" : "Recommence le même sujet : tu iras plus vite");
}
function vMono() {
  const m = U.mono, r = m.r;
  return `<div class="row" style="justify-content:space-between"><h2>Parle une minute</h2><button class="lnk" data-a="monostop">Quitter</button></div><p class="phrase">${esc(m.t)}</p><p>Touche la bille, parle sans t'arrêter, puis touche-la encore. Continue même si tu hésites.</p><p class="mu">Pour tenir : <span lang="en">First of all… Then… The thing is… For example… That's why…</span></p><button class="btn q" data-a="mono">Autre sujet</button>
  ${r ? `<div class="nums"><div><b class="big">${r.n}</b><span>mots</span></div>${r.wpm ? `<div><b class="big">${r.wpm}</b><span>mots par minute</span></div>` : ""}<div><b class="big">${r.uniq}</b><span>mots différents</span></div></div><p class="mu">Une conversation détendue tourne autour de 120 à 150 mots par minute.</p><div class="you" lang="en">${esc(m.said)}</div>${fixHtml(r)}` : ""}`;
}
function vParler() {
  if (U.mono) return vMono();
  const c = U.conv;
  if (report) return `<h2>Bilan : ${esc(report.title)}</h2>${repHtml(report)}<p>Tes erreurs et les phrases utiles sont dans tes cartes à réviser.</p><div class="row"><button class="btn" data-a="scene" data-v="${esc(report.id)}">Recommencer celle-ci</button><button class="btn q" data-a="newconv">Nouvelle conversation</button><button class="btn q" data-a="tab" data-v="progres">Réviser mes cartes</button></div>`;
  if (!c) return `<div class="seg" role="group" aria-label="Ton niveau">${LEVELS.map(([k, n]) => `<button data-a="level" data-v="${k}" aria-pressed="${P().level === k}" title="${n}">${k}</button>`).join("")}</div>
   <button class="btn" data-a="mono" style="width:100%">Parler une minute sans m'arrêter</button><h2>Ou choisis une situation</h2><div class="scenes">${SCENES.map(s => `<button data-a="scene" data-v="${s.id}"><b>${s.t}</b><span>${s.d}</span></button>`).join("")}</div>`;
  const end = c.turns[c.turns.length - 1].said;
  return `<div class="row" style="justify-content:space-between"><h2>${esc(c.t)}</h2><button class="lnk" data-a="finish">${end ? "Voir mon bilan" : "Terminer"}</button></div>` + c.turns.map((t, i) => { const l = c.s[t.i]; return `<div><p class="her" lang="en">${esc(l.say)}</p>${t.fr ? `<p class="mu">${esc(l.fr)}</p>` : ""}<div class="row"><button class="lnk" data-a="replay" data-v="${i}">Réécouter</button><button class="lnk" data-a="slow" data-v="${i}">Plus lentement</button>${t.fr ? "" : `<button class="lnk" data-a="trad" data-v="${i}">Traduire</button>`}</div></div>` +
    (t.said ? `<div class="you" lang="en">${esc(t.said)}</div>${P().live ? `${t.err.length ? fixHtml({ better:t.better, errors:t.err }) : ""}<div class="fix"><p>${t.ok ? "Consigne remplie. " : `Il manquait une idée : ${esc(l.todo.toLowerCase())}. `}Un natif dirait : <b lang="en">${esc(l.model)}</b></p><button class="lnk" data-a="model1" data-v="${i}">Écouter</button></div>` : ""}` :
     `<div class="fix"><p>À toi : <b>${esc(l.todo)}</b></p>${t.help ? `<p lang="en">${esc(l.model)}</p>` : `<button class="lnk" data-a="hint">Je ne sais pas quoi dire</button>`}</div>`); }).join("") + (end ? `<button class="btn" data-a="finish">Voir mon bilan</button>` : "");
}

/* ---------- Prononcer ---------- */
let res = null;
const sound = () => SOUNDS.find(s => s.id === U.sound) || SOUNDS[0];
const phrases = () => U.sound === "perso" ? arr(U.extra.perso) : sound().p;
const phrase = () => { const p = phrases(); return p[U.pi % p.length] || ""; };
function judge(text) { res = { ...compare(phrase(), text), said:text }; stat("say"); stat("pn"); stat("ps", res.score); if (U.sound !== "perso") skill("son_" + U.sound, res.score >= 90 ? 7 : res.score < 70 ? -8 : 0); draw(); cap(res.score >= 95 ? "Parfaitement reconnu" : res.score >= 75 ? "Presque : reprends les mots soulignés" : "Réécoute, puis réessaie plus lentement"); }
function vPron() {
  const s = sound(), p = phrases(), perso = U.sound === "perso";
  return `<div class="chips" role="group" aria-label="Son à travailler">${[...SOUNDS].sort((a, b) => (S.skills["son_" + a.id]?.m ?? 50) - (S.skills["son_" + b.id]?.m ?? 50)).map(x => `<button data-a="sound" data-v="${x.id}" aria-pressed="${x.id === U.sound}">${x.t}</button>`).join("")}${U.extra.perso ? `<button data-a="sound" data-v="perso" aria-pressed="${perso}">Mon texte</button>` : ""}</div>
  <p class="mu">${perso ? "Les phrases de ton texte corrigé." : `<b lang="en">${s.ex}.</b> ${s.tip}`}</p>
  <p class="phrase" lang="en">${res ? wordsHtml(res) : wordsHtml({ words:phrase().split(/\s+/).map(w => ({ w, ok:true })) })}</p>
  <div class="row"><button class="btn" data-a="model">Écouter</button><button class="btn q" data-a="modelslow">Lentement</button><button class="btn q" data-a="next">Phrase suivante</button></div>
  ${res ? `<div class="row" style="gap:18px"><span class="big">${res.score}%</span><p style="flex:1 1 200px">des mots reconnus.<br><span class="mu">J'ai entendu : <span lang="en">${esc(res.said)}</span></span></p></div>` : ""}
  <p class="mu">Touche un mot pour l'entendre seul. Le score dit si une machine t'a compris ; ce n'est pas une note d'accent.</p>
  <p class="mu">Phrase ${U.pi % p.length + 1} sur ${p.length}</p>`;
}

/* ---------- Écouter ---------- */
let dr = null, pr = null, pscore = [0, 0], dlgPick = {};
const POOL = lv => [...DICT[lv], ...UNITS[lv].flatMap((_, i) => UNIT[unitId(lv, i)].drills.filter(d => d.t === "say" && d.en.length > 12).map(d => d.en))];
const dict = () => { const l = POOL(P().level); return l[U.di % l.length]; };
const newPair = () => { const p = PAIRS[Math.random() * PAIRS.length | 0]; pr = { p, a:Math.random() * 2 | 0, pick:null }; };
const dlgLines = () => U.dlg.lines.map(l => ({ text:l.text, voice:l.who === "B" ? "airy" : "buttery" }));
function playEar(slow) {
  if (U.lm === "dictee") return say(dict(), slow ? .7 : P().rate);
  if (U.lm === "paires") { if (!pr || pr.pick !== null) { newPair(); draw(); } return say(pr.p[pr.a], .9); }
  if (!U.dlg) makeDlg(); say(dlgLines(), slow ? .7 : P().rate);
}
function makeDlg() {
  dlgPick = {}; const li = LEVELS.findIndex(l => l[0] === P().level), near = SCRIPTS.filter(d => Math.abs(LEVELS.findIndex(l => l[0] === d.l) - li) <= 1 && d.title !== U.dlg?.title), d = near[Math.random() * near.length | 0];
  U.dlg = { title:d.title, lines:d.x.split("|").map(l => ({ who:l[0], text:l.slice(2) })), qs:d.q.map(([q, ...o]) => { const options = shuffle(o); return { q, options, answer:options.indexOf(o[0]), why:"" }; }) }; keep(); draw(); cap("Touche la bille pour écouter");
}
function vEar() {
  const m = [["dictee","Dictée"],["paires","Mots proches"],["dialogue","Dialogue"]];
  let h = `<div class="seg" role="group" aria-label="Exercice">${m.map(([k, n]) => `<button data-a="lm" data-v="${k}" aria-pressed="${U.lm === k}">${n}</button>`).join("")}</div>`;
  if (U.lm === "dictee") h += `<h2>Écris ce que tu entends</h2><form data-f="dict"><textarea class="w" id="dictin" lang="en" style="min-height:90px" autocorrect="off" autocapitalize="off" spellcheck="false" autocomplete="off" aria-label="Ta dictée">${esc(dr?.said || "")}</textarea><div class="row" style="margin-top:12px"><button class="btn">Vérifier</button><button type="button" class="btn q" data-a="earslow">Lentement</button><button type="button" class="btn q" data-a="dnext">Suivante</button></div></form>${dr ? `<p class="phrase" lang="en">${wordsHtml(dr)}</p><p><b>${dr.score}%</b> <span class="mu">Les mots soulignés t'ont échappé. Touche-les pour les réentendre.</span></p>` : ""}`;
  if (U.lm === "paires") { if (!pr) newPair(); h += `<h2>Quel mot as-tu entendu ?</h2><div class="pair">${pr.p.map((w, i) => `<button lang="en" data-a="pick" data-v="${i}" class="${pr.pick === null ? "" : i === pr.a ? "good" : i === pr.pick ? "bad" : ""}">${w}</button>`).join("")}</div>${pr.pick !== null ? `<div class="row"><button class="btn" data-a="orb">Mot suivant</button><button class="btn q" data-a="both">Entendre les deux</button></div>` : ""}<p class="mu">${pscore[1] ? `${pscore[0]} bonnes réponses sur ${pscore[1]}` : "Touche la bille pour entendre le mot."}</p>`; }
  if (U.lm === "dialogue") {
    if (!U.dlg) h += `<h2>Comprendre une vraie conversation</h2><p>Un dialogue proche de ton niveau, avec trois questions.</p><button class="btn" data-a="mkdlg">Choisir un dialogue</button>`;
    else { const all = U.dlg.qs.every((_, i) => i in dlgPick);
      h += `<h2 lang="en">${esc(U.dlg.title)}</h2><div class="row"><button class="btn q" data-a="earslow">Plus lentement</button><button class="btn q" data-a="mkdlg">Autre dialogue</button></div>` + U.dlg.qs.map((q, i) => `<div><h3 lang="en">${esc(q.q)}</h3>${q.options.map((o, j) => `<button class="opt ${i in dlgPick ? j === +q.answer ? "good" : j === dlgPick[i] ? "bad" : "" : ""}" lang="en" data-a="ans" data-v="${i}-${j}">${esc(o)}</button>`).join("")}${i in dlgPick ? `<p class="mu" style="margin-top:8px">${esc(q.why)}</p>` : ""}</div>`).join("") +
      (all ? `<h3>Le texte</h3><ul class="list" lang="en">${U.dlg.lines.map(l => `<li><b>${l.who}</b> ${esc(l.text)}</li>`).join("")}</ul>` : `<p class="mu">Le texte s'affiche quand tu as répondu aux trois questions.</p>`); }
  }
  return h;
}

/* ---------- Écrire ---------- */
function correct() {
  const t = U.draft.trim(); if (t.split(/\s+/).length < 3) return cap("Écris au moins une phrase complète");
  const r = CHECK(t), i = TOPICS[P().level].indexOf(U.topic), n = t.split(/\s+/).length;
  U.wr = { corrected:r.better, errors:r.errors, model:i >= 0 ? MODELS[P().level][i] : "", comment:r.errors.length ? `${r.errors.length} point${r.errors.length > 1 ? "s" : ""} à corriger sur ${n} mots.` : "Aucune des erreurs fréquentes que je sais repérer. Compare avec le modèle pour aller plus loin.", up:[] };
  r.errors.forEach(e => { skill(e.tag, -5); addCard("Corrige : " + e.wrong, e.right, e.why); }); stat("write"); keep(); draw(); cap("Voici ton texte relu"); $("#sheet").scrollTop = 1e5;
}
function vWrite() {
  const w = U.wr;
  return `<h2>Écris en anglais</h2><div class="scenes">${TOPICS[P().level].map(t => `<button data-a="topic" data-v="${esc(t)}"><b style="font-size:16px;${U.topic === t ? "color:var(--mid)" : ""}">${t}</b></button>`).join("")}</div>
  <textarea class="w" id="draft" lang="en" spellcheck="false" aria-label="Ton texte" placeholder="${U.topic ? esc(U.topic) : "Choisis un sujet ou écris librement"}">${esc(U.draft)}</textarea>
  <div class="row"><button class="btn" id="fixit" data-a="correct">Corriger</button><button class="btn q" data-a="clear">Effacer</button><span class="mu" id="wc">${U.draft.trim() ? U.draft.trim().split(/\s+/).length : 0} mots</span></div>
  ${w ? `<h2>Version corrigée</h2><p>${esc(w.comment)}</p><p class="her" lang="en" style="white-space:pre-line">${esc(w.corrected)}</p><div class="row"><button class="btn q" data-a="readw">Écouter</button><button class="btn q" data-a="sayw">M'entraîner à le dire</button></div>${w.errors.length ? `<div class="fix"><ul>${w.errors.map(x => `<li><s lang="en">${esc(x?.wrong)}</s> <mark lang="en">${esc(x?.right)}</mark><br>${esc(x?.why)}</li>`).join("")}</ul></div>` : ""}${w.model ? `<h2>Un texte modèle</h2><p class="her" lang="en">${esc(w.model)}</p><div class="row"><button class="btn q" data-a="readm">Écouter le modèle</button></div>` : ""}<p class="mu">Le correcteur connaît une cinquantaine de types d'erreurs fréquentes chez les francophones. Il peut en laisser passer.</p>` : ""}`;
}

/* ---------- Test de niveau ---------- */
// Test adaptatif : quatre épreuves par palier, on monte tant que trois sont réussies.
function testRound(lv) { const d = shuffle(UNITS[lv].map((_, i) => i)).slice(0, 4).map((i, k) => { const u = UNIT[unitId(lv, i)].drills, x = k === 0 ? u[Math.random() * 2 | 0] : u[2 + (Math.random() * 4 | 0)]; return { ...x, tag:UNITS[lv][i][0], options:x.options && shuffle(x.options) }; }); return { lv, d, i:0, ok:0 }; }
function testStart() { U.test = { rd:testRound("A2"), log:[], up:null }; }
function testMark(ok, said) {
  const t = U.test, r = t.rd, d = r.d[r.i]; if (said) stat("say"); if (ok) r.ok++; t.log.push([d.tag, ok]); t.last = { ok, en:d.t === "choice" ? d.q.replace(/_+/, d.good) : d.en }; r.i++;
  if (r.i === 4) { const i = LEVELS.findIndex(l => l[0] === r.lv), pass = r.ok >= 3;
    if (pass) { t.up = r.lv; if (i + 1 < LEVELS.length) { t.rd = testRound(LEVELS[i + 1][0]); keep(); draw(); return cap("Bien joué, on monte d'un cran"); } }
    else if (r.lv === "A2" && !t.up) t.up = "A1";
    const level = pass ? "C1" : r.lv === "A2" ? (r.ok === 2 ? "A2" : "A1") : r.ok === 2 ? r.lv : t.up;
    const by = {}; t.log.forEach(([g, o]) => { by[g] = (by[g] || []).concat(o ? 1 : 0); });
    for (const g in by) { const m = by[g].reduce((a, b) => a + b, 0) / by[g].length; put("skills", g, { m:m === 1 ? 70 : m ? 50 : 30, n:by[g].length, at:day() }); }
    const w = Object.keys(by).filter(g => by[g].includes(0)), g2 = Object.keys(by).filter(g => !by[g].includes(0));
    save({ level, tested:day() }); t.r = { title:"Test de niveau", id:"libre", date:day(), n:t.log.length, level, summary:pass ? "Tu as réussi tous les paliers." : `Tu as bien tenu jusqu'aux épreuves ${level}. C'est là que tu vas progresser le plus vite.`, strengths:g2.slice(0, 3).map(g => TAGS[g]), priorities:w.slice(0, 4).map(g => TAGS[g]) };
    put("sessions", Date.now().toString(36), t.r); head(); keep(); draw(); return comp(), cap("Ton niveau : " + level); }
  keep(); draw(); comp(); cap(tCap());
}
const tCap = () => { const d = U.test.rd.d[U.test.rd.i]; return d.t === "choice" ? "Choisis la bonne réponse" : "Dis-le en anglais"; };
const bestOf = (d, text) => [d.en, ...d.alts].map(x => ({ ...compare(x, text), en:x, back:compare(text, x).score })).sort((a, b) => b.score + b.back - a.score - a.back)[0];
function testNext(text) { const b = bestOf(U.test.rd.d[U.test.rd.i], text); testMark(b.score >= 85 && b.back >= 80, true); }
function vTest() {
  const t = U.test, r = t.rd;
  if (t.r) return `<span class="big">${esc(t.r.level)}</span>${repHtml(t.r)}<p>Ton programme et tes séances partent maintenant de là. C'est une estimation : change-la dans les réglages si elle te semble fausse.</p><button class="btn" data-a="home">Voir ma séance du jour</button>`;
  const d = r.d[r.i];
  return `<div class="row" style="justify-content:space-between"><h2>Palier ${r.lv}, question ${r.i + 1} sur 4</h2><button class="lnk" data-a="home">Quitter</button></div>${t.last ? `<p class="mu">${t.last.ok ? "Juste" : "Réponse attendue"} : <span lang="en">${esc(t.last.en)}</span></p>` : ""}${d.t === "choice" ? `<p class="phrase" lang="en">${esc(d.q)}</p><div>${d.options.map((o, i) => `<button class="opt" lang="en" data-a="tpick" data-v="${i}">${esc(o)}</button>`).join("")}</div>` : `<p class="phrase">${esc(d.fr)}</p>`}<button class="btn q" data-a="testskip">Je ne sais pas</button><p class="mu">Les paliers montent jusqu'à ce que tu bloques : c'est normal.</p>`;
}

/* ---------- Séances : elles se préparent seules ---------- */
let dr2 = null;
const unitId = (l, i) => l + "-" + (i + 1);
const unit = (lv, i) => ({ id:unitId(lv, i), lv, tag:UNITS[lv][i][0], t:UNITS[lv][i][1], g:UNITS[lv][i][2] });
const todays = () => Object.entries(S.lessons).filter(([, l]) => l.day === day()).sort((a, b) => a[1].at - b[1].at).pop();
const ser = d => ({ ...d, options:d.options ? shuffle(d.options) : null });
function build(p) { // leçon du programme + rappel des points faibles et des erreurs passées
  const u = UNIT[p.id], w = weak().filter(t => t !== p.tag), old = shuffle(allDrills().filter(d => w.includes(d.tag) && rank(d.lv) <= rank(p.lv))).slice(0, 2);
  put("lessons", p.id, { ...(S.lessons[p.id]), tag:p.tag, lv:p.lv, day:day(), at:Date.now(), title:p.t, intro:"Objectif : " + p.g + ".", rule:u.rule, examples:u.drills.filter(d => d.t === "say").slice(0, 2).map(d => ({ en:d.en, fr:d.fr })), words:u.words, drills:[...u.drills, ...old].map(ser) });
}
const rank = l => LEVELS.findIndex(x => x[0] === l);
let DR = null; const allDrills = () => DR ||= Object.entries(UNITS).flatMap(([lv, us]) => us.flatMap(([tag], i) => UNIT[unitId(lv, i)].drills.map(d => ({ ...d, tag, lv }))));
function focus(tag) { // séance ciblée, recomposée à chaque fois
  const lv = P().level, id = "f-" + day() + "-" + Date.now().toString(36).slice(-4), pool = allDrills().filter(d => d.tag === tag && rank(d.lv) <= rank(lv) + 1), same = Object.keys(UNIT).filter(k => { const [l, n] = k.split("-"); return UNITS[l][n - 1][0] === tag; }).sort((a, b) => Math.abs(rank(a.split("-")[0]) - rank(lv)) - Math.abs(rank(b.split("-")[0]) - rank(lv)));
  const miss = Object.values(S.cards).filter(c => c.why && c.box < 2 && !/^Corrige/.test(c.fr)).slice(0, 2).map(c => ({ t:"say", fr:c.fr, en:c.en, alts:[], why:c.why })), src = UNIT[same[0]];
  put("lessons", id, { tag, lv, day:day(), at:Date.now(), title:"Point faible : " + TAGS[tag].toLowerCase(), intro:"Cette séance reprend ce que tu rates le plus en ce moment.", rule:same.slice(0, 2).flatMap(k => UNIT[k].rule).slice(0, 5), examples:src.drills.filter(d => d.t === "say").slice(0, 2).map(d => ({ en:d.en, fr:d.fr })), words:same.slice(0, 2).flatMap(k => UNIT[k].words).slice(0, 5), drills:[...shuffle(pool).slice(0, 8), ...miss].map(ser) });
}
function plan(force) { // la séance du jour se choisit seule : programme et points faibles en alternance
  if (todays() && !force) return;
  const lv = P().level, done = Object.values(S.lessons).filter(l => l.done !== undefined).length, w = weak(), i = UNITS[lv].findIndex((_, i) => S.lessons[unitId(lv, i)]?.done === undefined);
  if (i >= 0 && !(w.length && done % 2)) return build(unit(lv, i));
  const all = Object.keys(TAGS), rk = ranked().map(x => x[0]); focus(w[(done >> 1) % Math.max(1, w.length)] || rk[done % Math.max(1, rk.length)] || all[done % all.length]);
}
function openLesson(id) { hush(); const l = S.lessons[id]; if (l && l.done !== undefined) put("lessons", id, { ...l, drills:shuffle(l.drills).map(ser) }); U.les = { id, step:0, i:0, ok:0, wi:0 }; U.view = "lesson"; dr2 = null; keep(); go("progres"); }
function openUnit(p) { if (S.lessons[p.id]?.done === undefined) build(p); openLesson(p.id); }
const L = () => S.lessons[U.les?.id];
function drillSaid(text) {
  const l = L(), u = U.les; stat("say");
  if (u.step === 1) { const w = l.words[u.wi]; dr2 = { ...compare(w.ex || w.en, text), said:text }; draw(); return cap(dr2.score >= 90 ? "Très clair" : "Réécoute, puis réessaie"); }
  const d = l.drills[u.i]; if (u.step !== 2 || !d || d.t === "choice" || dr2) return;
  const best = bestOf(d, text);
  dr2 = { ...best, said:text }; if (best.score === 100 && best.back === 100) drillMark(true); else { dr2.ask = true; draw(); comp(); cap("Compare avec la réponse"); }
}
function drillMark(ok) { const l = L(), d = l.drills[U.les.i]; dr2 = { ...dr2, ask:false, ok }; if (ok) U.les.ok++; else if (d.t !== "choice") addCard(d.t === "say" ? d.fr : "Corrige : " + d.bad, d.en, d.why); skill(d.tag || l.tag, ok ? 4 : -4); keep(); draw(); comp(); cap(ok ? "Exact" : "On la reverra dans tes cartes"); }
function step(n) { const l = L(), u = U.les; u.step = n; dr2 = null; if (n === 2) { u.i = 0; u.ok = 0; } if (n === 3) { put("lessons", u.id, { ...l, done:Math.round(100 * u.ok / l.drills.length), doneDay:day() }); stat("lessons"); l.words.forEach(w => { if (!S.cards[hash(str(w.en).toLowerCase())]) addCard(w.fr, w.en, ""); }); } keep(); draw(); comp(); cap(stepCap()); $("#sheet").scrollTop = 0; }
const stepCap = () => { const u = U.les, d = L()?.drills[u.i]; return ["Lis la règle, écoute les exemples","Écoute, puis touche la bille et répète", d?.t === "choice" ? "Choisis la bonne réponse" : d?.t === "fix" ? "Dis la phrase correcte" : "Dis-le en anglais","Séance terminée"][u.step]; };
const mission = () => { const n = id => Object.values(S.sessions).filter(s => s.id === id).length; return [...SCENES].sort((a, b) => n(a.id) - n(b.id))[0]; };
function vLesson() {
  const l = L(), u = U.les; if (!l) { U.view = "home"; return vHome(); }
  const bar = `<div class="row" style="justify-content:space-between"><h2>${esc(l.title)}</h2><button class="lnk" data-a="home">Quitter</button></div><div class="steps">${["Règle","Mots","Exercices","Oral"].map((x, i) => `<span class="${i <= u.step ? "on" : ""}">${x}</span>`).join("")}</div>`;
  if (u.step === 0) return bar + `<p>${esc(l.intro)}</p><ul class="rule">${l.rule.map(x => `<li>${esc(x)}</li>`).join("")}</ul><ul class="list">${arr(l.examples).map((x, i) => `<li><button class="ex" data-a="lesex" data-v="${i}"><b lang="en">${esc(x?.en)}</b><br><span class="mu">${esc(x?.fr)}</span></button></li>`).join("")}</ul><p class="mu">Touche un exemple pour l'entendre.</p><button class="btn" data-a="step" data-v="${l.words.length ? 1 : 2}">Continuer</button>`;
  if (u.step === 1) { const w = l.words[u.wi]; return bar + `<p class="mu">Mot ${u.wi + 1} sur ${l.words.length}</p><div><p class="phrase" lang="en"><b>${esc(w.en)}</b></p><p>${esc(w.fr)}</p></div><p class="phrase" lang="en">${wordsHtml(dr2 || { words:str(w.ex || w.en).split(/\s+/).map(x => ({ w:x, ok:true })) })}</p>${dr2 ? `<p class="mu">${dr2.score}% des mots reconnus. J'ai entendu : <span lang="en">${esc(dr2.said)}</span></p>` : ""}<div class="row"><button class="btn q" data-a="wplay">Écouter</button><button class="btn" data-a="wnext">${u.wi + 1 < l.words.length ? "Mot suivant" : "Passer aux exercices"}</button></div>`; }
  if (u.step === 2) { const d = l.drills[u.i], open = dr2; let h = bar + `<p class="mu">Exercice ${u.i + 1} sur ${l.drills.length}</p>`;
    if (d.t === "choice") h += `<p class="phrase" lang="en">${esc(d.q)}</p><div>${d.options.map((o, j) => `<button class="opt ${open ? o === d.good ? "good" : j === open.pick ? "bad" : "" : ""}" lang="en" data-a="dpick" data-v="${j}">${esc(o)}</button>`).join("")}</div>`;
    else h += (d.t === "fix" ? `<p class="phrase" lang="en"><s>${esc(d.bad)}</s></p>` : `<p class="phrase">${esc(d.fr)}</p>`) + (open ? `<p class="phrase" lang="en">${open.words ? wordsHtml(open) : `<b>${esc(d.en)}</b>`}</p>${open.said ? `<p class="mu">Tu as dit : <span lang="en">${esc(open.said)}</span></p>` : ""}` : `<button class="btn q" data-a="dshow">Voir la réponse</button>`);
    if (open) h += `<p>${esc(d.why)}</p><div class="row">${open.ask ? `<button class="btn" data-a="dok">Ma phrase était bonne</button><button class="btn q" data-a="dko">À revoir</button>` : `<button class="btn" data-a="dnextd">Continuer</button>`}<button class="btn q" data-a="dplay">Écouter</button></div>`;
    return h; }
  return bar + `<div class="row" style="gap:18px"><span class="big">${l.done}%</span><p style="flex:1 1 200px">de bonnes réponses.<br><span class="mu">Les mots de la leçon sont dans tes cartes.</span></p></div><h2>Dernière étape : à l'oral</h2><p>Une vraie conversation : ${esc(mission().t.toLowerCase())}.</p><button class="btn" data-a="mission">Lancer la conversation</button><div class="row"><button class="btn q" data-a="step" data-v="2">Refaire les exercices</button><button class="btn q" data-a="home">Retour à l'accueil</button></div>`;
}
function vProgram() {
  const lv = U.plv || P().level;
  return `<div class="row" style="justify-content:space-between"><h2>Ton programme</h2><button class="lnk" data-a="home">Retour</button></div><div class="seg" role="group" aria-label="Niveau">${LEVELS.map(([k]) => `<button data-a="plv" data-v="${k}" aria-pressed="${k === lv}">${k}</button>`).join("")}</div><ul class="list prog">${UNITS[lv].map((x, i) => { const l = S.lessons[unitId(lv, i)]; return `<li><button data-a="unit" data-v="${lv}-${i}"><span><b>${x[1]}</b><br><span class="mu">${x[2]}</span></span><b class="sc">${l?.done !== undefined ? l.done + "%" : ""}</b></button></li>`; }).join("")}</ul>`;
}
function vHome() {
  const p = P(), td = todays(), sk = ranked(), us = UNITS[p.level], dn = us.map((_, i) => S.lessons[unitId(p.level, i)]).filter(x => x?.done !== undefined), li = LEVELS.findIndex(x => x[0] === p.level), up = LEVELS[li + 1];
  const ready = dn.length >= 10 && dn.reduce((a, x) => a + x.done, 0) / dn.length >= 80;
  let h = "";
  if (!p.tested) h += `<h2>Trouve ton vrai niveau</h2><p>Des phrases à dire en anglais, de plus en plus difficiles, en cinq minutes. L'app règle ensuite ton programme sur tes points faibles.</p><button class="btn" data-a="test">Commencer le test</button>`;
  else if (ready && up) h += `<div class="fix"><h3>Tu sembles prêt pour le niveau ${up[0]}</h3><p>Tu as fini ${dn.length} unités sur 12 avec de bons scores. Refais le test pour vérifier.</p><button class="btn" data-a="test" style="margin-top:10px">Repasser le test</button></div>`;
  if (!td) plan(); const [lid, l] = todays();
  h += `<h2>Ta séance du jour</h2><div><h3>${esc(l.title)}</h3><p>${esc(l.intro)}</p></div><div class="row"><button class="btn" data-a="lesson" data-v="${esc(lid)}">${l.done !== undefined ? `Refaire (${l.done}%)` : "Commencer"}</button>${l.done !== undefined ? `<button class="btn q" data-a="prep">Séance suivante</button>` : ""}</div>`;
  h += vProg();
  if (sk.length) h += `<h2>Ce que l'app sait de toi</h2><p class="mu">Mis à jour à chaque phrase corrigée et chaque exercice. Le plus fragile est en haut.</p><div class="sk">${sk.slice(0, 8).map(([t, k]) => `<div><span>${TAGS[t]}</span><i><em style="width:${Math.max(4, k.m)}%"></em></i></div>`).join("")}</div>`;
  return h + `<h2>Programme ${p.level}</h2><p>${dn.length} unité${dn.length > 1 ? "s" : ""} terminée${dn.length > 1 ? "s" : ""} sur 12.</p><div class="row"><button class="btn q" data-a="program">Voir le programme</button>${p.tested ? `<button class="btn q" data-a="test">Refaire le test de niveau</button>` : ""}</div>` + vSes();
}

/* ---------- Progrès et cartes ---------- */
const vCoach = () => rev ? vProg() : ({ test:vTest, lesson:vLesson, program:vProgram })[U.view]?.() ?? vHome();
let rev = null;
function nextCard() { const d = due()[0]; rev = d ? { id:d[0], c:d[1], open:false, said:"" } : null; draw(); comp(); cap(rev ? "Dis cette phrase en anglais" : "Tout est révisé pour aujourd'hui"); }
function rate(ok) { const c = rev.c, box = ok ? Math.min(6, c.box + 1) : 0; put("cards", rev.id, { ...c, box, due:day(ok ? [0, 1, 3, 7, 14, 30, 60][box] : 1) }); stat("cards"); nextCard(); }
function vProg() {
  if (rev) { const r = rev.said ? compare(rev.c.en, rev.said) : null;
    return `<p class="mu">${due().length} carte${due().length > 1 ? "s" : ""} à revoir</p><p class="phrase">${esc(rev.c.fr)}</p>${rev.open ? `<p class="phrase" lang="en">${r ? wordsHtml(r) : `<b>${esc(rev.c.en)}</b>`}</p>${r ? `<p class="mu">Tu as dit : <span lang="en">${esc(rev.said)}</span></p>` : ""}${rev.c.why ? `<p>${esc(rev.c.why)}</p>` : ""}<div class="row"><button class="btn" data-a="known">Je savais</button><button class="btn q" data-a="again">À revoir demain</button><button class="btn q" data-a="revplay">Écouter</button></div>` : `<div class="row"><button class="btn q" data-a="reveal">Voir la réponse</button></div>`}<div class="row"><button class="lnk" data-a="revstop">Arrêter la révision</button><button class="lnk" data-a="revdel">Supprimer cette carte</button></div>`; }
  const w = [-6,-5,-4,-3,-2,-1,0].map(i => [day(i), total(day(i), "say")]), mx = Math.max(P().goal, ...w.map(x => x[1])), pn = w.reduce((a, x) => a + total(x[0], "pn"), 0), ps = w.reduce((a, x) => a + total(x[0], "ps"), 0), sec = w.reduce((a, x) => a + total(x[0], "sec"), 0), n = due().length, tot = Object.keys(S.cards).length;
  return `<h2>${n ? `${n} carte${n > 1 ? "s" : ""} à réviser` : tot ? "Aucune carte à réviser aujourd'hui" : "Tes cartes arrivent"}</h2><p>${tot ? "Tu vois la phrase en français, tu la dis en anglais." : "Chaque erreur corrigée à l'oral ou à l'écrit devient une carte à redire ici."}</p>${n ? `<button class="btn" data-a="review">Commencer la révision</button>` : ""}
  <h2>Tes sept derniers jours</h2><div class="week" role="img" aria-label="${w.map(x => x[0] + " : " + x[1] + " phrases").join(", ")}">${w.map(([d, v]) => `<div><span>${v || ""}</span><i style="height:${Math.round(100 * v / mx)}%"></i><span>${new Date(d + "T12:00").toLocaleDateString("fr", { weekday:"short" }).replace(".", "")}</span></div>`).join("")}</div>
  <p class="mu">Phrases dites par jour. Ton objectif : ${P().goal}.</p>
  <div class="nums"><div><b class="big">${streak()}</b><span>${streak() > 1 ? "jours" : "jour"} de suite</span></div><div><b class="big">${Math.round(sec / 60)}</b><span>minutes parlées</span></div><div><b class="big">${pn ? Math.round(ps / pn) + "%" : "–"}</b><span>de mots reconnus</span></div></div>`;
}
function vSes() {
  const ses = Object.entries(S.sessions).sort((a, b) => a[0] < b[0] ? 1 : -1).slice(0, 12);
  return `${ses.length ? `<h2>Tes bilans</h2>${ses.map(([, s]) => `<details><summary><b>${esc(s.title)}</b> <span class="mu">${new Date(s.date + "T12:00").toLocaleDateString("fr", { day:"numeric", month:"long" })}, ${esc(s.level)}</span></summary><div class="fix" style="margin-top:8px">${repHtml({ ...s, strengths:arr(s.strengths), priorities:arr(s.priorities) })}</div></details>`).join("")}` : ""}`;
}

/* ---------- Écran ---------- */
const TABS = [["progres","Séance","chart",vCoach],["parler","Parler","mic",vParler],["prononcer","Prononcer","wave",vPron],["ecouter","Écouter","ear",vEar],["ecrire","Écrire","pen",vWrite]];
const HELLO = { parler:() => U.conv ? "Touche la bille pour répondre" : "Touche la bille et parle anglais", prononcer:() => "Écoute, puis touche la bille et répète", ecouter:() => "Touche la bille pour écouter", ecrire:() => "Écris, ou touche la bille pour dicter", progres:() => U.view === "lesson" && L() ? stepCap() : U.view === "test" ? "Touche la bille pour répondre" : U.view === "program" ? "Choisis une unité" : due().length ? "Touche la bille pour réviser tes cartes" : `${total(day(), "say")} phrases sur ${P().goal} aujourd'hui` };
function head() { const n = total(day(), "say"); $("#set").textContent = `${P().level} · ${n}/${P().goal}`; $("#set").setAttribute("aria-label", `Réglages. Niveau ${P().level}, ${n} phrases sur ${P().goal} aujourd'hui`); }
function comp() { const on = (U.tab === "parler" && U.conv) || U.tab === "prononcer" || (U.tab === "parler" && U.mono) || (U.tab === "progres" && (rev ? !rev.open : U.view === "test" ? !U.test?.r && U.test?.rd.d[U.test.rd.i]?.t !== "choice" : U.view === "lesson" && L() && (U.les.step === 1 || (U.les.step === 2 && L().drills[U.les.i]?.t !== "choice" && !dr2)))); $("#comp").hidden = !on; $("#typed").placeholder = canHear() ? "Ou écris en anglais" : "Écris, ou dicte avec ton clavier"; }
function draw() {
  const sh = $("#sheet"), end = U.tab === "parler" && U.conv && !U.mono;
  sh.innerHTML = TABS.find(t => t[0] === U.tab)[3]();
  if (end) sh.scrollTop = sh.scrollHeight;
  $("#app").classList.toggle("busy", !!end || (U.tab === "progres" && (!!rev || U.view !== "home")));
}
function go(tab) {
  if (tab !== U.tab) { if (ear) { const e = ear; e.done = true; e.off?.(); ear = null; e.stop?.(); } hush(); rev = null; res = null; dr2 = null; if (U.tab === "progres" && U.view === "program") U.view = "home"; stream = ""; if (tab !== "parler") report = null; }
  U.tab = tab; keep(); orb("idle");
  $("#nav").innerHTML = TABS.map(([k, n, i]) => `<button data-a="tab" data-v="${k}" ${k === tab ? 'aria-current="page"' : ""}>${IC[i]}${n}</button>`).join("");
  head(); draw(); comp(); cap(HELLO[tab]()); if (!(tab === "parler" && U.conv)) $("#sheet").scrollTop = 0;
}
function settings() {
  const p = P(), sel = (id, l, o, v) => `<label for="${id}">${l}<select id="${id}">${o.map(([a, b]) => `<option value="${a}" ${String(v) === String(a) ? "selected" : ""}>${b}</option>`).join("")}</select></label>`;
  $("#dbody").innerHTML = sel("level", "Ton niveau", LEVELS.map(([k, n]) => [k, `${k}, ${n.toLowerCase()}`]), p.level) + sel("goal", "Phrases par jour", [5,10,20,30,50].map(n => [n, n + " phrases"]), p.goal) + sel("accent", "Accent reconnu par le micro du navigateur", [["en-US","Américain"],["en-GB","Britannique"],["en-AU","Australien"]], p.accent) + sel("rate", "Vitesse de la voix", [[.75,"Lente"],[.9,"Posée"],[1,"Normale"],[1.2,"Rapide"]], p.rate) +
   `<label class="ck"><input type="checkbox" id="voice" ${p.voice ? "checked" : ""}>Lire les réponses à voix haute</label><label class="ck"><input type="checkbox" id="live" ${p.live ? "checked" : ""}>Corriger après chaque phrase</label><p class="mu">Sans correction immédiate, tes erreurs vont directement dans tes cartes.</p><h3 style="margin-top:18px">Sauvegarde</h3><p class="mu">Ta progression reste sur cet appareil. Copie-la pour la reprendre ailleurs.</p><textarea class="w" id="bk" style="min-height:64px;margin-top:8px" aria-label="Sauvegarde" placeholder="Colle ici une sauvegarde"></textarea><div class="row" style="margin-top:8px"><button class="btn q" data-a="bkcopy">Copier la mienne</button><button class="btn q" data-a="bkload">Restaurer</button></div><button class="btn" data-a="close" style="margin-top:16px;width:100%">Terminé</button>`;
  $("#dlg").showModal();
}
const save = o => put("profile", "main", { ...P(), ...o });
const A = {
  tab(v) { if (v === "progres" && U.tab === "progres") { U.view = "home"; rev = null; } go(v); },
  home() { hush(); U.view = "home"; dr2 = null; go("progres"); }, program() { U.view = "program"; U.plv = P().level; go("progres"); }, plv(v) { U.plv = v; draw(); }, unit(v) { const [l, i] = v.split("-"); openUnit(unit(l, +i)); },
  test() { testStart(); U.view = "test"; go("progres"); cap(tCap()); }, tpick(v) { const d = U.test.rd.d[U.test.rd.i]; testMark(d.options[v] === d.good); }, testskip:() => testMark(false),
  prep() { plan(true); draw(); $("#sheet").scrollTop = 0; }, lesson:openLesson, step:v => step(+v), lesex:v => say(L().examples[v].en),
  wplay() { const w = L().words[U.les.wi]; say(w.en); }, wnext() { dr2 = null; if (U.les.wi + 1 < L().words.length) { U.les.wi++; keep(); draw(); cap(stepCap()); A.wplay(); } else step(2); },
  dpick(v) { if (dr2) return; const d = L().drills[U.les.i]; dr2 = { pick:+v }; drillMark(d.options[v] === d.good); }, dshow() { dr2 = { ask:true }; draw(); comp(); cap("L'avais-tu en tête ?"); }, dok:() => drillMark(true), dko:() => drillMark(false),
  dplay() { const d = L().drills[U.les.i]; say(d.t === "choice" ? d.q.replace(/_+/, d.good.replace(/^Ø.*/, "")) : d.en); }, dnextd() { dr2 = null; if (U.les.i + 1 < L().drills.length) { U.les.i++; keep(); draw(); comp(); cap(stepCap()); $("#sheet").scrollTop = 0; } else step(3); },
  mission() { start({ ...mission(), lesson:U.les.id }); U.view = "home"; },
  mono() { hush(); const o = MONO.filter(t => t !== U.mono?.t); U.mono = { t:o[Math.random() * o.length | 0] }; report = null; go("parler"); cap("Touche la bille et parle une minute"); }, monostop() { U.mono = null; go("parler"); }, settings, close:() => $("#dlg").close(),
  level:v => { save({ level:v }); head(); draw(); },
  orb() {
    if (orbState === "listening") return ear?.stop?.();
    if (orbState === "speaking") { hush(); if (U.tab === "ecouter") return; if (!(U.tab === "parler" && U.conv) && !(U.tab === "progres" && U.view === "test")) return; }
    if (U.tab === "ecouter") return playEar();
    if (U.tab === "parler" && !U.conv && !U.mono) return start(SCENES[0]);
    if (U.tab === "progres" && !rev && (U.view === "test" || U.view === "lesson")) { if ($("#comp").hidden) return U.view === "lesson" && dr2 ? cap("Touche Continuer pour la suite") : null; }
    else if (U.tab === "progres") { if (!rev) return U.view === "program" ? null : due().length ? nextCard() : go("parler"); if (rev.open) return cap("Juge ta réponse pour passer à la suite"); }
    hear();
  },
  scene:v => start(SCENES.find(s => s.id === v)), newconv() { report = null; go("parler"); }, finish, hint() { U.conv.turns[U.conv.turns.length - 1].help = 1; keep(); draw(); }, model1:v => say(U.conv.s[U.conv.turns[v].i].model),
  bkcopy() { const j = JSON.stringify(S); $("#bk").value = j; $("#bk").select(); navigator.clipboard?.writeText(j).catch(() => {}); },
  bkload() { try { const d = JSON.parse($("#bk").value); if (!d.profile?.main) throw 0; for (const k in S) for (const id in d[k] || {}) put(k, id, d[k][id]); $("#dlg").close(); cap("Progression restaurée"); } catch { $("#bk").value = ""; $("#bk").placeholder = "Sauvegarde illisible"; } },
  replay:v => say(U.conv.s[U.conv.turns[v].i].say), slow:v => say(U.conv.s[U.conv.turns[v].i].say, .7),
  trad(v) { U.conv.turns[v].fr = 1; keep(); const y = $("#sheet").scrollTop; draw(); $("#sheet").scrollTop = y; },
  sound(v) { U.sound = v; U.pi = 0; res = null; keep(); hush(); draw(); cap(HELLO.prononcer()); }, next() { U.pi++; res = null; keep(); draw(); cap(HELLO.prononcer()); say(phrase()); },
  model:() => say(phrase()), modelslow:() => say(phrase(), .7), word:(_, b) => say(b.dataset.w.replace(/[^\w'’-]/g, ""), .8),
  lm(v) { U.lm = v; dr = null; keep(); hush(); draw(); cap(HELLO.ecouter()); }, earslow:() => playEar(true), dnext() { U.di++; dr = null; keep(); draw(); say(dict()); },
  pick(v) { if (pr.pick !== null) return; pr.pick = +v; pscore[1]++; if (pr.pick === pr.a) pscore[0]++; stat("listen"); draw(); cap(pr.pick === pr.a ? "Bien entendu" : `C'était « ${pr.p[pr.a]} »`); }, both:() => say([{ text:pr.p[0] + "." }, { text:pr.p[1] + "." }], .8),
  mkdlg:makeDlg, ans(v) { const [i, j] = v.split("-").map(Number); if (i in dlgPick) return; dlgPick[i] = j; stat("listen"); const y = $("#sheet").scrollTop; draw(); $("#sheet").scrollTop = y; },
  topic(v) { U.topic = v; keep(); draw(); $("#draft").focus(); }, correct, clear() { U.draft = ""; U.wr = null; keep(); draw(); },
  readm:() => say(U.wr.model), readw:() => say(U.wr.corrected.slice(0, 1900)), sayw() { U.extra.perso = (U.wr.corrected.match(/[^.!?\n]+[.!?]*/g) || []).map(s => s.trim()).filter(s => s.split(" ").length > 1); U.sound = U.extra.perso.length ? "perso" : "th"; U.pi = 0; go("prononcer"); },
  review:nextCard, reveal() { rev.open = true; draw(); comp(); cap("Tu l'avais ?"); say(rev.c.en); }, known:() => rate(true), again:() => rate(false), revplay:() => say(rev.c.en), revstop() { rev = null; go("progres"); }, revdel() { put("cards", rev.id, null); nextCard(); }
};
document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b) A[b.dataset.a](b.dataset.v, b); });
document.addEventListener("submit", e => {
  e.preventDefault(); const f = e.target;
  if (f.id === "comp") { const t = $("#typed"), v = t.value.trim(); if (v) { t.value = ""; hush(); spoken(v); } }
  if (f.dataset.f === "dict") { const v = $("#dictin").value.trim(); if (!v) return cap("Écoute la phrase, puis écris-la"); dr = { ...compare(dict(), v), said:v }; stat("listen"); draw(); cap(dr.score === 100 ? "Tout y est" : "Regarde les mots soulignés"); }
});
document.addEventListener("keydown", e => { if (e.target.id === "typed" && e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("#comp").requestSubmit(); } });
document.addEventListener("input", e => { if (e.target.id === "draft") { U.draft = e.target.value; keep(); $("#wc").textContent = (U.draft.trim() ? U.draft.trim().split(/\s+/).length : 0) + " mots"; } });
$("#dlg").addEventListener("close", () => { U.di = 0; dr = null; go(U.tab); });
$("#dlg").addEventListener("change", e => { const t = e.target; if (t.id !== "bk") save({ [t.id]: t.type === "checkbox" ? t.checked : ["goal","rate"].includes(t.id) ? +t.value : t.value }); head(); });

let lastDay = day();
function boot(d) {
  if (d?.ui) U = { ...U, ...d.ui };
  if (!TABS.some(t => t[0] === U.tab)) U.tab = "parler";
  if (U.view === "test" && !U.test?.rd) U.view = "home"; go(U.tab); if (d?.typed) $("#typed").value = d.typed;
  cloud();
  document.addEventListener("visibilitychange", () => { if (!document.hidden && lastDay !== day()) { lastDay = day(); head(); if (U.tab === "progres" && U.view === "home" && !rev) draw(); } });
}
if ("serviceWorker" in navigator && !window.claude && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
window.claude?.hot?.snapshot?.(() => ({ ui:U, typed:$("#typed").value }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}
