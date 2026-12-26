# 👁️ Don't Wake the Giant! — guide

**Le jeu :** faufile-toi dans la vallée d'un géant endormi, attrape une créature, ramène-la à ta base : elle rapporte de l'argent chaque seconde. Quand le géant ouvre les yeux, **plus personne ne bouge**. Les autres joueurs peuvent voler tes créatures ; tu te défends à coups d'oreiller.

## 1. Tester (5 min)
1. Installe [Roblox Studio](https://create.roblox.com) (Windows ou Mac).
2. Ouvre `build/DontWakeTheGiant.rbxlx`.
3. Appuie sur **Play (F5)**. La carte est construite par le code : il est normal que la scène soit vide avant.
4. Dans Studio, les achats sans ID sont **gratuits**, pour tout essayer.
5. Pour tester le vol : onglet *Test* → 2 joueurs → *Start*.

À vérifier toi-même, car je n'ai pas pu lancer Studio : les sons, la sensation de déplacement, l'animation de l'oreiller, le rendu du nouveau décor (relief, lumières, fluidité) et l'affichage sur téléphone (*Test → Device*).

## 2. Publier
1. *File → Publish to Roblox*.
2. *Game Settings* :
   - **Security** : active *Enable Studio Access to API Services* (sauvegardes dans Studio).
   - **Avatar** : R15.
   - **Places** : **8 joueurs maximum** (il y a 8 bases).
3. Ajoute `marketing/icon.png` et `marketing/thumbnail.png`. Elles viennent de la démo navigateur : remplace-les par de vraies captures du jeu Roblox dès que possible, pour que l'image corresponde à ce que voient les joueurs.
4. Remplis le questionnaire de maturité, puis passe le jeu en public.

Roblox a durci en 2026 les conditions pour publier, surtout pour toucher les moins de 16 ans : vérification d'âge ou d'identité, double authentification, et abonnement Roblox Plus/Premium selon les sources. Lis la [page officielle](https://en.help.roblox.com/hc/en-us/articles/203313890-How-to-Publish-Public-Experiences-on-Roblox) avant de payer quoi que ce soit.

## 3. Activer l'argent
Sur [create.roblox.com](https://create.roblox.com) → ton jeu → *Monetization*, crée les articles, puis colle chaque ID dans `src/shared/Config.luau` (dans Studio : *ReplicatedStorage → Shared → Config*). Republie ensuite.

| Type | Clé | Effet | Prix conseillé (R$) |
|---|---|---|---|
| Pass | Starter | Sir Pillowton + $5K | 99 |
| Pass | DoubleCash | Argent x2 | 249 |
| Pass | AutoCollect | Collecte automatique | 149 |
| Pass | ExtraSlots | +2 places | 199 |
| Pass | LongLock | Verrou de 100 s | 99 |
| Pass | VIP | +20 %, nom et oreiller dorés | 399 |
| Produit | WakeGiant | Réveille le géant pour tous | 29 |
| Produit | SleepGiant | Endort le géant 60 s | 49 |
| Produit | CashSmall / Medium / Large | Argent du jeu | 25 / 79 / 299 |

Les prix sont des points de départ, à ajuster selon tes statistiques. Tant qu'un ID vaut 0, le bouton affiche « Bientôt ».

**Aucun achat n'est aléatoire**, volontairement : les achats au hasard imposent d'afficher les probabilités et sont [interdits à certains joueurs](https://create.roblox.com/docs/production/monetization/paid-random-items). Si tu ajoutes un jour des œufs ou de la chance payante, lis cette page d'abord.

## 4. Combien ça peut rapporter ?
Le taux DevEx rapporté est de 0,0038 $ par Robux gagné, avec un minimum de 30 000 Robux (environ 114 $), et il faut avoir au moins 13 ans. Roblox prélève sa part avant (environ 30 % sur les passes et produits). Vérifie les chiffres sur la page DevEx officielle.

**Rien n'est garanti** : la plupart des jeux Roblox gagnent très peu. Ce qui fait la différence, c'est ce que tu fais après la sortie.

## 5. Plan de lancement
1. **Avant** : fais jouer 5 à 10 personnes sans rien leur expliquer. Regarde où elles bloquent.
2. **Vidéos courtes** (TikTok, Shorts), le meilleur levier gratuit : quelqu'un qui se fait repérer à 2 studs de sa base, un vol réussi, un ami qui paie pour réveiller le géant. Finis par un code cadeau.
3. **Petite publicité Roblox** pour tester l'icône et la miniature, seulement si les joueurs restent.
4. **Surveille** dans *Analytics* : le tutoriel (5 étapes déjà suivies), la durée de session, le retour le lendemain (D1). Corrige la rétention **avant** de pousser les ventes.
5. **Une mise à jour par semaine** : 2 à 4 créatures et un nouveau code.

## 6. Modifier le jeu
- **Réglages** (prix, géant, codes, événements, zones) : `src/shared/Config.luau`
- **Nouvelle créature** : copie une ligne de `src/shared/Creatures.luau`. Ne renomme jamais un `id` existant, il est dans les sauvegardes.
- **Textes EN/FR** : `src/shared/Locale.luau`

⚠️ Choisis une seule méthode : soit tu modifies dans Studio, soit tu modifies ces fichiers et tu reconstruis avec `rojo build default.project.json -o build/DontWakeTheGiant.rbxlx`.

Tests (avec [Lune](https://lune-org.github.io/docs)) : `lune run tests/run.luau` ; rythme de progression : `lune run tests/balance.luau`.

## 7. Démo navigateur
`web/index.html` est une démo solo jouable sur téléphone, avec le même décor et les mêmes formules. Les autres joueurs y sont simulés et il n'y a pas de boutique. Après un changement de carte ou de créatures : `lune run tests/export_web.luau`.
