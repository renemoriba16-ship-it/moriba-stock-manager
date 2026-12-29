import { adminDb, env, HttpError, json, must, push, serve } from "../_shared/common.ts";
import { syncAll } from "../_shared/google.ts";

// Appelée par pg_cron : "reminders" toutes les 5 minutes, "sync" toutes les 30 minutes.
serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== env("CRON_SECRET")) throw new HttpError(401, "Non autorisé.");
  const admin = adminDb();
  const { job } = await req.json();
  if (job === "sync") {
    const accounts = must(await admin.from("google_accounts").select("user_id"));
    for (const a of accounts) {
      try { await syncAll(admin, a.user_id); }
      catch (e) { await admin.from("google_accounts").update({ last_error: e instanceof HttpError ? e.message : "Erreur de synchronisation." }).eq("user_id", a.user_id); }
    }
    return json({ accounts: accounts.length });
  }
  const due = must(await admin.rpc("due_reminders")) as { event_id: string; user_id: string; title: string; course: string; starts_at: string; minutes: number }[];
  let sent = 0;
  for (const r of due) {
    const left = Math.max(1, Math.round((+new Date(r.starts_at) - Date.now()) / 60000));
    const when = left >= 2880 ? `dans ${Math.round(left / 1440)} jours` : left >= 90 ? `dans ${Math.round(left / 60)} h` : `dans ${left} min`;
    // Marqué comme envoyé seulement si un téléphone l'a reçu, sinon on réessaie pendant une heure.
    if (await push(admin, r.user_id, r.title, `${r.course ? r.course + ", " : ""}${when}`, "#/fac")) {
      await admin.from("sent_reminders").upsert({ event_id: r.event_id, minutes: r.minutes, starts_at: r.starts_at });
      sent++;
    }
  }
  return json({ due: due.length, sent });
});
