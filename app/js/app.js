import { CONFIG } from "./config.js";
import { call, clearExamples, cloud, data, db, exportJson, importJson, init, reload, saveSettings, sb, settings } from "./store.js";
import * as V from "./views.js";
import { html, ics, money, norm, shareFile, toast } from "./util.js";

const $ = (s) => document.querySelector(s);
const view = $("#view"), sheet = $("#sheet"), storyEl = $("#story");
let ready = false;
const route = () => location.hash.replace(/^#\/?/, "").split("?")[0];
const find = (t, id) => data[t].find((x) => x.id === id);

function render(animate = false) {
  const r = route(), page = ready ? V.routes[r] ?? V.routes[""] : V.login;
  view.innerHTML = page();
  view.classList.toggle("enter", animate);
  view.dataset.page = r;
  $("#tabs").hidden = !ready;
  $("#tabs").innerHTML = html`${V.TABS.map(([k, l, i]) => html`<a href="#/${k}" ${k === r && html`aria-current="page"`}>${V.icon(i)}<span>${l}</span></a>`)}`;
  if (animate) countUp();
  if (r === "agent" && ready && cloud) scrollTo(0, document.body.scrollHeight);
}
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function countUp() {
  const el = $("[data-count]"); if (!el || calm()) return;
  const end = +el.dataset.count, t0 = performance.now(), final = el.textContent;
  const step = (t) => { const k = Math.min(1, (t - t0) / 700); el.textContent = k === 1 ? final : money(Math.round(end * (1 - (1 - k) ** 3)), settings.currency); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function open(title, body) {
  sheet.innerHTML = html`<div class="sh"><h2>${title}</h2><button class="round" data-act="close" aria-label="Fermer">${V.icon("x")}</button></div>${body}`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
const close = () => sheet.open && sheet.close();

/* ---------- Résumé animé ---------- */
let story = null;
function showStory(i) {
  clearTimeout(story?.timer);
  if (i >= story.all.length) return endStory();
  story.i = Math.max(0, i);
  storyEl.innerHTML = V.slide(story.all[story.i], story.i, story.all);
  if (!calm()) story.timer = setTimeout(() => showStory(story.i + 1), 6000);
}
function endStory() { clearTimeout(story?.timer); storyEl.hidden = true; storyEl.innerHTML = ""; story = null; view.inert = false; $('[data-act="story"]')?.focus(); }

async function buildSite(id) {
  const s = find("sites", id); if (s) s.status = "encours";
  if (route() === "sites") render();
  try { await call("agent", { action: "site", id }); toast("Ton site est prêt"); } finally { await reload("sites"); if (route() === "sites") render(); }
}
async function send(message) {
  if (V.chatState.busy) return;
  Object.assign(V.chatState, { busy: true, pending: message }); render();
  try {
    const { changed } = await call("agent", { action: "chat", message });
    await reload();
    if (changed.includes("creer_site")) for (const s of data.sites.filter((x) => x.status === "attente")) buildSite(s.id).catch((e) => toast(e.message, true));
  } catch (e) {
    V.chatState.busy = false; render();
    const box = $(".composer textarea"); if (box) box.value = message; // ne pas perdre le message
    throw e;
  }
  V.chatState.busy = false; render();
}
const copy = async (t) => { await navigator.clipboard.writeText(t); toast("Copié"); };

async function enablePush() {
  if (!("PushManager" in window)) throw new Error("Ajoute d'abord l'appli à l'écran d'accueil, puis ouvre-la depuis son icône.");
  if (!CONFIG.vapidPublicKey) throw new Error("La clé de notifications manque dans config.js.");
  if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications refusées. Autorise-les dans Réglages iPhone, Notifications, Moriba.");
  const reg = await navigator.serviceWorker.ready;
  const key = Uint8Array.from(atob(CONFIG.vapidPublicKey.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const s = (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })).toJSON();
  const { error } = await sb.from("push_subscriptions").upsert({ endpoint: s.endpoint, keys: s.keys });
  if (error) throw new Error(error.message);
  toast("Notifications activées");
}

/* ---------- Actions ---------- */
const actions = {
  close, story() { story = { all: V.slides(), i: 0 }; storyEl.hidden = false; view.inert = true; showStory(0); storyEl.querySelector(".close").focus(); },
  "story-next": () => showStory(story.i + 1), "story-prev": () => showStory(story.i - 1), "story-close": endStory,
  clear() { if (confirm("Effacer les exemples et partir de zéro ?")) { clearExamples(); render(true); } },
  cat(id) { V.setMailCat(id); render(); }, period(id) { V.setPeriod(+id); render(true); },
  mail(id) { const x = find("mails", id); open(x.subject, V.mailSheet(x)); },
  async "mail-done"(id) { const x = find("mails", id); await db.update("mails", id, { status: x.status === "traite" ? "nouveau" : "traite" }); close(); render(); },
  async sync() {
    toast("Synchronisation en cours");
    const r = await call("google", { action: "sync" }); await reload("mails", "events"); render();
    if (r.errors.length) throw new Error(r.errors.join(" "));
    toast(r.mails.added ? `${r.mails.added} mails triés${r.mails.remaining ? `, encore ${r.mails.remaining} à trier` : ""}` : "Tout est à jour");
  },
  sale() { data.products.some((p) => p.stock > 0) ? open("Nouvelle vente", V.saleForm()) : open("Ajoute d'abord un maillot", V.productForm()); },
  "sale-open"(id) { open("Vente", V.saleSheet(find("sales", id))); },
  async "sale-paid"(id) { await db.update("sales", id, { paid: !find("sales", id).paid }); close(); render(); },
  product(id) { open(id ? "Modifier le maillot" : "Nouveau maillot", V.productForm(id ? find("products", id) : {})); },
  event(id) { const e = id && find("events", id); open(e ? e.title : "Nouvelle échéance", V.eventForm(e || {})); },
  async "event-done"(id) { const done = !find("events", id).done; await db.update("events", id, { done }); toast(done ? "Bien joué, c'est fait" : "Remis dans l'agenda"); render(); },
  async ics(id) { const e = find("events", id); await shareFile("echeance.ics", "text/calendar", ics(e)); },
  async del(id, el) { if (!confirm("Confirmer la suppression ?")) return; await db.remove(el.dataset.table, id); close(); render(); toast("Supprimé"); },
  template(id) { open(id ? "Modifier la réponse" : "Nouvelle réponse", V.templateForm(id ? find("templates", id) : {})); },
  "wa-copy": () => copy($("#draft").value), "wa-open": () => { location.href = `https://wa.me/?text=${encodeURIComponent($("#draft").value)}`; },
  site(id) { const s = find("sites", id); open(s.title, V.siteSheet(s)); },
  async "site-build"(id) { close(); await buildSite(id); },
  "site-share"(id) { const s = find("sites", id); return shareFile(norm(s.title).replace(/[^a-z0-9]+/g, "-") + ".html", "text/html", s.html); },
  ask: (id) => send(id), push: enablePush,
  async google() { location.href = (await call("google", { action: "connect" })).url; },
  async logout() { await sb.auth.signOut(); location.reload(); },
  export: () => shareFile(`moriba-${new Date().toISOString().slice(0, 10)}.json`, "application/json", exportJson()),
  import() {
    const i = Object.assign(document.createElement("input"), { type: "file", accept: "application/json,.json" });
    i.onchange = () => guard(async () => { if (!confirm("Remplacer les données actuelles par cette copie ?")) return; importJson(await i.files[0].text()); render(); toast("Données restaurées"); });
    i.click();
  },
};
const num = (o, ...k) => { for (const x of k) o[x] = +o[x]; return o; };
const upsert = async (t, id, row) => { id ? await db.update(t, id, row) : await db.insert(t, row); close(); render(); toast("Enregistré"); };
const forms = {
  sale: async (o) => upsert("sales", "", { ...num(o, "qty", "unit_price"), paid: !!o.paid }),
  product: (o, id) => upsert("products", id, num(o, "stock", "cost", "price")),
  event(o, id, fd) { const { remind, ...e } = num(o, "duration_min"); return upsert("events", id, { ...e, starts_at: new Date(o.starts_at).toISOString(), remind_minutes: fd.getAll("remind").map(Number) }); },
  template: (o, id) => upsert("templates", id, o),
  async settings(o) { await saveSettings(o); render(); toast("Enregistré"); },
  async reply(o, id) { if (!o.body.trim()) throw new Error("La réponse est vide."); if (!cloud) return copy(o.body); await call("google", { action: "draft", mail_id: id, body: o.body }); await db.update("mails", id, { status: "traite" }); close(); render(); toast("Brouillon créé dans Gmail"); },
  async wa({ message }) {
    V.wa.message = message;
    if (cloud) V.wa.draft = (await call("agent", { action: "whatsapp", message })).draft;
    else {
      const words = norm(message);
      const score = (t) => norm(t.keywords).split(",").filter((k) => k.trim() && words.includes(k.trim())).length;
      const best = [...data.templates].sort((a, b) => score(b) - score(a))[0];
      if (!best || !score(best)) { V.wa.draft = ""; render(); throw new Error("Aucune réponse enregistrée ne correspond. Ajoutes-en une."); }
      V.wa.draft = best.body;
    }
    render(); $(".draft").scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
  },
  chat: ({ message }) => send(message.trim()),
  async site(o) { const s = await db.insert("sites", o); render(); await buildSite(s.id); },
  async login(o) { const { error } = await sb.auth.signInWithPassword(o); if (error) throw new Error("Email ou mot de passe incorrect."); await start(); },
};

async function guard(fn, el) {
  if (el?.dataset.busy) return;
  if (el) { el.dataset.busy = "1"; el.setAttribute("aria-busy", "true"); }
  try { await fn(); } catch (e) { console.error(e); toast(e.message || "Quelque chose n'a pas marché.", true); }
  finally { if (el) { delete el.dataset.busy; el.removeAttribute("aria-busy"); } }
}
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act]");
  if (el) guard(() => actions[el.dataset.act](el.dataset.id, el), el);
  else if (ev.target === sheet) close();
});
document.addEventListener("submit", (ev) => {
  const f = ev.target; if (!f.dataset.form) return;
  ev.preventDefault();
  const fd = new FormData(f);
  guard(() => forms[f.dataset.form](Object.fromEntries(fd), f.dataset.id, fd), f);
});
document.addEventListener("change", (ev) => { if (ev.target.matches("[data-price]")) ev.target.form.unit_price.value = find("products", ev.target.value).price; });
const tip = (ev) => { const g = ev.target.closest?.("[data-tip]"); if (g) { $("#tip").textContent = g.dataset.tip; document.querySelectorAll(".bars .on").forEach((x) => x.classList.remove("on")); g.classList.add("on"); } };
document.addEventListener("pointerover", tip); document.addEventListener("pointerdown", tip);
document.addEventListener("keydown", (ev) => { if (story && ev.key === "Escape") endStory(); if (story && ev.key === "ArrowRight") showStory(story.i + 1); if (story && ev.key === "ArrowLeft") showStory(story.i - 1); });

async function onRoute() {
  close(); render(true); scrollTo(0, route() === "agent" && cloud ? document.body.scrollHeight : 0);
  if (route() === "reglages" && cloud && ready) {
    const back = location.hash.match(/google=(\w+)/)?.[1];
    if (back) { toast(back === "ok" ? "Google est connecté" : "La connexion Google n'a pas abouti", back !== "ok"); history.replaceState(null, "", "#/reglages"); }
    try { Object.assign(V.google, await call("google", { action: "status" })); } catch (e) { Object.assign(V.google, { connected: false }); toast(e.message, true); }
    if (route() === "reglages") render();
  }
}
addEventListener("hashchange", onRoute);
document.addEventListener("visibilitychange", () => { if (!document.hidden && cloud && ready && !sheet.open && !V.chatState.busy && !["whatsapp", "sites", "agent", "reglages"].includes(route())) reload().then(() => render()).catch(() => {}); });

async function start() {
  try { ready = await init(); } catch (e) { view.innerHTML = html`<div class="empty tall"><p><b>L'appli n'a pas pu s'ouvrir.</b></p><p>${e.message}</p></div>`; return; }
  onRoute();
}
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(console.error);
start();
