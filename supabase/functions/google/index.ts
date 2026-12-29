import { adminDb, env, HttpError, json, must, requireOwner, serve } from "../_shared/common.ts";
import { createDraft, redirectUri, SCOPES, syncAll, tokenRequest } from "../_shared/google.ts";

// verify_jwt = false : Google rappelle cette adresse sans jeton. Chaque POST vérifie la session lui-même.
serve(async (req) => {
  const admin = adminDb();
  if (req.method === "GET") {
    const q = new URL(req.url).searchParams;
    const back = (r: string) => new Response(null, { status: 302, headers: { Location: `${env("APP_URL").replace(/\/$/, "")}/#/reglages?google=${r}` } });
    const { data: st } = await admin.from("oauth_states").delete().eq("state", q.get("state") ?? "").select("user_id, created_at").maybeSingle();
    if (!st || Date.now() - +new Date(st.created_at) > 6e5 || !q.get("code")) return back("refuse");
    try {
      const t = await tokenRequest({ grant_type: "authorization_code", code: q.get("code")!, redirect_uri: redirectUri() });
      if (!t.refresh_token) return back("refuse");
      must(await admin.from("google_accounts").upsert({ user_id: st.user_id, refresh_token: t.refresh_token, last_error: "" }).select("user_id"));
      return back("ok");
    } catch (e) { console.error(e); return back("refuse"); }
  }

  const { userId } = await requireOwner(req);
  const b = await req.json().catch(() => ({}));
  switch (b.action) {
    case "status": {
      const { data } = await admin.from("google_accounts").select("last_sync, last_error").eq("user_id", userId).maybeSingle();
      return json({ connected: !!data, ...data });
    }
    case "connect": {
      const state = crypto.randomUUID() + crypto.randomUUID();
      must(await admin.from("oauth_states").insert({ state, user_id: userId }).select("state"));
      const q = new URLSearchParams({ client_id: env("GOOGLE_CLIENT_ID"), redirect_uri: redirectUri(), response_type: "code", scope: SCOPES, access_type: "offline", prompt: "consent", state });
      return json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${q}` });
    }
    case "sync": return json(await syncAll(admin, userId));
    case "draft":
      if (typeof b.mail_id !== "string" || typeof b.body !== "string" || !b.body.trim()) throw new HttpError(400, "La réponse est vide.");
      await createDraft(admin, userId, b.mail_id, b.body);
      return json({ ok: true });
    default: throw new HttpError(400, "Action inconnue.");
  }
});
