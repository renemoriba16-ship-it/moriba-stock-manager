// Moodle : connexion, mise à jour des cours, copie des fichiers dans l'espace privé.
const Moodle = (() => {
  const {esc, dialog, toast, N, $} = App; let acc = null, run = null, copying = false, tired = new Set();
  const when = t => new Date(t).toLocaleString('fr-FR', {dateStyle: 'medium', timeStyle: 'short'}), pl = (n, s) => `${n} ${s}${n > 1 ? 's' : ''}`;
  const note = m => { const e = $('#mState'); e.textContent = m || ''; e.hidden = !m; };
  const load = async () => { const {data, error} = await Cloud.from('moodle_accounts').select('site, site_name, full_name, last_sync, last_error, summary').maybeSingle(); if (!error) acc = data; return acc; };
  const todo = ids => [...N.values()].filter(n => n.moodle?.src && !got.has(n.id) && !n.moodle.gone && !tired.has(n.id) && n.moodle.size <= 50 * 1024 * 1024 && (!ids || ids.has(n.id)) && (!n.asset || (n.asset.at || 0) < (n.moodle.modified || 0))).sort((a, b) => a.moodle.size - b.moodle.size);
  const used = () => [...N.values()].reduce((s, n) => s + (n.asset?.size || 0), 0);

  // Les fichiers copiés sont notés par paquets, pour ne pas tout redessiner à chaque fois.
  const got = new Map(); let gt = 0;
  function land() { clearTimeout(gt); gt = 0; const l = [...got].filter(([id]) => N.has(id)).map(([id, a]) => [id, {...N.get(id), asset: a}]); got.clear(); if (l.length) Store.commit(l, {keep: false}); }
  async function copyOne(n) {
    got.set(n.id, await Store.call('moodle', {do: 'file', id: n.id})); if (got.size >= 25) land(); else gt ||= setTimeout(land, 2500);
  }
  // Copie les fichiers par deux ; reprend là où elle en était à la prochaine ouverture.
  async function files(ids, tell = note) {
    if (copying && !ids) return; if (!ids) copying = true;
    const list = todo(ids), all = list.length; let ok = 0, stop = null;
    const work = async () => { for (let n; !stop && (n = list.shift());) {
      if (used() + n.moodle.size > 950e6) { stop = "Ton espace de fichiers est presque plein. Les autres cours s'ouvrent sur Moodle."; break; }
      tell(`Copie des cours : ${ok + 1} sur ${all}`);
      try { await copyOne(n); ok++; } catch (e) { if (e.code === 'relog') stop = e.message; else if (!navigator.onLine) stop = 'Copie en pause : hors ligne.'; else tired.add(n.id); }
    } };
    await Promise.all([work(), work()]); land(); if (!ids) copying = false; tell(stop || ''); return {ok, all, stop};
  }
  async function sync(tell = () => {}) {
    if (run) return run;
    return run = (async () => {
      const both = m => { tell(m); note(m); };
      try {
        both('Lecture de tes cours…'); const had = new Set(N.keys()); const {courses} = await Store.call('moodle', {do: 'courses'}); let made = 0, bad = [], i = 0;
        const list = [...courses], work = async () => { for (let c; c = list.shift();) { both(`Cours ${++i} sur ${courses.length} : ${c.name}`); try { made += (await Store.call('moodle', {do: 'course', id: c.id})).made; } catch (e) { if (e.code === 'relog') throw e; bad.push(c.name); } } };
        await Promise.all([work(), work()]);
        await Store.call('moodle', {do: 'end', courses: courses.length, made, bad: bad.length}); await Store.pull(); App.fold([...N.values()].filter(n => App.isBox(n) && n.moodle && !had.has(n.id)).map(n => n.id)); await load(); note(''); Graph.fit();
        toast(made ? `${pl(made, 'nouveauté')} dans ${pl(courses.length, 'cours').replace(/s+$/, 's')}` : 'Tes cours sont à jour'); tired.clear(); files();
        return {made, bad, n: courses.length};
      } finally { run = null; if (!copying) note(''); }
    })();
  }
  async function show() {
    if (!navigator.onLine) return toast('Il faut une connexion pour joindre Moodle');
    await load(); if (!acc) return ask();
    const left = todo().length, d = dialog(`<div class="sec" style="gap:14px"><h2>Moodle</h2><p style="margin:0">Connecté à <b>${esc(acc.site_name || acc.site)}</b>${acc.full_name ? `, ${esc(acc.full_name)}` : ''}.</p>
      <p class="mute">${acc.last_sync ? `Dernière mise à jour : ${when(acc.last_sync)}${acc.summary ? `, ${acc.summary.courses} cours` : ''}.` : 'Aucune mise à jour pour le moment.'} ${left ? `${pl(left, 'fichier')} à copier.` : ''} Une mise à jour se fait aussi seule chaque nuit.</p>
      ${acc.last_error ? `<p class="bad">${esc(acc.last_error)}</p>` : ''}<p class="mute" id="mMsg" role="status"></p>
      <div class="end"><button data-close>Fermer</button><button id="mOut">Déconnecter</button>${acc.last_error ? '<button id="mRe">Se reconnecter</button>' : ''}<button class="main" id="mGo">Mettre à jour</button></div></div>`);
    if ($('#mRe')) $('#mRe').onclick = ask;
    $('#mOut').onclick = async () => { try { await Store.call('moodle', {do: 'leave'}); acc = null; d.close(); toast('Moodle déconnecté. Tes cours déjà copiés restent ici.'); } catch (e) { $('#mMsg').textContent = e.message; } };
    $('#mGo').onclick = () => go();
  }
  async function go() {
    const m = t => { const e = $('#mMsg'); if (e) e.textContent = t; }, b = $('#mGo'); if (b) b.disabled = true;
    try { const r = await sync(m); m(`Terminé : ${r.n} cours, ${pl(r.made, 'nouveauté')}.${r.bad.length ? ` Non lus : ${r.bad.join(', ')}.` : ''}`); } catch (e) { m(e.message); if (!$('#mMsg')) toast(e.message); }
    if (b) b.disabled = false;
  }
  function ask(site = acc?.site || '') {
    if (typeof site !== 'string') site = acc?.site || '';
    dialog(`<form id="mF"><h2>Connecter Moodle</h2><label>Adresse de ton Moodle<input id="mSite" required inputmode="url" autocapitalize="none" autocomplete="off" placeholder="moodle.mon-ecole.fr" value="${esc(site)}"></label>
      <div id="mHow" hidden></div><p class="bad" id="mBad" role="alert" hidden></p><p class="mute" id="mMsg" role="status"></p><div class="end"><button type="button" data-close>Annuler</button><button class="main" id="mOk">Continuer</button></div></form>`);
    let step = null, key = false; const f = $('#mF'), bad = m => { $('#mBad').textContent = m; $('#mBad').hidden = !m; };
    const how = () => {
      $('#mHow').hidden = false; $('#mHow').className = 'sec'; $('#mOk').textContent = 'Connecter';
      $('#mHow').innerHTML = key ? `<p style="margin:0">${step.sso ? 'Ton école passe par sa propre page de connexion. ' : ''}Il faut une clé de ton compte Moodle :</p><ol class="steps"><li><a href="${esc(step.site)}/user/managetoken.php" target="_blank" rel="noopener">Ouvre tes clés de sécurité</a> et connecte-toi.</li><li>Sur la ligne « Moodle mobile web service », copie la clé. Si elle est masquée, touche « Réinitialiser » : l'appli Moodle te redemandera alors de te connecter.</li><li>Colle-la ici.</li></ol>
        <label>Clé<input id="mKey" type="password" autocomplete="off" required></label>${step.sso ? '' : '<button type="button" id="mSwap">Utiliser mon mot de passe</button>'}`
        : `<label>Identifiant Moodle<input id="mUser" autocapitalize="none" autocomplete="off" required></label><label>Mot de passe Moodle<input id="mPass" type="password" autocomplete="off" required></label><p class="mute">Le mot de passe sert une seule fois, puis il est oublié. Seule une clé d'accès chiffrée est gardée.</p><button type="button" id="mSwap">J'ai plutôt une clé</button>`;
      if ($('#mSwap')) $('#mSwap').onclick = () => { key = !key; bad(''); how(); };
      $('#mHow').querySelector('input').focus();
    };
    $('#mSite').oninput = () => { if (step) { step = null; $('#mHow').hidden = true; $('#mHow').innerHTML = ''; $('#mOk').textContent = 'Continuer'; } };
    f.onsubmit = async e => {
      e.preventDefault(); bad(''); const b = $('#mOk'), site = $('#mSite').value; b.disabled = true;
      try {
        if (!step) { $('#mMsg').textContent = 'Recherche de ton Moodle…'; const s = await Store.call('moodle', {do: 'site', site}); step = s; key = s.sso; $('#mMsg').textContent = `Trouvé : ${s.name}`; how(); }
        else { $('#mMsg').textContent = 'Connexion…'; await Store.call('moodle', {do: 'connect', site: step.site, ...(key ? {key: $('#mKey').value} : {username: $('#mUser').value.trim(), password: $('#mPass').value})}); $('#mHow').remove(); $('#mSite').disabled = true; b.remove(); await load(); await go(); return; }
      } catch (e) { $('#mMsg').textContent = ''; bad(e.message); }
      b.disabled = false;
    };
  }
  $('#moodle').onclick = show;
  return {show, sync, files, todo, async start() { if (!navigator.onLine) return; await load(); if (acc) files(); }, stop() { acc = null; tired.clear(); note(''); }};
})();
