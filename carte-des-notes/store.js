// Les données : un document par matière, dossier, note ou fichier (collection "nodes").
const Store = (() => {
  const N = new Map(), waiting = new Map(), busy = new Set(), undo = [];
  let col = null, assets = null, local = false, ready = false, changed = () => {}, say = () => {}, failed = null;
  const KEY = 'carte-des-notes';
  const wait = ms => new Promise(r => setTimeout(r, ms));

  function state() {
    if (failed) say('Non enregistré : ' + failed, true);
    else if (busy.size || waiting.size) say('Enregistrement…');
    else say(local ? 'Enregistré dans ce navigateur seulement' : 'Tout est enregistré');
  }
  async function send(id) {
    busy.add(id); state();
    while (waiting.has(id)) {
      const v = waiting.get(id); waiting.delete(id);
      for (let go = 0; ; go++) {
        try { const {id: _, ...d} = v || {}; await (v ? col.doc(id).set(d) : col.doc(id).delete()); failed = null; break; }
        catch (e) {
          if (go < 5 && (e.code === 'unavailable' || e.code === 'resource_exhausted')) { await wait(800 * (go + 1) + Math.random() * 400); continue; }
          failed = e.code === 'quota_exceeded' ? "l'espace est plein." : e.code === 'invalid_argument' ? 'modification refusée.' : 'connexion perdue. Garde la page ouverte et réessaie.'; break;
        }
      }
    }
    busy.delete(id); pump(); state();
  }
  function pump() { for (const id of waiting.keys()) { if (busy.size >= 4) return; if (!busy.has(id)) send(id); } }
  function save(ids) {
    if (local) { try { localStorage.setItem(KEY, JSON.stringify([...N.values()])); failed = null; } catch { failed = 'stockage du navigateur indisponible.'; } return state(); }
    for (const id of ids) waiting.set(id, N.get(id) || null);
    pump(); state();
  }
  // Applique une liste [id, document|null] ; garde l'état d'avant pour pouvoir annuler.
  function commit(list, {keep = true} = {}) {
    if (!ready) return;
    const before = list.map(([id]) => [id, N.get(id) || null]);
    for (const [id, v] of list) v ? N.set(id, {...v, id}) : N.delete(id);
    if (keep) { undo.push(before); if (undo.length > 60) undo.shift(); }
    save(list.map(l => l[0])); changed();
  }
  async function open(onChange, onSay) {
    changed = onChange; say = onSay;
    const db = window.claude?.use ? await claude.use('db').catch(() => null) : null;
    if (!db) {
      local = ready = true;
      try { for (const n of JSON.parse(localStorage.getItem(KEY) || '[]')) N.set(n.id, n); } catch {}
      state(); return changed(true);
    }
    claude.use('assets').then(a => assets = a, () => {});
    col = db.collection('nodes');
    const slow = setTimeout(() => say('Tes notes tardent à arriver. La page réessaie toute seule.', true), 10000);
    col.onSnapshot(s => {
      if (!s.metadata.fromCache) { clearTimeout(slow); ready = true; }
      const seen = new Set();
      for (const d of s.docs) { seen.add(d.id); if (!waiting.has(d.id) && !busy.has(d.id)) N.set(d.id, {...d.data(), id: d.id}); }
      if (!s.metadata.fromCache) for (const id of [...N.keys()]) if (!seen.has(id) && !waiting.has(id) && !busy.has(id)) N.delete(id);
      if (ready) state();
      changed(ready);
    }, () => { clearTimeout(slow); ready = false; say('Connexion aux notes perdue. Recharge la page.', true); });
  }
  return {
    N, commit, open, get ready() { return ready; }, get canUpload() { return !!assets; },
    undo() { const b = undo.pop(); if (b) commit(b, {keep: false}); return !!b; },
    forget() { undo.length = 0; },
    upload: f => assets.upload(f), drop: id => assets?.delete(id).catch(() => {}),
    id: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  };
})();
