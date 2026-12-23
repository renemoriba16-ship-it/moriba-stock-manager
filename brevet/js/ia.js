// Nova, la prof IA. Tout passe par ici : pour héberger la plateforme ailleurs, il suffit de remplacer demande() et json().
const IA = (() => {
  let s; const REGLES = `Tu es Nova, la robote guide d'une plateforme de révision. Tu parles à ${ELEVE.prenom}, élève de 3e (programme français, cycle 4) qui prépare le diplôme national du brevet 2027.
Règles : réponds en français simple et chaleureux, tutoie, sois courte (150 mots maximum sauf demande contraire), n'utilise pas de formules flatteuses. N'accorde rien au masculin ou au féminin pour parler de l'élève : tourne la phrase autrement.
Ne fais pas les devoirs à sa place : donne un indice ou la première étape, pose une question, puis corrige. Quand l'élève a essayé, montre la méthode complète.
Reste au niveau du collège. Si tu n'es pas certaine d'un fait, dis-le. Écris les maths en texte simple (x², √, /), jamais en LaTeX. Mise en forme : gras avec ** et listes avec - uniquement.
Reste sur l'école. Si l'élève parle d'un danger, de harcèlement ou d'un grand mal-être, réponds avec douceur et invite à en parler tout de suite à un adulte de confiance. Ne demande jamais d'informations personnelles.`;
  const MSG = { not_granted: 'Nova n’est pas activée : autorise l’IA quand la page le demande, puis réessaie.', rate_limited: 'Nova a beaucoup répondu. Réessaie dans quelques minutes.' };
  const prise = async () => { if (s === undefined) s = window.claude ? await claude.use('sample').catch(() => null) : null; if (!s) throw { message: 'Nova ne peut pas répondre ici : ouvre la page sur claude.ai avec un compte.' }; return s; };
  const erreur = e => MSG[e && e.code] || (e && !e.code && e.message) || 'Nova n’a pas pu répondre. Réessaie.';
  return {
    erreur,
    async demande(tours, o = {}) { const f = await prise(); const t = tours.map(x => ({ ...x })); t[0].content = REGLES + '\n\n' + (o.contexte || '') + '\n\nMessage : ' + t[0].content; const { contexte, ...reste } = o; return (await f(t, { cache: false, ...reste })).text; },
    async json(p) { const f = await prise(); return f.json(REGLES + '\n\n' + p, { cache: false }); },
    async images() { try { const f = await prise(); return !!(await f.limits()).images; } catch (e) { return false; } }
  };
})();
const Voix = (() => {
  let t, demandee; const fr = () => window.speechSynthesis && speechSynthesis.getVoices().find(v => /^fr/i.test(v.lang));
  const prise = async () => { if (!demandee) demandee = window.claude ? claude.use('tts').catch(() => null) : Promise.resolve(null); return t = await demandee; };
  prise();
  return {
    async dire(txt, rate = 1) {
      if (await prise()) return t.speak(txt.slice(0, 1990), { rate, language: 'fr' });
      if (!fr()) throw new Error('voix'); speechSynthesis.cancel();
      return new Promise((ok, ko) => { const u = new SpeechSynthesisUtterance(txt); u.lang = 'fr-FR'; u.voice = fr(); u.rate = rate; u.onend = ok; u.onerror = ko; speechSynthesis.speak(u); });
    },
    stop() { try { t ? t.stop() : window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} }
  };
})();
