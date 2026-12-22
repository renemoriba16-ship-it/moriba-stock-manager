// Entrée dans l'appli : connexion, création du compte avec une invitation, sortie.
{
const {$, esc, dialog, toast} = App; let inside = null;
const code = new URLSearchParams(location.hash.slice(1)).get('code') || ''; if (code) history.replaceState(null, '', location.pathname);
function gate(create = !!code) {
  const g = $('#gate'); g.hidden = false; $('#side').inert = $('#stage').inert = true;
  g.innerHTML = `<form><h1>Le cerveau</h1><p class="mute">${create ? 'Crée ton compte. Tes notes t\'attendent déjà à l\'intérieur.' : 'Connecte-toi pour retrouver tes cours.'}</p>
    ${create ? `<label>Code d'invitation<input id="gC" required autocomplete="off" autocapitalize="none" value="${esc(code)}"></label>` : ''}<label>E-mail<input id="gE" type="email" required autocomplete="username"></label><label>Mot de passe<input id="gP" type="password" required minlength="${create ? 10 : 1}" autocomplete="${create ? 'new-password' : 'current-password'}"></label>${create ? '<p class="mute">10 caractères au moins. Garde-le bien, il ouvre le cerveau sur tous tes appareils.</p>' : ''}
    <p class="bad" role="alert" hidden></p><button class="main">${create ? 'Créer mon compte' : 'Se connecter'}</button><button type="button" id="gS">${create ? 'J\'ai déjà un compte' : 'J\'ai un code d\'invitation'}</button></form>`;
  const bad = g.querySelector('.bad'); $('#gS').onclick = () => gate(!create);
  g.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const b = g.querySelector('.main'), email = $('#gE').value.trim(), password = $('#gP').value; b.disabled = true; bad.hidden = true;
    try {
      if (create) await Store.call('compte', {code: $('#gC').value.trim(), email, password});
      const {data, error} = await Cloud.auth.signInWithPassword({email, password});
      if (error) throw new Error(error.code === 'invalid_credentials' ? 'E-mail ou mot de passe incorrect.' : navigator.onLine ? 'Connexion impossible. Réessaie dans un instant.' : 'Tu es hors ligne.');
      enter(data.user.id);
    } catch (e) { bad.textContent = e.message; bad.hidden = false; b.disabled = false; }
  };
}
async function enter(uid) {
  if (inside === uid) return; inside = uid; try { localStorage.setItem('cerveau-uid', uid); } catch {}
  $('#gate').hidden = true; $('#gate').innerHTML = ''; $('#side').inert = $('#stage').inert = false;
  await App.start(uid); Moodle.start();
}
async function leave() {
  inside = null; try { localStorage.removeItem('cerveau-uid'); } catch {}
  Moodle.stop(); App.shut(); await Store.close(); App.refresh(); gate(false);
}
$('#out').onclick = () => {
  App.flush(); const p = Store.pending;
  dialog(`<div class="sec" style="gap:16px"><h2>Se déconnecter ?</h2><p style="margin:0">${p ? `${p} modification${p > 1 ? 's ne sont' : ' n\'est'} pas encore envoyée${p > 1 ? 's' : ''} et ser${p > 1 ? 'ont perdues' : 'a perdue'}.` : 'Tes notes restent dans ton compte. La copie gardée sur cet appareil est effacée.'}</p><div class="end"><button data-close>Rester</button><button class="main" id="oGo">Se déconnecter</button></div></div>`);
  $('#oGo').onclick = async () => { $('#dlg').close(); await Cloud.auth.signOut({scope: 'local'}); if (inside) leave(); };
};
Cloud.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_OUT' && inside) setTimeout(() => { if (inside) { leave(); toast('Reconnecte-toi pour continuer'); } }); });
(async () => {
  const {data: {session}} = await Cloud.auth.getSession(); let was = null; try { was = localStorage.getItem('cerveau-uid'); } catch {}
  if (session) enter(session.user.id); else if (was && !navigator.onLine) enter(was); else gate();
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
}
