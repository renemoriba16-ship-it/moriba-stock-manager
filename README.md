# Moriba Stock Manager

Bienvenue dans le projet Moriba Stock Manager!

## Description

Ce projet est une application de gestion de stock.

## Installation

Pour installer ce projet, clonez le dépôt et installez les dépendances.

```bash
git clone https://github.com/renemoriba16-ship-it/moriba-stock-manager.git
cd moriba-stock-manager
```

## Utilisation

Utilisez les commandes disponibles pour gérer votre stock.

## Contribuer

Les contributions sont les bienvenues! N'hésitez pas à soumettre des pull requests.

## Licence

Ce projet est sous licence MIT.

## Équipe d'agents IA

Ce dépôt contient aussi une équipe de 5 agents pour Claude Code (`.claude/agents/`) :

| Agent | Rôle |
|---|---|
| `etudes` | Priorités, planning de révision, quiz |
| `mails` | Tri de Gmail et brouillons de réponse |
| `messages` | Réponses WhatsApp et privées à copier, suivi de l'assistant de la boutique |
| `chasseur-business` | Recherche d'idées avec preuves de demande |
| `verificateur` | Calculs, sources, légalité, verdict |

Ouvrir une nouvelle session Claude Code sur ce dépôt, puis écrire `/equipe`, `/equipe etudes`, `/equipe mails`, `/equipe message <texte reçu>`, `/equipe business` ou `/equipe tout`.

`.claude/hooks/garde_fou.py` demande l'accord de l'utilisateur avant les envois, suppressions et modifications faits par Gmail, Google Calendar, MyChatBot, Sent, Shopify et Supabase. Tests : `python3 -m unittest discover tests`.

Le dépôt est public : aucune donnée personnelle ne doit y être ajoutée.
