import { CONFIG } from "./config.js";
import { DAY, startOfDay } from "./util.js";

export const cloud = !!(CONFIG.supabaseUrl && CONFIG.supabaseKey);
const TABLES = ["products", "sales", "events", "mails", "templates", "messages", "sites"];
const KEY = "moriba-v1";
const DEFAULTS = {
  products: { size: "", stock: 0, cost: 0, price: 0 }, sales: { customer: "", channel: "", paid: true },
  events: { course: "", kind: "autre", duration_min: 60, remind_minutes: [1440, 60], done: false, notes: "", source: "app", deleted_at: null },
  mails: {}, templates: { keywords: "" }, messages: {}, sites: { html: "", status: "attente" },
};
export const settings = { name: "", currency: "MYR", timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, tone: "Chaleureux, clair et direct." };
export const data = Object.fromEntries(TABLES.map((t) => [t, []]));
export let sb = null;
let examples = false;
export const hasExamples = () => examples;

/* ---------- Mode local ---------- */
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ data, settings, examples })); }
  catch { throw new Error("La mémoire du téléphone est pleine pour cette appli."); }
}
const local = {
  insert(t, row) {
    const r = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...DEFAULTS[t], ...row };
    if (t === "sales") {
      const p = data.products.find((x) => x.id === r.product_id);
      if (!p) throw new Error("Article introuvable");
      if (p.stock < r.qty) throw new Error(`Stock insuffisant : il reste ${p.stock} × ${p.name}`);
      p.stock -= r.qty;
      Object.assign(r, { product_name: p.name, size: p.size, unit_cost: p.cost, sold_at: r.sold_at ?? new Date().toISOString() });
    }
    data[t].push(r); save(); return r;
  },
  update(t, id, patch) { const r = data[t].find((x) => x.id === id); Object.assign(r, patch); save(); return r; },
  remove(t, id) {
    const i = data[t].findIndex((x) => x.id === id); if (i < 0) return;
    const [r] = data[t].splice(i, 1);
    if (t === "sales") { const p = data.products.find((x) => x.id === r.product_id); if (p) p.stock += r.qty; }
    if (t === "products") data.sales.forEach((s) => { if (s.product_id === id) s.product_id = null; });
    save();
  },
};

/* ---------- Mode connecté ---------- */
const ok = (r) => { if (r.error) throw new Error(/fetch/i.test(r.error.message) ? "Pas de connexion internet." : r.error.message); return r.data; };
const remote = {
  async insert(t, row) { const r = ok(await sb.from(t).insert(row).select().single()); data[t].push(r); if (t === "sales") await reload("products"); return r; },
  async update(t, id, patch) { const r = ok(await sb.from(t).update(patch).eq("id", id).select().single()); Object.assign(data[t].find((x) => x.id === id) ?? {}, r); return r; },
  async remove(t, id) {
    if (t === "events") await this.update(t, id, { deleted_at: new Date().toISOString() }); // la synchro l'efface aussi de Google
    else ok(await sb.from(t).delete().eq("id", id));
    data[t] = data[t].filter((x) => x.id !== id);
    if (t === "sales") await reload("products");
  },
};
const ORDER = { sales: "sold_at", events: "starts_at", mails: "received_at" };
export async function reload(...tables) {
  if (!cloud) return;
  await Promise.all((tables.length ? tables : TABLES).map(async (t) => {
    let q = sb.from(t).select("*").order(ORDER[t] ?? "created_at", { ascending: false }).limit(1000);
    if (t === "events") q = q.is("deleted_at", null).gte("starts_at", new Date(Date.now() - 60 * DAY).toISOString());
    data[t] = ok(await q).reverse();
  }));
}
export const db = cloud ? remote : local;

export async function saveSettings(patch) {
  Object.assign(settings, patch);
  if (!cloud) return save();
  const { data: u } = await sb.auth.getSession();
  ok(await sb.from("settings").upsert({ ...settings, user_id: u.session.user.id }));
}

/** Appelle une fonction du serveur et remonte son message d'erreur tel quel. */
export async function call(fn, body) {
  const { data: d, error } = await sb.functions.invoke(fn, { body });
  if (error) {
    let m = "Le serveur ne répond pas.";
    try { m = (await error.context.json()).error ?? m; } catch { /* réponse illisible */ }
    throw new Error(m);
  }
  return d;
}

/** @returns {Promise<boolean>} vrai si l'appli peut s'ouvrir, faux s'il faut se connecter */
export async function init() {
  if (cloud) {
    const { createClient } = await import("../vendor/supabase.js");
    sb = createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey);
    const { data: s } = await sb.auth.getSession();
    if (!s.session) return false;
    await reload();
    const row = ok(await sb.from("settings").select("name, currency, timezone, tone").maybeSingle());
    if (row) Object.assign(settings, row); else await saveSettings({});
    return true;
  }
  const raw = localStorage.getItem(KEY);
  if (raw) restore(JSON.parse(raw)); else { seed(); save(); }
  navigator.storage?.persist?.();
  return true;
}
function restore(o) {
  for (const t of TABLES) data[t] = Array.isArray(o.data?.[t]) ? o.data[t] : [];
  Object.assign(settings, o.settings); examples = !!o.examples;
  if (examples && settings.currency === "EUR") settings.currency = "MYR"; // ancien réglage par défaut, jamais choisi
}
export const exportJson = () => JSON.stringify({ app: "moriba", data, settings }, null, 1);
export function importJson(text) {
  const o = JSON.parse(text);
  if (o.app !== "moriba" || !o.data) throw new Error("Ce fichier n'est pas une sauvegarde Moriba.");
  restore(o); save();
}
export function clearExamples() { for (const t of TABLES) data[t] = []; examples = false; save(); }

function seed() {
  examples = true;
  const at = (d, h, m = 0) => new Date(+startOfDay() + d * DAY + h * 36e5 + m * 6e4).toISOString();
  const P = [["Sénégal domicile 2026", "M", 6, 18, 40], ["Sénégal domicile 2026", "L", 2, 18, 40], ["France extérieur 2026", "L", 5, 20, 45], ["Maroc domicile 2026", "S", 1, 18, 40], ["Brésil domicile 2026", "M", 8, 19, 42]];
  data.products = P.map(([name, size, stock, cost, price], i) => ({ id: "ex-p" + i, name, size, stock, cost, price, created_at: at(-30, 9) }));
  data.sales = [[0, 1, -13], [2, 2, -11], [4, 1, -9], [0, 2, -8], [3, 1, -6], [1, 1, -5], [0, 3, -3], [4, 2, -2], [2, 1, -1], [0, 1, 0]].map(([p, qty, d], i) => {
    const x = data.products[p];
    return { id: "ex-s" + i, product_id: x.id, product_name: x.name, size: x.size, qty, unit_price: x.price, unit_cost: x.cost, customer: ["Awa", "Lucas", "Inès", "Karim"][i % 4], channel: i % 3 ? "WhatsApp" : "Instagram", paid: i !== 8, sold_at: at(d, 8) };
  });
  data.events = [["Quiz 4", "Algèbre", "evaluation", 3, 10], ["Rapport de labo", "Physique", "assignment", 5, 23], ["Présentation finale", "Marketing", "projet", 12, 14]].map(([title, course, kind, d, h], i) => ({ id: "ex-e" + i, title, course, kind, starts_at: at(d, h), ...DEFAULTS.events, title, course, kind }));
  data.mails = [
    ["Secrétariat", "scolarite@exemple.edu", "Inscription aux examens", "fac", 1, "L'inscription aux examens ferme vendredi à 17 h. Il manque ta confirmation pour un cours.", "Confirmer l'inscription", "Bonjour,\n\nJe confirme mon inscription à l'examen.\n\nCordialement"],
    ["Karim B.", "karim@exemple.com", "Commande de 5 maillots", "ventes", 1, "Karim veut 5 maillots du Sénégal pour son équipe et demande un prix de groupe.", "Proposer un prix", "Salut Karim,\n\nOui, c'est possible. Pour 5 maillots je peux te faire [à compléter].\n\nTu veux quelles tailles ?"],
    ["Prof. Lemaire", "lemaire@exemple.edu", "Consignes du rapport", "fac", 2, "Le rapport de labo passe à 8 pages maximum, annexes non comprises.", "", ""],
    ["Boutique Sport", "news@exemple.com", "-20 % ce week-end", "promo", 3, "Promotion sur les équipements jusqu'à dimanche.", "", ""],
  ].map(([from_name, from_email, subject, category, priority, summary, action, suggested_reply], i) => ({ id: "ex-m" + i, from_name, from_email, subject, category, priority, summary, action, suggested_reply, status: "nouveau", received_at: at(0, 7 - i) }));
  data.templates = [
    ["Disponibilité", "dispo, disponible, stock, reste, taille", "Salut ! Oui, dis-moi le maillot et la taille que tu cherches, je vérifie tout de suite."],
    ["Livraison", "livraison, livrer, envoyer, recevoir, delai", "Pour la livraison, dis-moi ta ville et je te confirme le délai et le prix."],
    ["Paiement", "payer, paiement, virement, prix, combien", "Je t'envoie le total dès que tu me confirmes le modèle et la taille."],
  ].map(([title, keywords, body], i) => ({ id: "ex-t" + i, title, keywords, body }));
}
