const App = (() => {
const $ = s => document.querySelector(s), {N, commit} = Store;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const I = {
  x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', spark: '<circle cx="6" cy="7" r="2.5"/><circle cx="18" cy="7" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8.5 7h7M7.2 9.2l3.6 6.6M16.800 9.2l-3.600 6.600"/>',
  down: '<path d="M12 4v11M7.500 11l4.500 4.500L16.500 11M5 20h14"/>', fit: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  link: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M8.200 15.800l7.600-7.600"/>', folder: '<path d="M3 7a2 2 0 012-2h4l2 2.500h8a2 2 0 012 2V17a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
  play: '<path d="M8 5.500v13l10.500-6.500z"/>', chev: '<path d="M9 6l6 6-6 6"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13"/>',
  quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.300a2.600 2.600 0 115 .9c0 1.700-2.500 2-2.500 3.600M12 17h.01"/>', cap: '<path d="M2 9l10-5 10 5-10 5zM6 11.500V16c3 2.700 9 2.700 12 0v-4.500"/>', out: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
  project: '<path d="M6 21V4h12l-2.500 4L18 12H6"/>', subject: '<path d="M4 5.500A2.500 2.500 0 016.500 3H20v15H6.500A2.500 2.500 0 004 20.500zM4 20.500A2.500 2.500 0 006.500 21H20"/>', note: '<path d="M6 3h8l4 4v14H6zM9 12h6M9 16h6"/>', file: '<path d="M19 11l-7.500 7.500a4.500 4.500 0 01-6.400-6.400L13 4.300a3 3 0 014.200 4.200L9.600 16a1.500 1.500 0 01-2.100-2.100L14 7.500"/>', target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.500"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const icons = root => root.querySelectorAll('[data-i]').forEach(e => { if (!e.firstElementChild) e.innerHTML = ic(e.dataset.i); });
const COLORS = [['Rouge', '#ff5252'], ['Orange', '#ff9447'], ['Jaune', '#ffca28'], ['Vert', '#3ad353'], ['Bleu', '#45b0ff'], ['Violet', '#9673ff'], ['Rose', '#ff70b5'], ['Blanc', '#e6e6e6']];
const KIND = {subject: 'Matière', project: 'Projet', folder: 'Dossier', note: 'Note', file: 'Fichier'};
const boxy = k => k === 'subject' || k === 'project' || k === 'folder', roots = k => k === 'subject' || k === 'project';
const isBox = n => n && boxy(n.kind);
const hex = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : null;
const pref = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('cdn-' + k)); localStorage.setItem('cdn-' + k, JSON.stringify(v)); } catch { return null; } };
const shut = new Set(pref('shut') || []);
let sel = null, mode = 'read', rings = pref('rings') ?? true, linking = false, linkFrom = null;

/* ---------- Lecture des données ---------- */
const clean = s => String(s).replace(/[\[\]|#^\\/:]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 140);
const norm = s => s.normalize('NFC').toLowerCase().trim();
const LINK = /\[\[([^\[\]|#]+)(#[^\[\]|]*)?(\|[^\[\]]*)?\]\]/g;
const byName = (a, b) => (isBox(b) - isBox(a)) || a.title.localeCompare(b.title, 'fr', {numeric: true});
const kids = id => [...N.values()].filter(n => (N.has(n.parent) ? n.parent : null) === id).sort(byName);
function colorOf(n) { for (let i = 0; n && i < 40; i++, n = N.get(n.parent)) if (hex(n.color)) return n.color; return '#a8a8a8'; }
function under(id) { const out = new Set([id]); for (const x of out) for (const n of N.values()) if (n.parent === x) out.add(n.id); return out; }
function trail(n) { const t = []; for (let p = N.get(n.parent), i = 0; p && i < 40; p = N.get(p.parent), i++) t.unshift(p.title); return t; }
function titles() { const m = new Map(); for (const n of N.values()) { const k = norm(n.title); if (!m.has(k) || isBox(m.get(k))) m.set(k, n); } return m; }
const find = (m, raw) => { const k = norm(raw); return m.get(k) || m.get(k.split('/').pop()) || m.get(k.replace(/\.md$/, '').split('/').pop()); };
let edges = [];
function readLinks() {
  const m = titles(), seen = new Set(); edges = [];
  for (const n of N.values()) for (const x of (n.body || '').matchAll(LINK)) {
    const t = find(m, x[1]); if (!t || t.id === n.id || seen.has(n.id + t.id)) continue;
    seen.add(n.id + t.id); edges.push({a: n.id, b: t.id});
  }
}
function unique(title, id, parent, box) {
  const base = clean(title) || 'Sans titre'; let t = base;
  const taken = new Set([...N.values()].filter(n => n.id !== id && (box ? isBox(n) && (n.parent || null) === (parent || null) : !isBox(n))).map(n => norm(n.title)));
  const m = base.match(/^(.*?)(\.[a-z0-9]{1,5})?$/i);
  for (let i = 2; taken.has(norm(t)); i++) t = `${m[1]} ${i}${m[2] || ''}`;
  return t;
}
const patch = (id, o) => [id, {...N.get(id), ...o, updated: Date.now()}];

/* ---------- Affichage général ---------- */
let queued = 0;
function refresh() { cancelAnimationFrame(queued); queued = requestAnimationFrame(render); }
function render() {
  readLinks();
  const items = [...N.values()].filter(n => rings || !isBox(n)).sort((a, b) => (a.created || 0) - (b.created || 0));
  const und = new Map(); for (const e of edges) und.set([e.a, e.b].sort().join(), e);
  const ed = [...und.values()];
  if (rings) for (const n of N.values()) if (N.has(n.parent)) ed.push({a: n.parent, b: n.id, box: true});
  Graph.sync(items.map(n => ({id: n.id, title: n.title, color: colorOf(n), box: isBox(n), main: n.kind === 'subject' || n.kind === 'project', parent: n.parent})), ed);
  $('#empty').hidden = !Store.ready || N.size > 0;
  tree(); badge();
  if (sel && !N.has(sel)) open(null); else if (sel) panel();
}
function tree() {
  const el = $('#tree'), top = el.scrollTop, act = document.activeElement?.closest?.('#tree button')?.dataset;
  const li = n => {
    const box = isBox(n), k = box ? kids(n.id) : [];
    return `<li class="${shut.has(n.id) ? 'shut' : ''}"><div class="row ${box ? 'box' : ''} ${n.id === sel ? 'on' : ''}" draggable="true" data-id="${esc(n.id)}">
      ${box ? `<button class="tw" data-tw="${esc(n.id)}" aria-expanded="${!shut.has(n.id)}" aria-label="Déplier ${esc(n.title)}">${ic('chev')}</button>` : ''}
      <button class="nm ${box ? '' : 'leaf'}" data-open="${esc(n.id)}" title="${esc(n.title)}"><i class="dot ${box ? 'ring' : ''}" style="--c:${colorOf(n)}"></i><span>${esc(n.title)}</span></button></div>
      ${k.length ? `<div class="kids"><ul>${k.map(li).join('')}</ul></div>` : ''}</li>`;
  };
  el.innerHTML = `<ul>${kids(null).map(li).join('')}</ul>`; el.scrollTop = top;
  if (act) el.querySelector(act.tw ? `[data-tw="${CSS.escape(act.tw)}"]` : `[data-open="${CSS.escape(act.open || '')}"]`)?.focus();
}
$('#tree').onclick = e => {
  const t = e.target.closest('[data-tw]'), o = e.target.closest('[data-open]');
  if (t) { const id = t.dataset.tw; shut.has(id) ? shut.delete(id) : shut.add(id); pref('shut', [...shut]); t.closest('li').classList.toggle('shut'); t.setAttribute('aria-expanded', !shut.has(id)); }
  if (o) { open(o.dataset.open, true); $('#side').classList.remove('on'); }
};
let held = null;
const T = $('#tree'), rowOf = e => e.target.closest?.('.row');
T.ondragstart = e => { held = rowOf(e)?.dataset.id; e.dataTransfer.setData('text/plain', held || ''); e.dataTransfer.effectAllowed = 'move'; };
T.ondragend = () => { held = null; over(null); };
const over = r => T.querySelectorAll('.over').forEach(x => x.classList.remove('over')) || r?.classList.add('over');
T.ondragover = e => { if (!held) return; const r = rowOf(e), n = N.get(r?.dataset.id); if (!r || isBox(n)) { e.preventDefault(); over(r); } else over(null); };
T.ondrop = e => { if (!held) return; e.preventDefault(); e.stopPropagation(); move(held, rowOf(e)?.dataset.id || null); held = null; over(null); };

/* ---------- Actions ---------- */
let tt;
function toast(msg, act, fn) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button>${esc(act)}</button>` : ''}`;
  if (act) t.querySelector('button').onclick = () => { t.classList.remove('on'); fn(); };
  t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), act ? 7000 : 4500);
}
const undo = () => { flush(); if (Store.undo()) toast("C'est annulé"); };
function move(id, parent) {
  const n = N.get(id); if (!n || id === parent || (n.parent || null) === parent) return;
  if (parent && under(id).has(parent)) return toast('Un dossier ne peut pas aller dans lui-même');
  flush();
  commit([patch(id, {parent, ...(isBox(n) ? {title: unique(n.title, id, parent, true)} : {})})]);
  toast(`« ${n.title} » rangé dans ${parent ? '« ' + N.get(parent).title + ' »' : 'la racine'}`, 'Annuler', undo);
}
const linked = (a, b) => edges.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a));
const withLink = (body, title) => (body ? body.trimEnd() + '\n' : '') + `[[${title}]]`;
function join(a, b) {
  if (a === b || !N.has(a) || !N.has(b)) return;
  if (linked(a, b)) return toast('Ces deux éléments sont déjà reliés');
  flush(); commit([patch(a, {body: withLink(N.get(a).body, N.get(b).title)})]);
  toast(`Lien créé : « ${N.get(a).title} » et « ${N.get(b).title} »`, 'Annuler', undo);
}
function rename(id, raw) {
  const n = N.get(id), old = n.title, t = unique(raw, id, n.parent, isBox(n));
  if (!clean(raw) || t === old) return;
  const list = [patch(id, {title: t})], m = titles();
  for (const o of N.values()) {
    const src = o.id === id ? list[0][1].body : o.body; if (!src) continue;
    const body = src.replace(LINK, (all, name, h = '', al = '') => find(m, name)?.id === id ? `[[${t}${h}${al}]]` : all);
    if (body !== src) o.id === id ? list[0][1].body = body : list.push(patch(o.id, {body}));
  }
  commit(list);
}
function remove(id) {
  flush(); const n = N.get(id), all = [...under(id)], inside = all.length - 1;
  const files = l => l.filter(i => N.get(i).asset), go = (list, l) => {
    const f = files(l).map(i => N.get(i).asset.id);
    commit(list); f.forEach(Store.drop); if (f.length) Store.forget(); $('#dlg').close(); open(null);
    toast(`« ${n.title} » supprimé`, f.length ? null : 'Annuler', undo);
  };
  const one = () => go([[id, null], ...kids(id).map(k => patch(k.id, {parent: n.parent || null}))], [id]);
  if (!inside && !n.asset) return one();
  dialog(`<h2>Supprimer « ${esc(n.title)} » ?</h2><p class="mute">${inside ? `Il contient ${inside} élément${inside > 1 ? 's' : ''}. ` : ''}${files(all).length ? 'Les fichiers supprimés sont effacés pour de bon.' : ''}</p>
    <div class="end"><button type="button" data-close>Garder</button>${inside ? '<button type="button" id="dKeep">Supprimer, garder le contenu</button>' : ''}<button type="button" class="danger" id="dAll">${inside ? 'Tout supprimer' : 'Supprimer'}</button></div>`);
  if (inside) $('#dKeep').onclick = one;
  $('#dAll').onclick = () => go(all.map(i => [i, null]), all);
}

/* ---------- Note ouverte ---------- */
let timer = 0, built = null, has;
function flush() {
  clearTimeout(timer); timer = 0;
  const b = $('#nBody'), n = N.get(built);
  if (b && n && b.dataset.dirty) { delete b.dataset.dirty; if (b.value !== (n.body || '')) commit([patch(n.id, {body: b.value})], {keep: false}); }
}
function open(id, show) {
  if (id !== sel) { const t = $('#nTitle'); if (t && N.has(built) && t.value !== N.get(built).title) rename(built, t.value); flush(); mode = N.get(id)?.body ? 'read' : 'write'; }
  sel = id; const n = N.get(id), p = $('#panel');
  Graph.select(id); Graph.focus(isBox(n) ? under(id) : null);
  p.classList.toggle('on', !!n); p.inert = !n;
  const w = innerWidth; Graph.inset(n && w <= 1080 && w > 620 ? 390 : 0, n && w <= 620 ? innerHeight * .58 : 0);
  if (n) { if (show || w <= 620) Graph.reveal(id); panel(true); p.scrollTop = 0; } else built = null;
  T.querySelectorAll('.row').forEach(r => r.classList.toggle('on', r.dataset.id === id));
  T.querySelector('.row.on')?.scrollIntoView({block: 'nearest'});
}
const places = (cur, skip = new Set()) => {
  const out = [`<option value="">Racine</option>`], go = (p, d) => kids(p).filter(isBox).forEach(n => { if (skip.has(n.id)) return; out.push(`<option value="${esc(n.id)}" ${n.id === cur ? 'selected' : ''}>${'\u2003'.repeat(d)}${esc(n.title)}</option>`); go(n.id, d + 1); });
  go(null, 0); return out.join('');
};
const chip = n => `<button data-open="${esc(n.id)}"><i class="dot ${isBox(n) ? 'ring' : ''}" style="--c:${colorOf(n)}"></i>${esc(n.title)}</button>`;
const swatches = (cur, auto) => `<div class="sw" role="group" aria-label="Couleur">${COLORS.map(([l, c]) => `<button type="button" data-color="${c}" aria-label="${l}" title="${l}" aria-pressed="${c === cur}" style="--c:${c}"></button>`).join('')}${auto && cur ? '<button type="button" data-color="" style="width:auto;padding:0 8px" class="auto">Auto</button>' : ''}</div>`;
const kb = s => s > 1e6 ? (s / 1e6).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(s / 1e3)) + ' Ko';
function panel(force) {
  const n = N.get(sel), p = $('#panel'); if (!n) return;
  if (built !== n.id || force || (has !== n.asset?.id && !$('#nBody')?.dataset.dirty)) {
    built = n.id; const box = isBox(n), a = n.asset, mo = n.moodle;
    p.innerHTML = `<div class="top"><p id="nPath"></p><button class="ic" id="nLink" aria-label="Relier à autre chose" title="Relier à autre chose">${ic('link')}</button><button class="ic" id="nSee" aria-label="Voir dans le cerveau" title="Voir dans le cerveau">${ic('target')}</button><button class="ic danger" id="nDel" aria-label="Supprimer" title="Supprimer">${ic('trash')}</button><button class="ic" id="nX" aria-label="Fermer" title="Fermer">${ic('x')}</button></div>
      <textarea id="nTitle" rows="1" aria-label="Titre" maxlength="140"></textarea>
      ${a ? (/^image\//.test(a.type) ? `<img class="prev" id="nImg" alt="">` : '') + `<a class="btn" id="nFile" target="_blank" rel="noopener">Ouvrir le fichier (${kb(a.size)})</a>` : ''}
      ${mo ? `${mo.gone ? '<p class="mute">Cet élément n\'est plus sur Moodle. Ta copie reste ici.</p>' : /^https:\/\//.test(mo.url || '') ? `<a class="btn" href="${esc(mo.url)}" target="_blank" rel="noopener">${mo.type === 'url' ? 'Ouvrir le lien' : 'Ouvrir sur Moodle'}</a>` : ''}` : ''}
      <button class="main" id="nQuiz">${ic('quiz')}${box ? 'Faire un quiz' : 'Faire un quiz là-dessus'}</button>
      ${box ? `<button id="nAdd">${ic('plus')}Ajouter dedans</button>` : ''}
      ${mo?.text ? `<div class="sec"><h3>Sur Moodle</h3><div class="md" id="nMoo"></div></div>` : ''}
      <div class="tabs"><button data-mode="read">Lire</button><button data-mode="write">Écrire</button></div>
      <div class="write"><textarea id="nBody" aria-label="Contenu" placeholder="Écris ici. Tape [[ pour relier une autre note."></textarea><div id="ac" hidden></div></div><div class="md" id="nMd"></div>
      <div class="sec" id="nRel"></div>
      <label>Rangé dans<select id="nPlace"></select></label><div class="sec"><h3>Couleur</h3><div id="nCol"></div></div>`;
    const t = $('#nTitle'), b = $('#nBody'), id = n.id; $('#nQuiz').onclick = () => { flush(); Quiz.setup(id); };
    if (mo?.text) $('#nMoo').innerHTML = md(mo.text); has = a?.id;
    if (a) Store.url(a.id).then(u => { if (built !== id || !$('#nFile')) return; if (u) { $('#nFile').href = u; if ($('#nImg')) $('#nImg').src = u; } else $('#nFile').textContent = 'Fichier lisible en ligne seulement'; });
    b.value = n.body || '';
    t.onchange = () => { rename(id, t.value); t.value = N.get(id)?.title || ''; };
    t.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); t.blur(); if (mode === 'write') b.focus(); } };
    b.oninput = () => { b.dataset.dirty = 1; clearTimeout(timer); timer = setTimeout(flush, 600); suggest(); };
    b.onblur = () => { flush(); setTimeout(() => { const a = $('#ac'); if (a && document.activeElement !== b) a.hidden = true; }, 200); };
    b.onkeydown = acKeys;
    $('#nX').onclick = () => open(null); $('#nSee').onclick = () => Graph.reveal(id); $('#nDel').onclick = () => remove(id);
    $('#nLink').onclick = () => setLinking(true, id); if (box) $('#nAdd').onclick = () => adder('note', id);
    $('#nPlace').onchange = e => move(id, e.target.value || null);
  }
  const t = $('#nTitle'), b = $('#nBody');
  if (document.activeElement !== t) t.value = n.title;
  if (!b.dataset.dirty && b.value !== (n.body || '')) b.value = n.body || '';
  $('#nPath').textContent = [KIND[n.kind] || 'Note', ...trail(n).slice(-2)].join(' · ');
  p.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x.dataset.mode === mode));
  $('.write').hidden = mode !== 'write'; $('#nMd').hidden = mode !== 'read';
  if (mode === 'read') $('#nMd').innerHTML = n.body ? md(n.body) : '<p class="mute">Rien d\'écrit pour l\'instant.</p>';
  const outs = edges.filter(e => e.a === n.id).map(e => N.get(e.b)), ins = edges.filter(e => e.b === n.id && !outs.includes(N.get(e.a))).map(e => N.get(e.a)), k = isBox(n) ? kids(n.id) : [];
  const rel = (isBox(n) ? `<h3>Contenu (${k.length})</h3><div class="chips">${k.map(chip).join('') || '<p class="mute">Ce dossier est vide.</p>'}</div>` : '')
    + (outs.length ? `<h3>Mène à</h3><div class="chips">${outs.map(chip).join('')}</div>` : '') + (ins.length ? `<h3>Citée par</h3><div class="chips">${ins.map(chip).join('')}</div>` : '')
    + (!outs.length && !ins.length ? '<p class="mute">Aucun lien. Utilise le bouton Relier, ou tape [[ dans le texte.</p>' : '');
  if ($('#nRel')._h !== rel) { $('#nRel').innerHTML = rel; $('#nRel')._h = rel; }
  $('#nPlace').innerHTML = places(n.parent, under(n.id)); $('#nCol').innerHTML = swatches(n.color, true);
}
$('#panel').addEventListener('click', e => {
  const q = s => e.target.closest(s); let x;
  if (x = q('[data-open]')) open(x.dataset.open, true);
  else if (x = q('[data-mode]')) { flush(); mode = x.dataset.mode; panel(); if (mode === 'write') $('#nBody').focus(); }
  else if (x = q('[data-color]')) { flush(); commit([patch(sel, {color: x.dataset.color || null})]); }
  else if (x = q('[data-new]')) { const n = N.get(sel); create({kind: 'note', title: x.dataset.new, parent: isBox(n) ? n.id : n.parent || null}); }
});

// Markdown vers HTML : tout est échappé d'abord.
function md(src) {
  const m = titles(), keep = [], hold = h => `\u0001${keep.push(h) - 1}\u0001`;
  const inl = s => esc(s.replace(/\u0001/g, '').replace(/`([^`]+)`/g, (_, c) => hold(`<code>${esc(c)}</code>`))
    .replace(/!?\[\[([^\[\]|#]+)(#[^\[\]|]*)?(?:\|([^\[\]]*))?\]\]/g, (_, t, h, al) => { const n = find(m, t); return hold(n ? `<button class="wl" data-open="${esc(n.id)}">${esc(al || t)}</button>` : `<button class="wl ghost" data-new="${esc(t)}" title="Créer cette note">${esc(al || t)}</button>`); }))
    .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, (_, t, u) => hold(`<a href="${u}" target="_blank" rel="noopener">${t}</a>`))
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>').replace(/==(.+?)==/g, '<mark>$1</mark>').replace(/~~(.+?)~~/g, '<s>$1</s>');
  let out = '', para = [], list = null, items = [], code = null;
  const end = () => { if (para.length) out += `<p>${para.map(inl).join('<br>')}</p>`; if (items.length) out += `<${list}>${items.join('')}</${list}>`; para = []; items = []; list = null; };
  for (const l of src.replace(/^---\n[\s\S]*?\n---\n?/, '').split(/\r?\n/)) {
    let x;
    if (/^\s*```/.test(l)) { if (code) { out += `<pre>${esc(code.join('\n'))}</pre>`; code = null; } else { end(); code = []; } continue; }
    if (code) { code.push(l); continue; }
    if (!l.trim()) { end(); continue; }
    if (x = l.match(/^(#{1,6})\s+(.*)/)) { end(); const h = Math.min(x[1].length, 3); out += `<h${h}>${inl(x[2])}</h${h}>`; }
    else if (/^(-{3,}|\*{3,})$/.test(l.trim())) { end(); out += '<hr>'; }
    else if (x = l.match(/^>\s?(.*)/)) { end(); out += `<blockquote>${inl(x[1])}</blockquote>`; }
    else if (x = l.match(/^\s*([-*+]|\d+[.)])\s+(\[[ xX]\]\s)?(.*)/)) { const k = /\d/.test(x[1]) ? 'ol' : 'ul'; if (list !== k) end(); list = k; items.push(`<li>${x[2] ? (/x/i.test(x[2]) ? '☑ ' : '☐ ') : ''}${inl(x[3])}</li>`); }
    else { if (list) end(); para.push(l); }
  }
  if (code) out += `<pre>${esc(code.join('\n'))}</pre>`; end();
  return out.replace(/\u0001(\d+)\u0001/g, (_, i) => keep[i]);
}

// Complétion après [[
let acI = 0;
function suggest() {
  const b = $('#nBody'), a = $('#ac'), m = b.value.slice(0, b.selectionStart).match(/\[\[([^\[\]\n|]*)$/);
  if (!m) return a.hidden = true;
  const q = flat(m[1]), hit = [...N.values()].filter(n => n.id !== sel && flat(n.title).includes(q)).sort((x, y) => flat(x.title).indexOf(q) - flat(y.title).indexOf(q)).slice(0, 6);
  acI = 0; a.hidden = !hit.length;
  a.innerHTML = hit.map((n, i) => `<button type="button" class="${i ? '' : 'on'}" data-t="${esc(n.title)}"><i class="dot" style="--c:${colorOf(n)}"></i>${esc(n.title)}</button>`).join('');
  a.onpointerdown = e => { const x = e.target.closest('button'); if (x) { e.preventDefault(); take(x.dataset.t); } };
}
function take(t) {
  const b = $('#nBody'), p = b.selectionStart, s = b.value.slice(0, p).replace(/\[\[[^\[\]\n|]*$/, `[[${t}]]`), rest = b.value.slice(p).replace(/^\]\]/, '');
  b.value = s + rest; b.selectionStart = b.selectionEnd = s.length; b.dataset.dirty = 1; $('#ac').hidden = true; flush();
}
function acKeys(e) {
  const a = $('#ac'); if (a.hidden) return; const l = [...a.children];
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[acI].classList.remove('on'); acI = (acI + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length; l[acI].classList.add('on'); }
  else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); take(l[acI].dataset.t); }
  else if (e.key === 'Escape') { e.stopPropagation(); a.hidden = true; }
}

/* ---------- Ajouter ---------- */
function dialog(html) {
  const d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal();
  d.onclick = e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }; return d;
}
function create({kind, title, parent = null, color = null, body = ''}) {
  if (!Store.ready) return toast('Attends que tes notes soient chargées');
  flush(); const id = Store.id(), now = Date.now();
  commit([[id, {kind, title: unique(title, id, parent, boxy(kind)), parent, color, body, created: now, updated: now}]]);
  if (parent) shut.delete(parent); setTimeout(() => open(id, true), 60); return id;
}
function adder(kind = 'note', parent) {
  if (!Store.ready) return toast('Attends que tes notes soient chargées');
  const s = N.get(sel); parent ??= isBox(s) ? s.id : s?.parent || kids(null).find(isBox)?.id || null;
  let color = COLORS[kids(null).length % 7][1], name = '';
  const show = () => {
    const box = boxy(kind);
    dialog(`<form id="fAdd"><h2>Ajouter</h2>
      <div class="kinds">${Object.entries({subject: 'Matière', project: 'Projet', folder: 'Dossier', note: 'Note', file: 'Fichiers'}).map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === kind}">${ic(k)}${l}</button>`).join('')}</div>
      ${kind === 'file' ? '' : `<label>Nom<input id="aName" autocomplete="off" maxlength="140" placeholder="${{subject: 'Marketing, Droit, Statistiques…', project: 'Mémoire, Exposé, Boutique…', folder: 'Chapitres, Fiches, TD…', note: 'Titre de la note'}[kind]}"></label>`}
      ${roots(kind) ? '' : `<label>${kind === 'file' ? 'Les ranger' : 'Le ranger'} dans<select id="aPlace">${places(parent)}</select></label>`}
      ${box ? `<div class="sec"><p class="mute">Couleur des notes à l'intérieur</p>${swatches(color)}</div>` : ''}
      ${kind === 'file' ? `<div class="pair"><button type="button" id="aF">${ic('file')}Choisir des fichiers</button><button type="button" id="aD">${ic('folder')}Choisir un dossier</button></div><p class="mute">Les fichiers .md et .txt deviennent des notes, avec leurs liens [[ ]]. Un dossier garde son rangement : tu peux donner tout ton coffre Obsidian.</p>` : ''}
      <div class="end"><button type="button" data-close>Fermer</button>${kind === 'file' ? '' : '<button class="main">Ajouter</button>'}</div></form>`);
    const f = $('#fAdd'), nm = $('#aName');
    if (nm) { nm.value = name; nm.focus(); nm.oninput = () => { name = nm.value; nm.setCustomValidity(''); }; }
    if ($('#aPlace')) $('#aPlace').onchange = e => parent = e.target.value || null;
    f.onclick = e => { const k = e.target.closest('[data-k]'), c = e.target.closest('[data-color]'); if (k) { kind = k.dataset.k; show(); } if (c) { color = c.dataset.color; f.querySelectorAll('[data-color]').forEach(x => x.setAttribute('aria-pressed', x === c)); } };
    f.onsubmit = e => { e.preventDefault(); if (!nm) return; if (!clean(name)) { nm.setCustomValidity('Donne un nom'); return nm.reportValidity(); } $('#dlg').close(); create({kind, title: name, parent: roots(kind) ? null : parent, color: box ? color : null}); };
    if (kind === 'file') for (const [b, i] of [['#aF', '#pickFiles'], ['#aD', '#pickDir']]) $(b).onclick = () => { $(i).onchange = ev => { const l = [...ev.target.files].map(f => ({path: f.webkitRelativePath || f.name, file: f})); ev.target.value = ''; $('#dlg').close(); bring(l, parent); }; $(i).click(); };
  };
  show();
}

// Importer des fichiers en gardant leurs dossiers
async function bring(list, parent) {
  list = list.filter(x => !x.path.split('/').some(p => p.startsWith('.')));
  if (!list.length) return toast('Aucun fichier à ajouter');
  if (!Store.ready) return toast('Attends que tes notes soient chargées');
  flush(); const batch = [], bad = [], up = []; let same = 0, made = 0, now = Date.now();
  const all = () => [...N.values(), ...batch.map(b => b[1])], inIt = new Set([...N.values()].filter(n => !isBox(n)).map(n => norm(n.title)));
  const dir = parts => { let p = parent; for (const t of parts) { const c = clean(t); let f = all().find(n => isBox(n) && (n.parent || null) === p && norm(n.title) === norm(c)); if (!f) { f = {id: Store.id(), kind: p ? 'folder' : 'subject', title: c, parent: p, color: COLORS[(kids(null).length + batch.filter(b => isBox(b[1])).length) % 7][1], body: '', created: now++, updated: now}; batch.push([f.id, f]); } p = f.id; } return p; };
  const name = t => { let s = clean(t) || 'Sans titre', m = s.match(/^(.*?)(\.[a-z0-9]{1,5})?$/i), r = s; for (let i = 2; inIt.has(norm(r)); i++) r = `${m[1]} ${i}${m[2] || ''}`; inIt.add(norm(r)); return r; };
  for (const {path, file} of list) {
    const parts = path.split('/').filter(Boolean), base = parts.pop(), text = /\.(md|markdown|txt)$/i.test(base), t = text ? base.replace(/\.[^.]+$/, '') : base, p = dir(parts);
    if (all().some(n => !isBox(n) && (n.parent || null) === p && norm(n.title) === norm(clean(t)))) { same++; continue; }
    if (!text) { up.push({file, t, p}); continue; }
    if (file.size > 230000) { bad.push(`${base} : texte trop long pour une seule note`); continue; }
    const id = Store.id(); batch.push([id, {id, kind: 'note', title: name(t), parent: p, color: null, body: await file.text(), created: now++, updated: now}]); made++;
  }
  if (batch.length) commit(batch);
  if (up.length && !Store.canUpload) bad.push(`${up.length} fichier${up.length > 1 ? 's' : ''} : le stockage de fichiers n'est pas disponible ici`);
  else for (const [i, u] of up.entries()) {
    toast(`Envoi ${i + 1} sur ${up.length} : ${u.t}`);
    try { const a = await Store.upload(u.file), id = Store.id(), at = Date.now(); commit([[id, {kind: 'file', title: name(u.t), parent: u.p, color: null, body: '', asset: {id: a.id, size: a.sizeBytes, type: a.contentType}, created: at, updated: at}]], {keep: false}); made++; }
    catch (e) { bad.push(`${u.t} : ${e?.message || 'envoi impossible'}`); }
  }
  Graph.fit();
  const msg = `${made} élément${made > 1 ? 's' : ''} ajouté${made > 1 ? 's' : ''}${same ? `, ${same} déjà présent${same > 1 ? 's' : ''} et laissé${same > 1 ? 's' : ''} tel quel` : ''}`;
  if (bad.length) dialog(`<h2>${esc(msg)}</h2><p>Ces fichiers n'ont pas pu être ajoutés :</p><ul class="list">${bad.map(b => `<li><p>${esc(b)}</p></li>`).join('')}</ul><div class="end" style="margin-top:16px"><button data-close>Compris</button></div>`);
  else toast(msg);
}
let depth = 0; const hasFiles = e => e.dataTransfer?.types.includes('Files');
const target = () => { const s = N.get(sel); return isBox(s) ? s.id : s?.parent || null; };
addEventListener('dragenter', e => { if (!hasFiles(e)) return; depth++; $('#drop').classList.add('on'); $('#drop p').textContent = target() ? `Dépose pour ranger dans « ${N.get(target())?.title} »` : 'Dépose tes fichiers ou un dossier entier'; });
addEventListener('dragleave', e => { if (hasFiles(e) && --depth <= 0) { depth = 0; $('#drop').classList.remove('on'); } });
addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
addEventListener('drop', async e => {
  if (!hasFiles(e)) return; e.preventDefault(); depth = 0; $('#drop').classList.remove('on');
  const plain = [...e.dataTransfer.files], ent = [...e.dataTransfer.items].map(i => i.webkitGetAsEntry?.()).filter(Boolean), out = [], p = target();
  const walk = async (x, pre) => {
    if (x.isFile) return new Promise(r => x.file(f => { out.push({path: pre + f.name, file: f}); r(); }, r));
    const rd = x.createReader(); for (;;) { const l = await new Promise((r, j) => rd.readEntries(r, j)); if (!l.length) break; for (const y of l) await walk(y, pre + x.name + '/'); }
  };
  try { if (ent.length) for (const x of ent) await walk(x, ''); else out.push(...plain.map(f => ({path: f.name, file: f}))); } catch { return toast('Ce dossier est illisible'); }
  bring(out, p);
});

/* ---------- Chercher ---------- */
const flat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function search() {
  flush(); const d = dialog(`<div class="sec"><label>Chercher<input id="q" type="search" autocomplete="off" placeholder="Un titre ou un mot"></label><div class="hits" id="hits"></div></div>`), q = $('#q'); let i = 0;
  const show = () => {
    const w = flat(q.value).split(/\s+/).filter(Boolean); i = 0;
    const l = [...N.values()].map(n => { const t = flat(n.title), b = flat((n.body || '') + ' ' + (n.moodle?.text || '')); return {n, s: w.every(x => t.includes(x)) ? 2 : w.every(x => t.includes(x) || b.includes(x)) ? 1 : 0}; }).filter(x => x.s).sort((a, b) => b.s - a.s || (b.n.updated || 0) - (a.n.updated || 0)).slice(0, 12);
    $('#hits').innerHTML = l.map(({n}, j) => `<button class="${j ? '' : 'on'}" data-id="${esc(n.id)}"><i class="dot ${isBox(n) ? 'ring' : ''}" style="--c:${colorOf(n)}"></i><span>${esc(n.title)}<small>${esc([KIND[n.kind], ...trail(n)].join(' · '))}</small></span></button>`).join('') || `<p class="mute">Aucun résultat.</p>`;
  };
  const go = id => { d.close(); open(id, true); };
  q.oninput = show; q.onkeydown = e => { const l = [...$('#hits').querySelectorAll('button')]; if (!l.length) return; if (e.key === 'Enter') { e.preventDefault(); return go(l[i].dataset.id); } const s = {ArrowDown: 1, ArrowUp: l.length - 1}[e.key]; if (s) { e.preventDefault(); l[i].classList.remove('on'); i = (i + s) % l.length; l[i].classList.add('on'); l[i].scrollIntoView({block: 'nearest'}); } };
  $('#hits').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.id); }; show(); q.focus();
}

/* ---------- Organiser : propose des rangements et des liens, à partir des mots ---------- */
const STOP = new Set('les des une dans pour par sur avec est sont que qui quoi dont aux ces ses son leur leurs plus pas mais comme aussi entre etre avoir fait cette cet nous vous ils elles the and for are with that this from you your his her its was were has have not but can all any will into than then them they their which what when how topic chapitre cours note'.split(' '));
const words = s => flat(s.replace(LINK, ' ')).match(/[a-z]{3,}/g)?.filter(w => !STOP.has(w)) || [];
const no = new Set(pref('no') || []);
function ideas() {
  const list = [...N.values()].filter(n => !isBox(n) && (!n.moodle || n.body)), bag = new Map(), df = new Map(), out = [];
  for (const n of list) { const m = new Map(); for (const w of words(n.title + ' ' + n.title + ' ' + (n.body || ''))) m.set(w, (m.get(w) || 0) + 1); bag.set(n.id, m); for (const w of m.keys()) df.set(w, (df.get(w) || 0) + 1); }
  const wt = (w, c) => (1 + Math.log(c)) * Math.log(1 + list.length / (df.get(w) || 1));
  const cos = (a, b) => { let d = 0, x = 0, y = 0, s = 0; for (const [w, c] of a) { const v = wt(w, c); x += v * v; if (b.has(w)) { d += v * wt(w, b.get(w)); s++; } } for (const [w, c] of b) y += wt(w, c) ** 2; return {v: d / (Math.sqrt(x * y) || 1), s}; };
  const add = o => { if (!no.has(o.key)) out.push(o); };
  // 1. notes hors dossier
  const boxes = [...N.values()].filter(isBox).map(b => { const m = new Map(), ks = list.filter(n => n.parent === b.id); for (const w of words(b.title)) m.set(w, 3); for (const k of ks) for (const [w, c] of bag.get(k.id)) m.set(w, (m.get(w) || 0) + c); return {b, m}; });
  for (const n of list) {
    const p = N.get(n.parent); if (p && !(roots(p.kind) && kids(p.id).some(isBox))) continue;
    let best = null, bs = .14; const near = edges.filter(e => e.a === n.id || e.b === n.id).map(e => N.get(e.a === n.id ? e.b : e.a).parent);
    for (const {b, m} of boxes) { if (b.id === n.parent || (p && !under(p.id).has(b.id))) continue; const s = cos(bag.get(n.id), m).v + (near.length ? .5 * near.filter(x => x === b.id).length / near.length : 0); if (s > bs) { bs = s; best = b; } }
    if (best) add({key: `m${n.id}>${best.id}`, t: `Ranger « ${n.title} » dans « ${best.title} »`, why: 'Sujet ou liens proches', id: n.id, run: () => N.has(n.id) && N.has(best.id) && commit([patch(n.id, {parent: best.id})])});
  }
  // 2. titres cités sans lien
  const sorted = list.filter(n => !n.moodle || n.body).slice(0, 400); // les cours Moodle sont déjà rangés
  const pairs = new Set();
  for (const n of sorted) {
    const bare = flat2((n.body || '').replace(LINK, x => ' '.repeat(x.length)));
    for (const o of sorted) {
      if (o === n || o.title.length < 4 || linked(n.id, o.id)) continue;
      const at = hit(bare, flat2(o.title)); if (at < 0) continue; pairs.add([n.id, o.id].sort().join());
      add({key: `c${n.id}>${o.id}`, t: `Relier « ${n.title} » à « ${o.title} »`, why: 'Le texte cite ce titre', id: n.id, run: () => {
        const c = N.get(n.id), q = N.get(o.id); if (!c || !q || linked(n.id, o.id)) return; const i = hit(flat2(c.body.replace(LINK, x => ' '.repeat(x.length))), flat2(q.title)); if (i < 0) return;
        const s = c.body.slice(i, i + q.title.length); commit([patch(n.id, {body: c.body.slice(0, i) + (s === q.title ? `[[${s}]]` : `[[${q.title}|${s}]]`) + c.body.slice(i + q.title.length)})]); }});
    }
  }
  // 3. contenus proches
  const near = [];
  for (let i = 0; i < sorted.length; i++) for (let j = i + 1; j < sorted.length; j++) { const a = sorted[i], b = sorted[j]; if (bag.get(a.id).size < 3 || bag.get(b.id).size < 3) continue; const {v, s} = cos(bag.get(a.id), bag.get(b.id)); if (v > .3 && s >= 3 && !linked(a.id, b.id) && !pairs.has([a.id, b.id].sort().join())) near.push({a, b, v}); }
  for (const {a, b} of near.sort((x, y) => y.v - x.v).slice(0, 15)) add({key: `s${a.id}>${b.id}`, t: `Relier « ${a.title} » à « ${b.title} »`, why: 'Beaucoup de mots en commun', id: a.id, run: () => { if (N.has(a.id) && N.has(b.id) && !linked(a.id, b.id)) commit([patch(a.id, {body: withLink(N.get(a.id).body, N.get(b.id).title)})]); }});
  return out;
}
// Même longueur que l'original, pour garder les positions.
const flat2 = s => [...s].map(c => { const f = c.normalize('NFD')[0].toLowerCase(); return f.length === c.length ? f : c; }).join('');
const hit = (txt, t) => { for (let i = txt.indexOf(t); i >= 0; i = txt.indexOf(t, i + 1)) if (!/[\p{L}\d]/u.test(txt[i - 1] || ' ') && !/[\p{L}\d]/u.test(txt[i + t.length] || ' ')) return i; return -1; };
let bt; function badge() { clearTimeout(bt); bt = setTimeout(() => { const c = ideas().length; $('#tidyN').hidden = !c; $('#tidyN').textContent = c; }, 500); }
function tidy() {
  flush(); readLinks(); const l = ideas(), d = dialog(`<div class="sec" style="gap:14px"><h2>Organiser</h2><p class="mute">${l.length ? 'Propositions trouvées en comparant les mots et les liens de tes notes. Rien ne bouge sans ton accord.' : 'Tout est déjà rangé. Dès qu\'une note est sans dossier, ou cite une autre note sans la relier, je te le propose ici.'}</p>
    <ul class="list">${l.map((x, i) => `<li data-n="${i}"><p>${esc(x.t)}<small>${x.why}</small></p><button class="ic" data-no aria-label="Ignorer" title="Ignorer">${ic('x')}</button><button data-yes>Oui</button></li>`).join('')}</ul>
    <div class="end"><button data-close>Fermer</button>${l.length > 1 ? '<button class="main" id="tAll">Tout accepter</button>' : ''}</div></div>`);
  const out = li => { li.classList.add('go'); li.inert = true; setTimeout(() => { li.remove(); if (!d.querySelector('[data-n]')) d.close(); }, 250); };
  d.querySelector('.list').onclick = e => { const li = e.target.closest('[data-n]'); if (!li) return; const x = l[li.dataset.n]; if (e.target.closest('[data-yes]')) { x.run(); readLinks(); out(li); } else if (e.target.closest('[data-no]')) { no.add(x.key); pref('no', [...no]); badge(); out(li); } };
  if ($('#tAll')) $('#tAll').onclick = async () => { for (const li of d.querySelectorAll('[data-n]')) { l[li.dataset.n].run(); readLinks(); out(li); await new Promise(r => setTimeout(r, 130)); } Graph.fit(); toast('Ton cerveau est rangé'); };
}

/* ---------- Export : un vrai coffre Obsidian en .zip ---------- */
const CRC = Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function zip(files) {
  const te = new TextEncoder(), parts = [], dir = []; let off = 0;
  for (const [name, data] of files) {
    const nm = te.encode(name), b = typeof data === 'string' ? te.encode(data) : data; let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); c = (c ^ -1) >>> 0;
    const h = (sig, len) => { const v = new DataView(new ArrayBuffer(len)); v.setUint32(0, sig, true); return v; }, com = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint32(o + 6, 0x210000, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, b.length, true); v.setUint32(o + 18, b.length, true); v.setUint16(o + 22, nm.length, true); };
    const a = h(0x04034b50, 30); com(a, 4); parts.push(a, nm, b);
    const z = h(0x02014b50, 46); z.setUint16(4, 20, true); com(z, 6); z.setUint32(42, off, true); dir.push(z, nm); off += 30 + nm.length + b.length;
  }
  const size = dir.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...dir, e], {type: 'application/zip'});
}
const fname = s => s.replace(/[<>"?*\\/:|]/g, '-').replace(/[. ]+$/, '') || 'Sans titre';
async function vault() {
  const files = [], miss = [], groups = [], full = n => [n.body, n.moodle?.text].filter(Boolean).join('\n\n');
  for (const n of N.values()) {
    const p = [...trail(n), n.title].map(fname).join('/');
    if (isBox(n)) { if (hex(n.color)) groups.push({d: p.split('/').length, query: `path:"${p}/"`, color: {a: 1, rgb: parseInt(n.color.slice(1), 16)}}); if (full(n)) files.push([`${p}/${fname(n.title)}.md`, full(n)]); else if (!kids(n.id).length) files.push([p + '/', '']); }
    else if (n.asset) { try { const r = await Cloud.storage.from('files').download(n.asset.id); if (r.error) throw 0; files.push([p, new Uint8Array(await r.data.arrayBuffer())]); } catch { miss.push(n.title); } if (full(n)) files.push([p + '.md', full(n)]); }
    else files.push([p + '.md', full(n)]);
  }
  groups.sort((a, b) => b.d - a.d); files.push(['.obsidian/graph.json', JSON.stringify({colorGroups: groups.map(({query, color}) => ({query, color}))})]);
  return {blob: zip(files), miss};
}
async function exporter() {
  flush(); if (!N.size) return toast('Rien à exporter pour l\'instant');
  dialog(`<div class="sec" style="gap:14px"><h2>Exporter vers Obsidian</h2><p style="margin:0">Tu reçois un .zip avec tes dossiers, tes notes en .md, tes liens et tes couleurs.</p><ol style="margin:0;padding-left:1.3em"><li>Dézippe-le dans un nouveau dossier.</li><li>Dans Obsidian, choisis « Ouvrir un dossier comme coffre ».</li><li>Ouvre la vue graphe.</li></ol><p class="mute" id="xMsg">Préparation…</p><div class="end"><button data-close>Fermer</button><button class="main" id="xGo" disabled>Télécharger</button></div></div>`);
  const {blob, miss} = await vault(), b = $('#xGo'), m = $('#xMsg'); if (!b) return;
  m.textContent = miss.length ? `Fichiers impossibles à inclure : ${miss.join(', ')}` : `${N.size} éléments, ${kb(blob.size)}`; b.disabled = false;
  b.onclick = () => { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = 'Le cerveau.zip'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); $('#dlg').close(); toast('Coffre exporté'); };
}

/* ---------- Barre d'outils, clavier ---------- */
function setLinking(v, from = null) {
  linking = v; linkFrom = from; Graph.link(v); $('#link').setAttribute('aria-pressed', v);
  $('#hint').hidden = !v; if (v) $('#hint').textContent = from ? `Touche ce que tu veux relier à « ${N.get(from).title} »` : 'Tire un fil entre deux éléments (matière, projet, dossier ou note), ou touche-les l\'un après l\'autre';
}
Graph.on({
  open: id => { if (!linking) return open(id); if (!linkFrom) return setLinking(true, id); const a = linkFrom; if (a === id) return; setLinking(false); join(a, id); },
  blank: () => { if (linking) setLinking(false); else if (sel) open(null); }, create: () => adder('note'),
  link: (a, b) => { setLinking(false); join(a, b); }, move
});
const does = {
  '#add': () => adder('note'), '#emptyAdd': () => adder('subject'), '#find': search, '#tidy': tidy, '#export': exporter,
  '#zIn': () => Graph.zoom(1.35), '#zOut': () => Graph.zoom(1 / 1.35), '#fit': Graph.fit, '#link': () => setLinking(!linking),
  '#rings': () => { rings = !rings; pref('rings', rings); setRings(); render(); Graph.fit(); },
  '#replay': () => { open(null); setLinking(false); Graph.replay([...N.values()].filter(n => rings || !isBox(n)).sort((a, b) => (a.created || 0) - (b.created || 0)).map(n => n.id)); },
  '#sideOpen': () => $('#side').classList.add('on'), '#sideClose': () => $('#side').classList.remove('on')
};
const setRings = () => $('#rings').setAttribute('aria-pressed', rings);
for (const [s, f] of Object.entries(does)) $(s).addEventListener('click', f);
$('#stage').addEventListener('pointerdown', () => $('#side').classList.remove('on'));
addEventListener('keydown', e => {
  const typing = e.target.closest?.('input,textarea,select'), mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod && k === 'k') { e.preventDefault(); search(); }
  else if (mod && k === 'z' && !typing && !e.shiftKey) { e.preventDefault(); undo(); }
  else if (e.key === 'Escape' && !$('#dlg').open) { if (linking) setLinking(false); else if (sel) open(null); }
  else if (!typing && !mod && !e.altKey && !$('#dlg').open) { if (k === 'n') { e.preventDefault(); adder('note'); } else if (k === '/') { e.preventDefault(); search(); } }
});
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
addEventListener('resize', () => { const n = sel, w = innerWidth; Graph.inset(n && w <= 1080 && w > 620 ? 390 : 0, n && w <= 620 ? innerHeight * .58 : 0); });

icons(document); setRings();
return {
  $, esc, ic, dialog, toast, N, under, isBox, flush, refresh, render, fold(ids) { ids.forEach(i => shut.add(i)); pref('shut', [...shut]); refresh(); }, shut: () => { open(null); setLinking(false); if ($('#dlg').open) $('#dlg').close(); },
  start: uid => Store.open(uid, refresh, (m, bad) => { $('#state').textContent = m; $('#state').classList.toggle('bad', !!bad); }).then(r => { Graph.fit(); return r; })
};
})();
