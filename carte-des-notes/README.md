# Carte des notes

Carte de notes animée, dans l'esprit de la vue graphe d'Obsidian : matières, dossiers, notes et fichiers.

- `graph.js` : la carte (forces d3, dessin sur canvas, souris et doigts)
- `store.js` : enregistrement (base de l'artifact claude.ai, sinon `localStorage`)
- `app.js` : menu, note ouverte, ajout, import, recherche, Organiser, export en coffre Obsidian

Aucune compilation. En local : `python3 -m http.server` dans ce dossier.
Sans la base claude.ai, les notes restent dans le navigateur et l'envoi de fichiers (PDF, images) est désactivé.
