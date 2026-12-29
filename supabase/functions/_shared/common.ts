import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.121.0";
import Anthropic from "npm:@anthropic-ai/sdk@1.25.0";
import webpush from "npm:web-push@4.0.0";

export type DB = SupabaseClient;
export const env = (k: string): string => {
  const v = Deno.env.get(k);
  if (!v) throw new HttpError(503, `Réglage manquant sur le serveur : ${k}`);
  return v;
};
export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const cors = () => ({
  "Access-Control-Allow-Origin": Deno.env.get("APP_URL")?.replace(/\/$/, "") ?? "null",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
});
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(), "Content-Type": "application/json" } });

/** Enveloppe commune : CORS et erreurs lisibles, sans fuite de détails internes. */
export const serve = (handler: (req: Request) => Promise<Response>) =>
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: cors() });
    try {
      return await handler(req);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      if (e instanceof Anthropic.AuthenticationError) return json({ error: "La clé API Claude est refusée." }, 502);
      if (e instanceof Anthropic.RateLimitError) return json({ error: "Claude est très sollicité, réessaie dans une minute." }, 429);
      if (e instanceof Anthropic.APIError) { console.error(e); return json({ error: "Claude n'a pas pu répondre. Vérifie le crédit de ta clé API." }, 502); }
      console.error(e);
      return json({ error: "Erreur du serveur. Réessaie." }, 500);
    }
  });

export const adminDb = (): DB =>
  createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

/** Vérifie la session ET que c'est bien le propriétaire : personne d'autre ne peut dépenser la clé API. */
export async function requireOwner(req: Request): Promise<{ db: DB; userId: string }> {
  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.replace(/^Bearer /, "");
  if (!token) throw new HttpError(401, "Connecte-toi d'abord.");
  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), {
    global: { headers: { Authorization: authorization } }, auth: { persistSession: false },
  });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Session expirée, reconnecte-toi.");
  if (data.user.email?.toLowerCase() !== env("OWNER_EMAIL").toLowerCase()) throw new HttpError(403, "Compte non autorisé.");
  return { db, userId: data.user.id };
}

export function must<T>(r: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (r.error) throw new Error(r.error.message);
  return r.data as NonNullable<T>;
}

export const claude = () => new Anthropic({ apiKey: env("ANTHROPIC_API_KEY") });
export const MODEL = Deno.env.get("AGENT_MODEL") ?? "claude-opus-5-6";
export const TRIAGE_MODEL = Deno.env.get("TRIAGE_MODEL") ?? MODEL;
/** Si un filtre de sécurité refuse à tort, l'API réessaie seule avec un autre modèle (absent sur Haiku). */
export const fallback = (model: string) =>
  model.includes("haiku") ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

export async function push(admin: DB, userId: string, title: string, body: string, url: string) {
  webpush.setVapidDetails(env("APP_URL"), env("VAPID_PUBLIC_KEY"), env("VAPID_PRIVATE_KEY"));
  const subs = must(await admin.from("push_subscriptions").select("endpoint, keys").eq("user_id", userId));
  let sent = 0;
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify({ title, body, url }), { TTL: 3600, urgency: "high" });
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
      else console.error("push", code);
    }
  }
  return sent;
}
