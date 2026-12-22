// Les données : un élément par matière, dossier, note ou fichier, dans la table "nodes", avec une copie sur l'appareil pour lire hors ligne.
const Cloud = supabase.createClient(CFG.url, CFG.key, {auth: {storageKey: 'cerveau'}});
const Store = (() => {
  const N = new Map(), waiting = new Map(), undo = [], urls = new Map();
  let uid = null, ready = false, busy = new Map(), changed = () => {}, say = () => {}, failed = null, retry = 0, timer = 0, gen = 0;

  const db = new Promise(r => { try { const q = indexedDB.open('cerveau', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } });
  const kv = async (mode, fn) => { const d = await db; if (!d) return; return new Promise(r => { const q = fn(d.transaction('kv', mode).objectStore('kv')); q.onsuccess = () => r(q.result); q.onerror = () => r(); }); };
  let ct; const keepCopy = () => { clearTimeout(ct); ct = setTimeout(copyNow, 400); };
  const copyNow = () => uid && kv('readwrite', s => s.put({nodes: [...N.values()], waiting: [...busy, ...waiting]}, uid));

  function state() {
    if (!ready) return;
    if (failed) say(failed, true);
    else if (busy.size || waiting.size) say(navigator.onLine ? 'Enregistrement…' : 'Hors ligne : ce sera envoyé au retour du réseau');
    else say(navigator.onLine ? 'Tout est enregistré' : 'Hors ligne : tu lis la copie de cet appareil');
  }
  // Ce qui vient de Moodle est masqué plutôt qu'effacé, sinon la mise à jour suivante le ramènerait.
  const row = (id, v) => { const {id: _, ...d} = v; return {user_id: uid, id, data: d, updated_at: new Date().toISOString()}; };
  async function pump() {
    if (busy.size || !waiting.size || !uid) return;
    clearTimeout(timer); const me = gen;
    busy = new Map([...waiting].slice(0, 100)); for (const id of busy.keys()) waiting.delete(id); state();
    const put = [...busy].filter(b => b[1]).map(b => row(...b)), del = [...busy].filter(b => !b[1]).map(b => b[0]);
    let err = null;
    try {
      if (put.length) err = (await Cloud.from('nodes').upsert(put, {onConflict: 'user_id,id'})).error;
      if (!err && del.length) err = (await Cloud.from('nodes').delete().in('id', del)).error;
    } catch (e) { err = e; }
    if (me !== gen) return;
    if (err) {
      for (const [id, v] of busy) if (!waiting.has(id)) waiting.set(id, v);
      failed = navigator.onLine ? 'Pas encore enregistré. Nouvel essai automatique.' : null; retry = Math.min(retry + 1, 6); timer = setTimeout(pump, 1000 * 2 ** retry);
      busy = new Map();
    } else { busy = new Map(); failed = null; retry = 0; }
    state(); keepCopy(); if (!err) pump();
  }
  function commit(list, {keep = true} = {}) {
    if (!ready) return;
    const before = list.map(([id]) => [id, N.get(id) || null]);
    for (const [id, v] of list) {
      const old = N.get(id); v ? N.set(id, {...v, id}) : N.delete(id);
      const m = old?.moodle; waiting.set(id, v ? N.get(id) : m ? {hidden: true, kind: old.kind, title: old.title, moodle: {type: m.type, course: m.course, ...(m.site && {site: m.site})}} : null);
    }
    if (keep) { undo.push(before); if (undo.length > 60) undo.shift(); }
    keepCopy(); pump(); state(); changed(true);
  }
  async function pull() {
    if (!uid) return; const me = gen, all = [];
    for (let i = 0; ; i += 1000) {
      const {data, error} = await Cloud.from('nodes').select('id, data').order('id').range(i, i + 999);
      if (me !== gen) return; if (error) { if (!ready) say('Tes notes tardent à arriver. Vérifie ta connexion.', true); else state(); return false; }
      all.push(...data); if (data.length < 1000) break;
    }
    const seen = new Set(), mine = id => waiting.has(id) || busy.has(id);
    for (const {id, data} of all) if (!data.hidden) { seen.add(id); if (!mine(id)) N.set(id, {...data, id}); }
    for (const id of [...N.keys()]) if (!seen.has(id) && !mine(id)) N.delete(id);
    ready = true; state(); keepCopy(); changed(true); return true;
  }
  addEventListener('online', () => { retry = 0; state(); pump(); pull(); }); addEventListener('offline', state);
  document.addEventListener('visibilitychange', () => { if (document.hidden) copyNow(); else if (uid && !waiting.size && !busy.size) pull(); });
  return {
    N, commit, pull, get ready() { return ready; }, get canUpload() { return navigator.onLine; }, get uid() { return uid; }, get pending() { return waiting.size + busy.size; },
    async open(id, onChange, onSay) {
      uid = id; changed = onChange; say = onSay; say('Connexion…');
      const c = await kv('readonly', s => s.get(uid));
      if (c) { for (const n of c.nodes) N.set(n.id, n); for (const [k, v] of c.waiting) waiting.set(k, v); ready = true; changed(true); state(); }
      pump(); return pull();
    },
    async close() { gen++; clearTimeout(ct); clearTimeout(timer); const u = uid; uid = null; ready = false; N.clear(); waiting.clear(); busy = new Map(); undo.length = 0; urls.clear(); await kv('readwrite', s => s.delete(u)); },
    undo() { const b = undo.pop(); if (b) commit(b, {keep: false}); return !!b; },
    forget() { undo.length = 0; },
    async upload(f) {
      if (f.size > 50 * 1024 * 1024) throw new Error('plus de 50 Mo');
      const id = uid + '/' + Store.id(), type = f.type || 'application/octet-stream', {error} = await Cloud.storage.from('files').upload(id, f, {contentType: type});
      if (error) throw new Error('envoi impossible'); return {id, sizeBytes: f.size, contentType: type};
    },
    drop: id => Cloud.storage.from('files').remove([id]).catch(() => {}),
    // Adresse temporaire d'un fichier privé, valable une heure.
    async url(id) { const k = urls.get(id); if (k && k.t > Date.now()) return k.u; const {data} = await Cloud.storage.from('files').createSignedUrl(id, 3600); if (data) urls.set(id, {u: data.signedUrl, t: Date.now() + 3e6}); return data?.signedUrl || null; },
    async call(fn, body) {
      const {data, error} = await Cloud.functions.invoke(fn, {body}); if (!error) return data;
      let j = null; try { j = await error.context.json(); } catch {}
      throw Object.assign(new Error(j?.error || (navigator.onLine ? "Ça n'a pas marché. Réessaie dans un instant." : 'Tu es hors ligne.')), {code: j?.code});
    },
    id: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  };
})();
