# Le cerveau

Appli d'étude : matières, dossiers, notes, fichiers et projets dans un cerveau de particules, cours Moodle synchronisés, quiz créés par IA.

- `public/` : l'appli (sans étape de construction). `graph.js` le cerveau, `store.js` les données et la copie hors ligne, `app.js` l'interface, `moodle.js`, `quiz.js`, `compte.js`.
- `netlify/functions/quiz.mts` : crée les questions en arrière-plan. `netlify/lib/sources.mjs` lit les PDF, Word et PowerPoint.
- `serveur/` : fonctions Supabase `compte` (inscription sur invitation) et `moodle` (connexion, copie des cours, passage de nuit).

La clé Moodle est chiffrée côté serveur. Le mot de passe Moodle n'est jamais enregistré.
