// Quiz : réglages, passage, correction, historique. Les questions sont créées par la fonction serveur /api/quiz.
const Quiz = (() => {
  const {esc, dialog, toast, N, $, ic} = App;
  const TYPES = {qcm: ['Choix unique', 'Une seule bonne réponse'], multi: ['Choix multiple', 'Plusieurs bonnes réponses'], vf: ['Vrai ou faux', ''], texte: ['Réponse à écrire', 'Un mot, un nom, un chiffre'], trou: ['Texte à trou', 'Compléter la phrase'], assoc: ['Associer', 'Relier chaque terme à sa définition'], ordre: ['Remettre dans l\'ordre', 'Étapes, dates, processus'], ouverte: ['Question ouverte', 'Tu réponds, puis tu compares au corrigé']};
  const mix = a => { a = [...a]; for (let i = a.length; i-- > 1;) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pref = v => { try { if (v) localStorage.setItem('cdn-quiz', JSON.stringify(v)); return JSON.parse(localStorage.getItem('cdn-quiz')); } catch { return null; } };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- Correction des réponses écrites ---------- */
  const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/(\d)[\s\u00a0\u202f](?=\d{3})/g, '$1').replace(/(\d),(\d)/g, '$1.$2').replace(/[^\p{L}\d.%€$+-]+/gu, ' ').replace(/\.(?!\d)/g, ' ').replace(/^\s*(le|la|les|l|un|une|des|du|de|d|the|an?)\s+(?=\S)/, '').replace(/\s+/g, ' ').trim();
  const gap = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; };
  function same(given, answers) { const g = fold(given); if (!g) return false; return answers.some(x => { const a = fold(x); return a === g || (!/\d/.test(a + g) && a.length >= 5 && gap(a, g) <= (a.length >= 9 ? 2 : 1)); }); }

  /* ---------- Choisir ---------- */
  async function setup(id) {
    if (!navigator.onLine) return toast('Il faut une connexion pour les quiz');
    const n = N.get(id); if (!n) return; const p = {count: 10, types: ['qcm', 'multi', 'vf', 'texte'], level: 'moyen', lang: 'cours', ...pref()};
    const box = App.isBox(n), inside = App.under(id);
    dialog(`<form id="qF"><div><h2>Quiz : ${esc(n.title)}</h2><p class="mute" style="margin-top:6px">${box ? 'Les questions portent sur tout ce qui est rangé dedans. Pour réviser un seul chapitre, ouvre-le et lance le quiz de là.' : 'Les questions portent sur cet élément seulement.'}</p></div>
      <div class="sec"><h3>Nombre de questions</h3><div class="pick" id="qN">${[10, 20, 30, 40, 50].map(c => `<button type="button" data-v="${c}">${c}</button>`).join('')}</div></div>
      <div class="sec"><h3>Types de questions</h3><div class="types">${Object.entries(TYPES).map(([k, [t, h]]) => `<label class="tick"><input type="checkbox" value="${k}" ${p.types.includes(k) ? 'checked' : ''}><span>${t}${h ? `<small>${h}</small>` : ''}</span></label>`).join('')}</div></div>
      <div class="pair"><label>Difficulté<select id="qL">${[['facile', 'Facile'], ['moyen', 'Moyenne'], ['difficile', 'Difficile, comme à l\'examen']].map(([v, t]) => `<option value="${v}" ${v === p.level ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Langue<select id="qG">${[['cours', 'Celle du cours'], ['fr', 'Français'], ['en', 'Anglais']].map(([v, t]) => `<option value="${v}" ${v === p.lang ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
      <p class="bad" id="qBad" role="alert" hidden></p><div class="end"><button type="button" data-close>Fermer</button><button class="main">Créer le quiz</button></div><div class="sec" id="qOld"></div></form>`);
    const set = () => $('#qN').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === p.count)); set();
    $('#qN').onclick = e => { const b = e.target.closest('button'); if (b) { p.count = +b.dataset.v; set(); } };
    $('#qF').onsubmit = e => {
      e.preventDefault(); p.types = [...$('#qF').querySelectorAll('.types input:checked')].map(x => x.value); p.level = $('#qL').value; p.lang = $('#qG').value;
      if (!p.types.length) { $('#qBad').hidden = false; $('#qBad').textContent = 'Choisis au moins un type de question.'; return; }
      pref(p); make(id, p);
    };
    const {data} = await Cloud.from('quizzes').select('id, title, scope, wanted, status, results, created_at').in('scope', [...inside].slice(0, 80)).order('created_at', {ascending: false}).limit(12), old = $('#qOld'); if (!old || !data?.length) return;
    old.innerHTML = `<h3>Déjà créés</h3><ul class="list">${data.map(q => { const r = q.results.at(-1); return `<li><p>${esc(q.title)}<small>${new Date(q.created_at).toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'})} · ${q.wanted} questions${r ? ` · dernier score ${r.good}/${r.total}` : ''}</small></p><button type="button" class="ic danger" data-del="${esc(q.id)}" aria-label="Supprimer ce quiz" title="Supprimer">${ic('trash')}</button><button type="button" data-go="${esc(q.id)}">Refaire</button></li>`; }).join('')}</ul>`;
    old.onclick = async e => { const g = e.target.closest('[data-go]'), d = e.target.closest('[data-del]'); if (g) follow(g.dataset.go); if (d) { const {error} = await Cloud.from('quizzes').delete().eq('id', d.dataset.del); if (!error) d.closest('li').remove(); } };
  }
  async function make(id, p) {
    const n = N.get(id), qid = Store.id(); load(`Lecture de « ${n.title} »…`);
    try {
      const left = Moodle.todo(App.under(id)); if (left.length) await Moodle.files(new Set(left.map(x => x.id)), m => m && load(m));
      for (let i = 0; Store.pending && i < 20; i++) await wait(250);
      const {error} = await Cloud.from('quizzes').insert({user_id: Store.uid, id: qid, scope: id, title: n.title, wanted: p.count, options: {types: p.types, level: p.level, lang: p.lang}}); if (error) throw error;
      const {data: {session}} = await Cloud.auth.getSession();
      const r = await fetch('/api/quiz', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + session.access_token}, body: JSON.stringify({id: qid})}); if (!r.ok) throw 0;
      follow(qid);
    } catch { fail("Le quiz n'a pas pu être lancé. Réessaie dans un instant."); }
  }
  const load = m => dialog(`<div class="sec" style="gap:16px;justify-items:center;text-align:center;padding:20px 0" id="qLoad"><div class="orb" aria-hidden="true"></div><p role="status" style="margin:0">${esc(m)}</p><button data-close>Fermer</button></div>`);
  const fail = m => dialog(`<div class="sec" style="gap:16px"><h2>Pas de quiz</h2><p style="margin:0">${esc(m)}</p><div class="end"><button class="main" data-close>Compris</button></div></div>`);
  // Attend les premières questions, puis laisse les suivantes arriver pendant qu'on répond.
  async function follow(qid) {
    load('Préparation des questions…'); let q = null, here = null; const t0 = Date.now();
    const get = async () => { const {data} = await Cloud.from('quizzes').select('*').eq('id', qid).maybeSingle(); if (data) q = data; return data; };
    for (;;) {
      await get(); if (!$('#qLoad')) return; 
      if (q?.questions.length) break;
      if (q?.status === 'erreur') return fail(q.note || "Le quiz n'a pas pu être créé.");
      if (Date.now() - t0 > (q?.status === 'encours' ? 240e3 : 45e3)) return fail('La création prend trop de temps. Réessaie un peu plus tard.');
      await wait(2000);
    }
    here = play(q, q.questions.map((x, i) => i), false);
    while (q.status !== 'pret' && q.status !== 'erreur' && here.live()) { await wait(2500); const k = q.questions.length; if (await get() && q.questions.length > k) here.more(q); if (Date.now() - t0 > 14 * 60e3) break; }
    here.end(q);
  }

  /* ---------- Jouer ---------- */
  function play(q, order, again) {
    let i = 0, good = 0, wrong = [], done = again, waiting = false; const id = 'q' + Math.random().toString(36).slice(2), total = () => done ? order.length : Math.max(q.wanted, order.length);
    const draw = () => {
      const k = order[i], x = q.questions[k], shuffled = x.type === 'qcm' || x.type === 'multi' ? mix(x.choices) : null; let seq = x.type === 'ordre' ? mix(x.answers) : null; if (seq && seq.join('\n') === x.answers.join('\n')) seq.reverse();
      const rights = x.type === 'assoc' ? mix(x.pairs.map(p => p.right)) : null, one = x.type === 'qcm' || x.type === 'vf';
      const d = dialog(`<form id="${id}" class="quiz"><div class="top"><p>Question ${i + 1} sur ${total()} · ${TYPES[x.type][0]}</p><button type="button" class="ic" data-close aria-label="Quitter le quiz" title="Quitter">${ic('x')}</button></div><div class="bar" role="progressbar" aria-label="Progression" aria-valuemin="0" aria-valuemax="${total()}" aria-valuenow="${i}"><i style="width:${i / total() * 100}%"></i></div>
        <h2>${esc(x.question)}</h2><div class="ans">${one || shuffled ? (shuffled || ['Vrai', 'Faux']).map(c => `<label class="tick"><input type="${one ? 'radio' : 'checkbox'}" name="a" value="${esc(c)}"><span>${esc(c)}</span></label>`).join('')
        : x.type === 'texte' || x.type === 'trou' ? '<label>Ta réponse<input name="t" autocomplete="off" autocapitalize="none" enterkeyhint="done"></label>'
        : x.type === 'ouverte' ? '<label>Ta réponse<textarea name="t" rows="5"></textarea></label>'
        : x.type === 'assoc' ? x.pairs.map((p, j) => `<label class="duo"><span>${esc(p.left)}</span><select data-j="${j}"><option value="">Choisir…</option>${rights.map(r => `<option>${esc(r)}</option>`).join('')}</select></label>`).join('') : '<ol class="seq"></ol>'}</div>
        <div class="fix" role="status"></div><div class="end"><button class="main" id="qOk">Vérifier</button></div></form>`);
      const f = document.getElementById(id), sel = s => [...f.querySelectorAll(s)]; d.scrollTop = 0;
      if (seq) { const ol = f.querySelector('.seq'), li = () => { ol.innerHTML = seq.map((s, j) => `<li><span>${esc(s)}</span><button type="button" class="ic" data-m="${j},-1" aria-label="Monter" ${j ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg></button><button type="button" class="ic" data-m="${j},1" aria-label="Descendre" ${j < seq.length - 1 ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button></li>`).join(''); }; li(); ol.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; const [j, s] = b.dataset.m.split(',').map(Number); [seq[j], seq[j + s]] = [seq[j + s], seq[j]]; li(); const nb = ol.querySelector(`[data-m="${j + s},${s}"]`); (nb.disabled ? ol.querySelector(`[data-m="${j + s},${-s}"]`) : nb).focus(); }; }
      f.querySelector('input,textarea,select,.seq button')?.focus({preventScroll: true});
      let locked = false; const tell = m => { const x = f.querySelector('.fix'); x.className = 'fix on'; x.textContent = m; };
      f.onsubmit = e => {
        e.preventDefault(); if (locked) return; let ok = null;
        const val = sel('[name=a]:checked').map(c => c.value), txt = f.querySelector('[name=t]')?.value.trim();
        if ((one || shuffled) && !val.length) return tell('Choisis une réponse'); if (x.type === 'assoc' && sel('select').some(s => !s.value)) return tell('Associe chaque terme');
        if (one || shuffled) { ok = val.length === x.answers.length && val.every(v => x.answers.includes(v)); sel('[name=a]').forEach(c => { c.closest('label').classList.add(x.answers.includes(c.value) ? 'yes' : c.checked ? 'no' : 'off'); }); }
        else if (x.type === 'texte' || x.type === 'trou') ok = same(txt, x.answers);
        else if (x.type === 'assoc') { ok = true; sel('select').forEach(s => { const y = s.value === x.pairs[s.dataset.j].right; s.closest('label').classList.add(y ? 'yes' : 'no'); if (!y) ok = false; }); }
        else if (x.type === 'ordre') ok = seq.join('\n') === x.answers.join('\n');
        locked = true; sel('.ans input,.ans select,.ans textarea,.ans button').forEach(c => c.disabled = true);
        const right = x.type === 'assoc' ? x.pairs.map(p => `${p.left} → ${p.right}`).join('\n') : x.type === 'ordre' ? x.answers.map((a, j) => `${j + 1}. ${a}`).join('\n') : one || shuffled ? '' : x.answers[0];
        const fix = f.querySelector('.fix'), end = f.querySelector('.end'), nx = () => { if (ok) good++; else wrong.push(k); i++; step(); };
        const paint = () => { fix.className = 'fix on ' + (ok === null ? '' : ok ? 'good' : 'miss'); fix.innerHTML = `${ok === null ? '<b>Corrigé</b>' : `<b>${ok ? 'Bonne réponse' : txt || one || shuffled || !('t' in f.elements) ? 'Pas tout à fait' : 'Sans réponse'}</b>`}${right && ok !== true ? `<p class="pre">${esc(right)}</p>` : ''}${x.explanation ? `<p>${esc(x.explanation)}</p>` : ''}${x.source ? `<p class="mute">D'après : ${esc(x.source)}</p>` : ''}`;
          end.innerHTML = ok === null ? '<button type="button" data-r="0">Je ne savais pas</button><button type="button" class="main" data-r="1">Je savais</button>' : `${!ok && (x.type === 'texte' || x.type === 'trou') && txt ? '<button type="button" data-r="1">Compter juste</button>' : ''}<button type="button" class="main" data-next>${i + 1 < total() ? 'Suivante' : 'Voir mon score'}</button>`; end.querySelector('.main').focus({preventScroll: true}); fix.scrollIntoView({block: 'nearest'}); };
        end.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.r) { ok = b.dataset.r === '1'; nx(); } else if ('next' in b.dataset) nx(); }; paint();
      };
    };
    const step = () => { if (i < order.length) { waiting = false; draw(); } else if (!done) { waiting = true; load('Les questions suivantes arrivent…'); $('#qLoad').id = id; } else score(); };
    const score = async () => {
      const n = good + wrong.length, pc = Math.round(good / n * 100);
      dialog(`<div class="sec" style="gap:16px" id="${id}"><h2>${pc >= 80 ? 'Très bien' : pc >= 50 ? 'Bon début' : 'À retravailler'}</h2><p class="score">${good}<small> sur ${n}</small></p><p style="margin:0">${wrong.length ? `${wrong.length} question${wrong.length > 1 ? 's' : ''} à revoir.` : 'Aucune erreur.'}</p>${q.note ? `<p class="mute">${esc(q.note)}</p>` : ''}<div class="end"><button data-close>Terminer</button><button id="qAll">Tout refaire</button>${wrong.length ? '<button class="main" id="qErr">Revoir mes erreurs</button>' : ''}</div></div>`);
      $('#qAll').onclick = () => play(q, mix(q.questions.map((_, j) => j)), true); if ($('#qErr')) $('#qErr').onclick = () => play(q, mix(wrong), true);
      if (n >= q.questions.length) { q.results = [...q.results, {at: Date.now(), good, total: n}].slice(-30); const {error} = await Cloud.from('quizzes').update({results: q.results}).eq('id', q.id); if (error) toast("Ton score n'a pas pu être enregistré"); }
    };
    step();
    return {live: () => $('#dlg').open && !!document.getElementById(id), more(nq) { q = nq; for (let j = order.length; j < q.questions.length; j++) order.push(j); if (waiting) step(); }, end(nq) { q = nq; done = true; if (this.live() && waiting) step(); }};
  }
  return {setup, same};
})();
