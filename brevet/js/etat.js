// Mémoire de l'élève : dans ce navigateur, et dans son espace privé quand la page est ouverte avec un compte.
const Etat = (() => {
  const CLE = 'galaxie-3e';
  let S = { lecons: {}, cartes: {}, jours: {}, simu: null };
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(CLE) || '{}')); } catch (e) {}
  let ref = null, pret = false, ecrit = false, encore = false, tempo, suivi = () => {};
  const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const recent = (a, b) => !a ? b : !b ? a : (b.t || 0) > (a.t || 0) ? b : a;
  function fusion(D) {
    for (const k in D.lecons || {}) { const a = S.lecons[k], b = D.lecons[k]; S.lecons[k] = a ? { ...recent(a, b), best: Math.max(a.best || 0, b.best || 0), n: Math.max(a.n || 0, b.n || 0) } : { ...b }; }
    for (const k in D.cartes || {}) S.cartes[k] = recent(S.cartes[k], D.cartes[k]);
    Object.assign(S.jours, D.jours); S.simu = recent(S.simu, D.simu);
  }
  const local = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) {} };
  async function pousse() {
    if (!ref || !pret) return; if (ecrit) { encore = true; return; }
    ecrit = true; try { await ref.set(JSON.parse(JSON.stringify(S))); } catch (e) {} ecrit = false;
    if (encore) { encore = false; pousse(); }
  }
  const sauve = () => { S.jours[jour()] = 1; local(); clearTimeout(tempo); tempo = setTimeout(pousse, 800); };
  async function relier() {
    try {
      if (!window.claude) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      if (!db || !user) return; const id = await user.id(); if (!id) return;
      ref = db.doc('data/users/' + id + '/progres');
      ref.onSnapshot(s => { if (s.metadata && s.metadata.fromCache) return; if (s.exists) fusion(s.data()); pret = true; local(); suivi(); });
    } catch (e) {}
  }
  return {
    get S() { return S; }, jour, relier, sauve, quand: f => suivi = f,
    vu(id) { const l = S.lecons[id] || (S.lecons[id] = {}); if (!l.vu) { l.vu = 1; l.t = Date.now(); sauve(); } },
    note(id, p) { const l = S.lecons[id] || (S.lecons[id] = { vu: 1 }); l.n = (l.n || 0) + 1; l.best = Math.max(l.best || 0, p); l.t = Date.now(); sauve(); },
    ok: id => (S.lecons[id]?.best || 0) >= 4,
    carte(id, su) { const c = S.cartes[id] || { b: 0 }, b = su ? Math.min(c.b + 1, 5) : 0, d = new Date(); d.setDate(d.getDate() + [0, 1, 3, 7, 14, 30][b]); S.cartes[id] = { b, d: jour(d), t: Date.now() }; sauve(); },
    simu(v) { S.simu = { ...v, t: Date.now() }; sauve(); },
    serie() { let n = 0; const d = new Date(); if (!S.jours[jour(d)]) d.setDate(d.getDate() - 1); while (S.jours[jour(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
  };
})();
