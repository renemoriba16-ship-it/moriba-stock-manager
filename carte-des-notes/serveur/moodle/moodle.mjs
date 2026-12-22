// Tout ce qui parle à Moodle. Aucune dépendance : `http` est fetch (remplacé dans les essais).
export class Souci extends Error { constructor(m, code) { super(m); this.code = code; } }
const MAX = 50 * 1024 * 1024;

// Adresse publique en https seulement : jamais une adresse IP ni un nom interne.
export function safe(u) {
  let x; try { x = new URL(u); } catch { throw new Souci("Cette adresse n'est pas valide."); }
  const h = x.hostname.toLowerCase();
  if (x.protocol !== 'https:' || x.port || x.username || x.password) throw new Souci('L\'adresse de Moodle doit commencer par https://');
  if (!/^[a-z0-9.-]+\.[a-z][a-z0-9-]+$/.test(h) || /(^|\.)(localhost|local|internal|intranet|lan|home|arpa)$/.test(h)) throw new Souci("Cette adresse n'est pas valide.");
  return x;
}
const cut = ms => AbortSignal.timeout(ms);
const under = (url, site) => { const u = safe(url), s = safe(site); return u.origin === s.origin && (u.pathname + '/').startsWith(s.pathname.replace(/\/$/, '') + '/'); };

async function config(base, http, hops = 0) {
  const r = await http(base + '/lib/ajax/service-nologin.php', {method: 'POST', redirect: 'manual', signal: cut(12000), headers: {'content-type': 'application/json'}, body: JSON.stringify([{index: 0, methodname: 'tool_mobile_get_public_config', args: {}}])});
  if (r.status >= 300 && r.status < 400 && hops < 3) {
    const to = safe(new URL(r.headers.get('location') || '', base)); await r.body?.cancel();
    return config(to.origin + to.pathname.replace(/\/lib\/ajax\/.*$/, '').replace(/\/$/, ''), http, hops + 1);
  }
  const j = await r.json(); if (!j?.[0]?.data?.wwwroot) throw new Souci('pas de Moodle ici'); return j[0].data;
}
// Retrouve la racine de Moodle à partir de n'importe quelle page du site.
export async function locate(raw, http = fetch) {
  raw = String(raw || '').trim(); if (!/^[a-z]+:\/\//i.test(raw)) raw = 'https://' + raw;
  const u = safe(raw.replace(/^http:/i, 'https:')), parts = u.pathname.split('/').filter(p => p && !p.includes('.')).slice(0, 4), tries = [];
  for (let i = parts.length; i >= 0; i--) tries.push(u.origin + (i ? '/' + parts.slice(0, i).join('/') : ''));
  if (!parts.includes('moodle')) tries.push(u.origin + '/moodle');
  for (const t of tries) {
    let c; try { c = await config(t, http); } catch { continue; }
    const site = String(c.httpswwwroot || c.wwwroot).replace(/^http:/, 'https:').replace(/\/$/, ''); safe(site);
    if (c.enablemobilewebservice === 0 || c.enablemobilewebservice === false) throw new Souci("L'accès par l'appli Moodle est désactivé sur ce site.");
    return {site, name: clean(text(c.sitename || '')) || new URL(site).hostname, sso: Number(c.typeoflogin) > 1};
  }
  throw new Souci("Je ne trouve pas Moodle à cette adresse. Copie l'adresse de la page d'accueil de ton Moodle.");
}
export async function login(site, username, password, http = fetch) {
  safe(site);
  const r = await http(site + '/login/token.php', {method: 'POST', redirect: 'manual', signal: cut(20000), body: new URLSearchParams({username, password, service: 'moodle_mobile_app'})});
  const j = await r.json().catch(() => null);
  if (j?.token) return j.token;
  if (j?.errorcode === 'invalidlogin') throw new Souci('Identifiant ou mot de passe refusé par Moodle.', 'login');
  throw new Souci(j?.error ? 'Moodle répond : ' + text(j.error).slice(0, 200) : 'Moodle a refusé la connexion.', 'login');
}
// Accepte la clé seule, ou l'adresse moodlemobile://token=… rendue après une connexion par l'école.
export function readKey(s) {
  s = String(s || '').trim(); const b = s.match(/token=([A-Za-z0-9+/=_-]+)/)?.[1] || (/^[a-f0-9]{32}$/i.test(s) ? null : s);
  if (b) { try { s = atob(decodeURIComponent(b)).split(':::')[1] || ''; } catch { s = ''; } }
  if (!/^[a-f0-9]{32}$/i.test(s)) throw new Souci("Cette clé n'a pas la bonne forme. Une clé Moodle fait 32 caractères.", 'login');
  return s;
}
export async function ws(site, token, fn, args = {}, http = fetch) {
  safe(site);
  const r = await http(site + '/webservice/rest/server.php', {method: 'POST', redirect: 'manual', signal: cut(40000), body: new URLSearchParams({wstoken: token, wsfunction: fn, moodlewsrestformat: 'json', ...args})});
  const j = await r.json().catch(() => { throw new Souci('Moodle ne répond pas correctement. Réessaie plus tard.'); });
  if (j?.exception) throw j.errorcode === 'invalidtoken' || j.errorcode === 'accessexception' ? new Souci('Moodle a fermé la connexion. Reconnecte-toi à Moodle.', 'relog') : new Souci('Moodle répond : ' + text(j.message || j.errorcode).slice(0, 200));
  return j;
}
export async function download(site, token, src, http = fetch, max = MAX) {
  if (!under(src, site)) throw new Souci("Ce fichier n'est pas sur ton Moodle.");
  const u = new URL(src); u.pathname = u.pathname.replace(/^(.*?)(\/webservice)?\/pluginfile\.php/, '$1/webservice/pluginfile.php'); u.searchParams.set('token', token);
  const r = await http(u.href, {redirect: 'manual', signal: cut(90000)});
  if (r.status !== 200) { await r.body?.cancel(); throw new Souci('Moodle refuse ce fichier.'); }
  if (Number(r.headers.get('content-length')) > max) { await r.body?.cancel(); throw new Souci('Fichier trop lourd.'); }
  const type = (r.headers.get('content-type') || 'application/octet-stream').split(';')[0], data = new Uint8Array(await r.arrayBuffer());
  if (data.length > max) throw new Souci('Fichier trop lourd.');
  if (type === 'application/json' && data.length < 5000) { let j; try { j = JSON.parse(new TextDecoder().decode(data)); } catch { /* vrai fichier */ } if (j?.errorcode) throw new Souci(j.errorcode === 'invalidtoken' ? 'Moodle a fermé la connexion. Reconnecte-toi à Moodle.' : 'Moodle refuse ce fichier.', j.errorcode === 'invalidtoken' ? 'relog' : undefined); }
  return {data, type};
}

/* ---------- Mise en forme ---------- */
const ENT = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', icirc: 'î', ucirc: 'û', ugrave: 'ù', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', hellip: '…', ndash: '–', mdash: '—', euro: '€', bull: '•', deg: '°', times: '×', rarr: '→'};
const ent = s => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (a, e) => { if (e[0] !== '#') return ENT[e] ?? ENT[e.toLowerCase()] ?? a; const c = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ''; });
export function text(h) {
  return ent(String(h || '').replace(/<(script|style|head)\b[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ')
    .replace(/<h([1-6])[^>]*>/gi, (_, n) => '\n\n' + '#'.repeat(Math.min(3, +n)) + ' ').replace(/<li[^>]*>/gi, '\n- ').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|h[1-6]|ul|ol|table|blockquote)>/gi, '\n\n').replace(/<\/tr>/gi, '\n').replace(/<\/t[dh]>/gi, ' · ')
    .replace(/<a\b[^>]*href="(https:[^"\s)]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, u, t) => { t = t.replace(/<[^>]+>/g, '').trim(); return t ? `[${t.replace(/[\[\]]/g, '')}](${u})` : ''; })
    .replace(/<\/?(b|strong)>/gi, '**').replace(/<[^>]+>/g, '')).replace(/\*\*\s*\*\*/g, '').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 90000);
}
export const clean = s => String(s).replace(/[\[\]|#^\\/:\u0000]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 140);
const flat = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export async function mark(s, n = 6) { const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); return [...b].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, n); }
const COLORS = ['#ff5252', '#ff9447', '#ffca28', '#3ad353', '#45b0ff', '#9673ff', '#ff70b5'];
const KINDS = {assign: 'Devoir', quiz: 'Test', forum: 'Forum', url: 'Lien', page: 'Page', book: 'Livre', label: 'Texte', resource: 'Fichier', folder: 'Dossier', choice: 'Sondage', lesson: 'Leçon', glossary: 'Glossaire', bigbluebuttonbn: 'Classe virtuelle', h5pactivity: 'Activité', scorm: 'Activité'};
const day = t => new Date(t * 1000).toLocaleString('fr-FR', {dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Paris'});

export async function courses(site, token, user, http = fetch) {
  const l = await ws(site, token, 'core_enrol_get_users_courses', {userid: String(user)}, http);
  return (Array.isArray(l) ? l : []).filter(c => c.visible !== 0 && !c.hidden).map(c => ({id: c.id, short: ent(c.shortname || ''), name: ent(c.fullname || c.shortname || 'Cours')}));
}
// Une matière déjà créée à la main (« BM007 ») accueille le cours Moodle qui porte ce nom.
export function matching(c, nodes) {
  const w = ' ' + flat(c.short + ' ' + c.name).replace(/[^a-z0-9]+/g, ' ') + ' ';
  return nodes.find(n => n.data.kind === 'subject' && !n.data.hidden && !n.data.moodle && flat(n.data.title).length > 2 && w.includes(' ' + flat(n.data.title).replace(/[^a-z0-9]+/g, ' ').trim() + ' '));
}
// Transforme un cours en éléments du cerveau : matière > sections > fichiers et notes.
export async function build({site, token, course: c, nodes, http = fetch, now = Date.now()}) {
  const pre = 'm' + await mark(site) + '-', byId = new Map(nodes.map(n => [n.id, n.data])), out = [], cid = String(c.id);
  const known = nodes.find(n => n.data.moodle?.type === 'course' && n.data.moodle.course === cid && n.data.moodle.site === pre), self = known || matching(c, nodes);
  if (known?.data.hidden) return null;
  const sid = self?.id || pre + 'c' + cid; let at = now;
  const add = (id, kind, title, parent, m) => {
    title = clean(title) || 'Sans titre'; if (byId.get(id)?.hidden) return false;
    out.push({id, create: {kind, title, parent, color: kind === 'subject' ? COLORS[c.id % 7] : null, body: '', created: at++, updated: now}, moodle: {course: cid, title, added: now, ...m}}); return true;
  };
  add(sid, 'subject', c.name, null, {type: 'course', site: pre, url: `${site}/course/view.php?id=${c.id}`});
  const list = await ws(site, token, 'core_course_get_contents', {courseid: cid}, http), inner = new Map();
  if (!Array.isArray(list)) throw new Souci('Moodle ne donne pas le contenu de ce cours.');
  for (const s of list) for (const m of s.modules || []) if (m.modname === 'subsection') { try { inner.set(String(JSON.parse(m.customdata).sectionid), s.id); } catch { /* sans lien */ } }
  const has = s => (s.modules || []).some(m => m.uservisible !== false) || text(s.summary).length > 0;
  for (const s of [...list].sort((a, b) => inner.has(String(a.id)) - inner.has(String(b.id)))) {
    if (s.visible === 0 || s.uservisible === false || !has(s)) continue;
    const box = pre + 's' + s.id, up = inner.get(String(s.id)), sum = text(s.summary);
    if (!add(box, 'folder', ent(s.name || 'Section'), up ? pre + 's' + up : sid, {type: 'section', url: `${site}/course/view.php?id=${c.id}#section-${s.section ?? 0}`, text: sum})) continue;
    for (const m of s.modules || []) {
      if (m.uservisible === false || m.modname === 'subsection') continue;
      const id = pre + 'm' + m.id, url = m.url && under(m.url, site) ? m.url : `${site}/course/view.php?id=${c.id}`, base = {type: m.modname, label: KINDS[m.modname] || 'Activité', url}, name = ent(m.name || KINDS[m.modname] || 'Activité');
      const files = (m.contents || []).filter(f => f.type === 'file' && f.fileurl && !f.isexternalfile), desc = [(m.dates || []).filter(d => d.timestamp).map(d => `${text(d.label)} ${day(d.timestamp)}`).join('\n'), text(m.description)].filter(Boolean).join('\n\n');
      const file = f => ({src: f.fileurl.replace(/[?&]forcedownload=1/, ''), size: f.filesize || 0, mime: f.mimetype || '', modified: f.timemodified || 0});
      const ext = f => ent(f.filename).match(/\.[a-z0-9]{1,5}$/i)?.[0] || '';
      if (m.modname === 'resource' && files.length) { const f = files[0], e = ext(f); add(id, 'file', name.toLowerCase().endsWith(e.toLowerCase()) ? name : name + e, box, {...base, text: desc, ...file(f)}); }
      else if (m.modname === 'folder' && files.length) { if (add(id, 'folder', name, box, {...base, text: desc})) for (const f of files) add(pre + 'f' + m.id + '-' + await mark((f.filepath || '') + f.filename, 10), 'file', ent(f.filename), id, {...base, label: 'Fichier', ...file(f)}); }
      else if (m.modname === 'page' || m.modname === 'book') {
        const html = files.filter(f => /\.html?$/i.test(f.filename)).slice(0, 40), stamp = Math.max(0, ...html.map(f => f.timemodified || 0)) + ':' + html.length, was = byId.get(id)?.moodle;
        let body = was?.stamp === stamp && was.text ? was.text : null;
        if (body === null) { const p = []; for (const f of html) { try { p.push((m.modname === 'book' && f.content ? '## ' + text(f.content) + '\n\n' : '') + text(new TextDecoder().decode((await download(site, token, f.fileurl, http, 5e6)).data))); } catch (e) { if (e.code === 'relog') throw e; } } body = [desc, ...p].filter(Boolean).join('\n\n').slice(0, 90000); }
        add(id, 'note', name, box, {...base, stamp, text: body});
      }
      else if (m.modname === 'url') { const ext = m.contents?.[0]?.fileurl; add(id, 'note', name, box, {...base, url: /^https:\/\//.test(ext || '') ? ext : url, text: desc}); }
      else if (m.modname === 'label') { if (desc.length >= 80) add(id, 'note', name, box, {...base, text: desc}); }
      else add(id, 'note', name, box, {...base, text: desc});
    }
  }
  // Rien ne pointe vers un parent absent : l'élément est alors laissé de côté.
  const ok = new Set([...out.map(o => o.id), ...nodes.filter(n => !n.data.hidden).map(n => n.id)]);
  return {id: sid, items: out.filter(o => !o.create.parent || ok.has(o.create.parent))};
}
