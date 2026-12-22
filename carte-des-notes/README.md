# Le cerveau

Un cerveau 3D de milliers de particules où vivent matières, projets, dossiers, notes et fichiers.

- `graph.js` : le cerveau (particules WebGL2, noms sur canvas 2D, souris et doigts)
- `store.js` : enregistrement (base de l'artifact claude.ai, sinon `localStorage`)
- `app.js` : menu, note ouverte, ajout, import, recherche, Organiser, export en coffre Obsidian

Aucune compilation. En local : `python3 -m http.server` dans ce dossier.
Sans la base claude.ai, les notes restent dans le navigateur et l'envoi de fichiers (PDF, images) est désactivé.
