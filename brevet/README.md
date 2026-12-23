# Galaxie 3e

Plateforme de révision du brevet : une planète 3D par matière, des leçons pas à pas, des quiz et une prof IA.

- **Démarrer** : copier `js/config.exemple.js` en `js/config.js`, y mettre le prénom, puis `python3 -m http.server` dans ce dossier. `js/config.js` n'est pas suivi par git : ce dépôt est public.
- **Ajouter un cours** : compléter un chapitre dans `cours/*.js` (format décrit dans `cours/_base.js`). La bonne réponse d'un quiz s'écrit toujours en premier.
- **Jeux de tri** : `cours/jeux.js`. **Schémas** : `js/figures.js`. **Planètes** : `STYLE` et `DEC` dans `js/monde.js`.
- **IA et mémoire** : `js/ia.js` et `js/etat.js` utilisent les fonctions de claude.ai. Pour héberger ailleurs, ce sont les deux seuls fichiers à remplacer.
