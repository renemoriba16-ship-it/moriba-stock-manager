// Crée un compte seulement avec un code d'invitation valable, puis y copie les notes préparées.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, x-client-info, apikey, content-type", "access-control-allow-methods": "POST" };
const say = (o: unknown, status = 200) => Response.json(o, { status, headers: CORS });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    const q = await req.json(), code = String(q.code || "").trim(), email = String(q.email || "").trim().toLowerCase(), password = String(q.password || "");
    if (!/^\S+@\S+\.\S+$/.test(email)) return say({ error: "Cette adresse e-mail n'est pas valide." }, 422);
    if (password.length < 10) return say({ error: "Choisis un mot de passe d'au moins 10 caractères." }, 422);
    const ok = await db.rpc("invite_reserve", { code, mail: email }); if (ok.error) throw ok.error;
    if (!ok.data) return say({ error: "Ce code d'invitation n'est pas valable, ou il a déjà servi." }, 422);
    const u = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (u.error) return say({ error: u.error.code === "email_exists" ? "Un compte existe déjà avec cette adresse." : u.error.code === "weak_password" ? "Ce mot de passe est trop simple." : "Le compte n'a pas pu être créé." }, 422);
    const f = await db.rpc("invite_finish", { code, uid: u.data.user.id }); if (f.error) throw f.error;
    return say({ ok: true });
  } catch (e) { console.error((e as any)?.message || "erreur"); return say({ error: "Ça n'a pas marché. Réessaie dans un instant." }, 500); }
});
