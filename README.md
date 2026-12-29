# Moriba Agent

Assistant personnel sur iPhone : mails, ventes de maillots, échéances de la fac, réponses WhatsApp et création de sites.

- `app/` : l'application (HTML, CSS, JavaScript, sans étape de compilation). S'installe depuis Safari.
- `supabase/` : base de données et trois fonctions serveur (`agent`, `google`, `cron`).
- `tests/` : `npm install && npm test`.

Lancer sur un ordinateur : `npm start`, puis http://localhost:8080.

## Deux modes

**Local** (par défaut) : tant que `app/js/config.js` est vide, tout reste sur le téléphone. Ventes, stock, statistiques, échéances, export vers le calendrier et réponses types par mots-clés fonctionnent. Il n'y a ni IA, ni Gmail, ni notification.

**Connecté** : ajoute l'IA, Gmail, Google Agenda, les notifications et la sauvegarde.

## Passer en mode connecté

1. **Supabase** : créer un projet, appliquer `supabase/migrations`, créer ton compte dans Authentication, puis désactiver les inscriptions.
2. **Secrets** des fonctions (Edge Functions > Secrets). Ne jamais les mettre dans ce dépôt, qui est public :

   | Nom | Valeur |
   |---|---|
   | `OWNER_EMAIL` | Ton email : seul ce compte peut utiliser l'agent |
   | `APP_URL` | Adresse de l'appli, sans `/` final |
   | `ANTHROPIC_API_KEY` | Clé de platform.claude.com, avec un plafond de dépense |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Identifiant OAuth « Application Web » |
   | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | `npx web-push generate-vapid-keys` |
   | `CRON_SECRET` | Longue valeur aléatoire |
   | `AGENT_MODEL`, `TRIAGE_MODEL` | Facultatifs, pour changer de modèle |

3. **Fonctions** : `supabase functions deploy`.
4. **Google Cloud** : activer Gmail API et Google Calendar API. URI de redirection : `https://<projet>.supabase.co/functions/v1/google`. En mode « Test », Google déconnecte l'appli tous les 7 jours ; passer l'écran de consentement en « Production » l'évite (un avertissement « appli non validée » s'affiche à la connexion).
5. **Tâches planifiées** : activer `pg_cron` et `pg_net`, puis dans l'éditeur SQL :

   ```sql
   select vault.create_secret('<CRON_SECRET>', 'cron_secret');
   select cron.schedule('rappels', '*/5 * * * *', $$ select net.http_post('https://<projet>.supabase.co/functions/v1/cron', '{"job":"reminders"}'::jsonb, headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select decrypted_secret from vault.decrypted_secrets where name='cron_secret'))) $$);
   select cron.schedule('synchro', '*/30 * * * *', $$ select net.http_post('https://<projet>.supabase.co/functions/v1/cron', '{"job":"sync"}'::jsonb, headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select decrypted_secret from vault.decrypted_secrets where name='cron_secret')), timeout_milliseconds := 120000) $$);
   ```

6. **Appli** : remplir les trois valeurs publiques de `app/js/config.js`, puis héberger le dossier `app/`.

## Ce que l'agent ne fait pas

Il n'envoie aucun message et ne supprime rien : il prépare des brouillons Gmail et des textes WhatsApp, tu valides.
