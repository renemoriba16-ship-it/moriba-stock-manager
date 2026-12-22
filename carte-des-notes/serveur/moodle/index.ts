// Fonction serveur « moodle » : connexion, liste des cours, copie d'un cours, copie d'un fichier, passage de nuit.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { build, courses, download, locate, login, readKey, Souci, ws } from "./moodle.mjs";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, x-client-info, apikey, content-type", "access-control-allow-methods": "POST" };
const say = (o: unknown, status = 200) => Response.json(o, { status, headers: CORS });
const must = (r: { data: any; error: any }) => { if (r.error) throw r.error; return r.data; };

async function account(uid: string) {
  const a = must(await db.from("moodle_accounts").select("site, moodle_user").eq("user_id", uid).maybeSingle());
  if (!a) throw new Souci("Connecte d'abord ton Moodle.", "relog");
  return { site: a.site as string, user: a.moodle_user as number, token: must(await db.rpc("moodle_token", { uid })) as string };
}
async function nodes(uid: string) {
  const all: any[] = [];
  for (let i = 0; ; i += 1000) { const l = must(await db.from("nodes").select("id, data").eq("user_id", uid).order("id").range(i, i + 999)); all.push(...l); if (l.length < 1000) return all; }
}
async function copy(uid: string, a: any, course: any) {
  const b = await build({ ...a, course, nodes: await nodes(uid) });
  if (!b) return 0;
  let made = 0;
  for (let i = 0; i < b.items.length; i += 200) made += must(await db.rpc("moodle_apply", { uid, items: b.items.slice(i, i + 200) }));
  must(await db.rpc("moodle_gone", { uid, seen: b.items.map((x: any) => x.id), courses: [String(course.id)] }));
  return made;
}
const done = (uid: string, summary: unknown, error: string | null = null) => db.from("moodle_accounts").update({ last_sync: new Date().toISOString(), last_error: error, ...(summary ? { summary } : {}) }).eq("user_id", uid);

async function night() {
  for (const { user_id: uid } of must(await db.from("moodle_accounts").select("user_id"))) {
    try {
      const a = await account(uid), list = await courses(a.site, a.token, a.user); let made = 0, bad = 0;
      for (const c of list) { try { made += await copy(uid, a, c); } catch (e) { if ((e as any).code === "relog") throw e; bad++; } }
      await done(uid, { courses: list.length, made, bad });
    } catch (e) { await done(uid, null, e instanceof Souci ? e.message : "La mise à jour de nuit a échoué."); }
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return say({ error: "non" }, 405);
  try {
    const key = req.headers.get("x-cron-key");
    if (key) {
      if (!must(await db.rpc("cron_ok", { k: key }))) return say({ error: "non" }, 401);
      // @ts-ignore fourni par Supabase
      EdgeRuntime.waitUntil(night()); return say({ ok: true });
    }
    const { data } = await db.auth.getUser((req.headers.get("authorization") || "").replace(/^Bearer /i, ""));
    const uid = data?.user?.id; if (!uid) return say({ error: "Reconnecte-toi au cerveau." }, 401);
    const q = await req.json();

    if (q.do === "site") return say(await locate(q.site));
    if (q.do === "connect") {
      const { site, name } = await locate(q.site);
      const token = q.key ? readKey(q.key) : await login(site, String(q.username || ""), String(q.password || ""));
      const me = await ws(site, token, "core_webservice_get_site_info");
      must(await db.rpc("moodle_link", { uid, p_site: site, p_name: name, p_user: me.userid, p_full: me.fullname, p_token: token }));
      return say({ ok: true, name, full: me.fullname });
    }
    if (q.do === "leave") { must(await db.from("moodle_accounts").delete().eq("user_id", uid)); return say({ ok: true }); }
    const a = await account(uid);
    if (q.do === "courses") return say({ courses: await courses(a.site, a.token, a.user) });
    if (q.do === "course") {
      const c = (await courses(a.site, a.token, a.user)).find((x: any) => x.id === q.id);
      if (!c) throw new Souci("Tu n'es plus inscrit à ce cours.");
      return say({ made: await copy(uid, a, c) });
    }
    if (q.do === "end") { must(await done(uid, { courses: Number(q.courses) || 0, made: Number(q.made) || 0, bad: Number(q.bad) || 0 })); return say({ ok: true }); }
    if (q.do === "file") {
      const n = must(await db.from("nodes").select("data").eq("user_id", uid).eq("id", String(q.id)).maybeSingle()), m = n?.data?.moodle;
      if (!m?.src) throw new Souci("Fichier introuvable.");
      const f = await download(a.site, a.token, m.src), path = `${uid}/${String(q.id).replace(/[^\w-]/g, "")}`;
      // Une page web du cours ne doit jamais s'exécuter : elle est servie comme du texte.
      const type = /html|xml|svg|script/.test(f.type) && !/officedocument/.test(f.type) ? "text/plain" : f.type;
      must(await db.storage.from("files").upload(path, f.data, { contentType: type, upsert: true }));
      return say({ id: path, size: f.data.length, type, at: m.modified || 0 });
    }
    return say({ error: "Demande inconnue." }, 400);
  } catch (e) {
    if (e instanceof Souci) return say({ error: e.message, code: (e as any).code }, 422);
    console.error((e as any)?.message || "erreur"); // jamais la clé ni le mot de passe
    return say({ error: "Ça n'a pas marché. Réessaie dans un instant." }, 500);
  }
});
