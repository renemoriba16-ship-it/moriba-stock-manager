import { cloud, data, hasExamples, settings } from "./store.js";
import { DAY, addDays, daysUntil, day, html, localInput, longDay, money, plural, relDay, startOfDay, time } from "./util.js";

const I = {
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z", mail: "M3 6h18v12H3zM3 7l9 7 9-7", shirt: "M8 3l-5 3 2 5 2-1v11h10V10l2 1 2-5-5-3c-.5 1.600-2 2.500-4 2.500S8.500 4.600 8 3z",
  cap: "M2 9l10-5 10 5-10 5zM6 11.500V16c3 2.500 9 2.500 12 0v-4.500M22 9v6", spark: "M12 3l2 6.500 6.500 2.500-6.500 2.500L12 21l-2-6.500L3.500 12 10 9.500z", plus: "M12 5v14M5 12h14", play: "M8 5l11 7-11 7z",
  chat: "M4 5h16v11H9l-5 4z", web: "M3 5h18v14H3zM3 9h18", gear: "M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M8 15v4", send: "M4 12l16-8-6 16-3-7z", back: "M15 5l-7 7 7 7", check: "M5 12.500l4.500 4.500L19 7.500", x: "M6 6l12 12M18 6L6 18", trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
};
export const icon = (n) => html`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
export const TABS = [["", "Accueil", "home"], ["mails", "Mails", "mail"], ["ventes", "Ventes", "shirt"], ["fac", "Fac", "cap"], ["agent", "Agent", "spark"]];
export const KINDS = { evaluation: "Évaluation", assignment: "Assignment", projet: "Projet", cours: "Cours", autre: "Autre" };
const CATS = { fac: "Fac", ventes: "Ventes", perso: "Perso", finance: "Finance", promo: "Promo", autre: "Autre" };
const m = (n) => money(n, settings.currency);
const head = (title, right = "") => html`<header class="top"><h1>${title}</h1>${right}</header>`;
const sub = (title) => html`<header class="top"><a class="round" href="#/" aria-label="Retour à l'accueil">${icon("back")}</a><h1>${title}</h1></header>`;
const empty = (text, act, label) => html`<div class="empty"><p>${text}</p>${act && html`<button class="btn" data-act="${act}">${label}</button>`}</div>`;

/* ---------- Calculs ---------- */
export const upcoming = () => data.events.filter((e) => !e.done && !e.deleted_at && +new Date(e.starts_at) > Date.now()).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
export const deadlines = () => upcoming().filter((e) => e.source === "app" && e.kind !== "cours");
export const lowStock = () => data.products.filter((p) => p.stock <= 2);
export const urgentMails = () => data.mails.filter((x) => x.status === "nouveau" && x.priority === 1);
export function stats(days) {
  const from = addDays(startOfDay(), 1 - days);
  const rows = data.sales.filter((s) => new Date(s.sold_at) >= from);
  const sum = (f) => rows.reduce((a, s) => a + f(s), 0);
  const perDay = Array.from({ length: days }, (_, i) => ({ d: addDays(from, i), v: 0 }));
  const top = new Map();
  for (const s of rows) {
    const b = perDay[Math.round((startOfDay(s.sold_at) - from) / DAY)];
    if (b) b.v += s.qty * s.unit_price;
    top.set(s.product_name, (top.get(s.product_name) ?? 0) + s.qty);
  }
  return { rows, perDay, revenue: sum((s) => s.qty * s.unit_price), profit: sum((s) => s.qty * (s.unit_price - s.unit_cost)), units: sum((s) => s.qty), top: [...top].sort((a, b) => b[1] - a[1]).slice(0, 5) };
}
const unpaid = () => data.sales.filter((s) => !s.paid).reduce((a, s) => a + s.qty * s.unit_price, 0);

/* ---------- Accueil ---------- */
/** La prochaine échéance, portée comme un numéro de maillot. */
function jersey(e) {
  const n = daysUntil(e.starts_at), name = (e.course || KINDS[e.kind]).toUpperCase().slice(0, 14);
  return html`<button class="jersey" data-act="event" data-id="${e.id}" aria-label="${e.title}, ${relDay(e.starts_at)}">
    <svg viewBox="0 0 320 262" aria-hidden="true"><defs><clipPath id="cut"><path d="M108 8L58 26 6 92l46 38 20-20v152h176V110l20 20 46-38-52-66-50-18c-10 20-28 28-52 28s-42-8-52-28z"/></clipPath></defs>
    <g clip-path="url(#cut)"><rect width="320" height="262" class="cloth"/><path class="stripe" d="M72 0h22v262H72zM116 0h22v262h-22zM182 0h22v262h-22zM226 0h22v262h-22z"/><path class="cuff" d="M6 92l46 38 9-9L16 82zM314 92l-46 38-9-9 45-39z"/></g>
    <text x="160" y="80" class="jname" ${name.length > 9 && html`textLength="150" lengthAdjust="spacingAndGlyphs"`}>${name}</text><text x="160" y="222" class="jnum">${n}</text></svg>
    <span class="jcap"><b>${e.title}</b><span>${n === 0 ? "C'est aujourd'hui" : n === 1 ? "jour restant" : "jours restants"}, ${day(e.starts_at)} à ${time(e.starts_at)}</span></span></button>`;
}
function home() {
  const next = deadlines()[0], s = stats(7), u = urgentMails(), low = lowStock();
  const h = new Date().getHours();
  return html`<header class="top"><div><p class="date">${longDay(new Date())}</p><h1>${h < 5 || h >= 18 ? "Bonsoir" : "Bonjour"}${settings.name && ` ${settings.name}`}</h1></div><a class="round" href="#/reglages" aria-label="Réglages">${icon("gear")}</a></header>
  ${hasExamples() && html`<div class="note"><p>Ces données sont des exemples, pour te montrer l'appli.</p><button class="link" data-act="clear">Commencer avec les miennes</button></div>`}
  ${next ? jersey(next) : empty("Aucune échéance à venir.", "event", "Ajouter une échéance")}
  <button class="play" data-act="story">${icon("play")}<span><b>Lancer le résumé du jour</b><span>${plural(u.length, "mail urgent", "mails urgents")}, ${plural(s.units, "maillot vendu", "maillots vendus")} en 7 jours</span></span></button>
  <section class="list"><h2>À faire</h2>
    ${u.slice(0, 3).map((x) => html`<button class="row" data-act="mail" data-id="${x.id}"><span class="dot red"></span><span class="grow"><b>${x.action || x.subject}</b><span>${x.from_name}</span></span></button>`)}
    ${low.slice(0, 3).map((p) => html`<button class="row" data-act="product" data-id="${p.id}"><span class="dot"></span><span class="grow"><b>${p.stock ? `Plus que ${p.stock} en stock` : "Rupture de stock"}</b><span>${p.name}, ${p.size}</span></span></button>`)}
    ${!u.length && !low.length && html`<p class="quiet">Rien d'urgent. Profite.</p>`}
  </section>
  <section class="duo"><a href="#/whatsapp">${icon("chat")}<b>Réponses WhatsApp</b><span>${plural(data.templates.length, "réponse enregistrée", "réponses enregistrées")}</span></a><a href="#/sites">${icon("web")}<b>Mes sites</b><span>${data.sites.length ? plural(data.sites.length, "site") : "En créer un"}</span></a></section>`;
}

/* ---------- Mails ---------- */
let mailCat = "tous";
export const setMailCat = (c) => (mailCat = c);
function mails() {
  const cats = ["tous", ...Object.keys(CATS).filter((c) => data.mails.some((x) => x.category === c))];
  const rows = data.mails.filter((x) => mailCat === "tous" || x.category === mailCat).sort((a, b) => (a.status > b.status) - (a.status < b.status) || a.priority - b.priority || new Date(b.received_at) - new Date(a.received_at));
  const groups = [["Aujourd'hui", (x) => x.status === "nouveau" && x.priority === 1], ["Cette semaine", (x) => x.status === "nouveau" && x.priority === 2], ["Peut attendre", (x) => x.status === "nouveau" && x.priority === 3], ["Traités", (x) => x.status === "traite"]];
  return html`${head("Mails", cloud && html`<button class="btn small" data-act="sync">Synchroniser</button>`)}
  ${!cloud && html`<div class="note"><p>Le tri automatique démarre une fois le serveur et Gmail connectés.</p><a class="link" href="#/reglages">Voir ce qu'il manque</a></div>`}
  ${cats.length > 1 && html`<div class="chips" role="group" aria-label="Catégories">${cats.map((c) => html`<button data-act="cat" data-id="${c}" aria-pressed="${String(c === mailCat)}">${CATS[c] ?? "Tous"}</button>`)}</div>`}
  ${rows.length ? groups.map(([t, f]) => { const g = rows.filter(f); return g.length && html`<section class="list"><h2>${t}</h2>${g.map((x) => html`<button class="row mail ${x.status === "traite" && "off"}" data-act="mail" data-id="${x.id}"><span class="grow"><span class="meta"><b>${x.from_name}</b><span>${relDay(x.received_at)}</span></span><span class="body">${x.summary}</span>${x.action && html`<span class="todo">${x.action}</span>`}</span></button>`)}</section>` || ""; }) : empty("Aucun mail trié pour le moment.")}`;
}
export const mailSheet = (x) => html`<p class="quiet">${x.from_name}, ${x.from_email}<br>${day(x.received_at)} à ${time(x.received_at)}, ${CATS[x.category]}</p>
  <p class="big">${x.summary}</p>${x.action && html`<p class="todo">${x.action}</p>`}
  <form data-form="reply" data-id="${x.id}"><label>Réponse<textarea name="body" rows="7" placeholder="Écris ta réponse">${x.suggested_reply}</textarea></label>
  <div class="acts"><button class="btn">${cloud ? "Créer le brouillon Gmail" : "Copier la réponse"}</button><button type="button" class="btn ghost" data-act="mail-done" data-id="${x.id}">${x.status === "traite" ? "Remettre à traiter" : "Marquer traité"}</button></div></form>`;

/* ---------- Ventes ---------- */
let period = 30;
export const setPeriod = (p) => (period = p);
function bars({ perDay }) {
  // Au-delà de 31 jours, on regroupe par semaine pour garder des barres lisibles.
  const step = perDay.length > 31 ? 7 : 1, pts = [];
  for (let i = perDay.length; i > 0; i -= step) { const g = perDay.slice(Math.max(0, i - step), i); pts.unshift({ d: g[0].d, v: g.reduce((a, x) => a + x.v, 0) }); }
  const max = Math.max(...pts.map((p) => p.v)), W = 340, H = 130, w = W / pts.length, bw = Math.min(24, w - 2);
  if (!max) return html`<p class="quiet">Aucune vente sur cette période.</p>`;
  const lab = (p) => `${step > 1 ? "Semaine du " : ""}${day(p.d)} : ${m(p.v)}`;
  const best = pts.reduce((a, p) => (p.v > a.v ? p : a));
  return html`<figure><figcaption id="tip" aria-live="polite">Meilleur${step > 1 ? "e semaine" : " jour"} : ${lab(best).replace("Semaine du ", "")}</figcaption>
  <svg class="bars" viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="Chiffre d'affaires sur ${perDay.length} jours"><line x1="0" x2="${W}" y1="${H}" y2="${H}"/>
  ${pts.map((p, i) => { const h = p.v / max * (H - 8), x = i * w + (w - bw) / 2, r = Math.min(4, bw / 2, h); return html`<g data-tip="${lab(p)}"><rect class="hit" x="${i * w}" y="0" width="${w}" height="${H}"/>${p.v > 0 && html`<path style="animation-delay:${i * 14}ms" d="M${x} ${H}V${H - h + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${H}z"/>`}</g>`; })}
  <text x="0" y="${H + 16}">${day(pts[0].d)}</text><text x="${W}" y="${H + 16}" text-anchor="end">${step > 1 ? "cette semaine" : "aujourd'hui"}</text></svg></figure>`;
}
function ventes() {
  const s = stats(period), due = unpaid(), maxTop = s.top[0]?.[1] ?? 1;
  const recent = [...data.sales].sort((a, b) => new Date(b.sold_at) - new Date(a.sold_at)).slice(0, 15);
  return html`${head("Ventes", html`<button class="btn small" data-act="sale">${icon("plus")}Vente</button>`)}
  <div class="chips" role="group" aria-label="Période">${[7, 30, 90].map((p) => html`<button data-act="period" data-id="${p}" aria-pressed="${String(p === period)}">${p} jours</button>`)}</div>
  <section class="score"><p>Chiffre d'affaires</p><strong data-count="${s.revenue}">${m(s.revenue)}</strong>
    <dl><div><dt>Bénéfice</dt><dd>${m(s.profit)}</dd></div><div><dt>Maillots</dt><dd>${s.units}</dd></div><div><dt>Impayés</dt><dd>${m(due)}</dd></div></dl>${bars(s)}</section>
  ${s.top.length > 0 && html`<section class="list"><h2>Meilleures ventes</h2>${s.top.map(([n, q]) => html`<div class="topbar"><span>${n}</span><b>${q}</b><i style="--w:${q / maxTop}"></i></div>`)}</section>`}
  <section class="list"><div class="h"><h2>Stock</h2><button class="link" data-act="product">Ajouter un maillot</button></div>
  ${data.products.length ? [...data.products].sort((a, b) => a.name.localeCompare(b.name) || a.size.localeCompare(b.size)).map((p) => html`<button class="row" data-act="product" data-id="${p.id}"><span class="size">${p.size || "–"}</span><span class="grow"><b>${p.name}</b><span>${m(p.price)}</span></span><span class="qty ${p.stock <= 2 && "low"}">${p.stock ? `${p.stock} en stock` : "Rupture"}</span></button>`) : html`<p class="quiet">Ajoute ton premier maillot pour suivre ton stock.</p>`}</section>
  <section class="list"><h2>Dernières ventes</h2>${recent.length ? recent.map((x) => html`<button class="row" data-act="sale-open" data-id="${x.id}"><span class="grow"><b>${x.qty} × ${x.product_name}, ${x.size}</b><span>${[x.customer, x.channel, relDay(x.sold_at)].filter(Boolean).join(", ")}</span></span><span class="qty ${!x.paid && "low"}">${m(x.qty * x.unit_price)}${!x.paid && html`<small>impayé</small>`}</span></button>`) : html`<p class="quiet">Aucune vente enregistrée.</p>`}</section>`;
}
export const saleForm = () => html`<form data-form="sale"><label>Maillot<select name="product_id" required data-price>${data.products.filter((p) => p.stock > 0).map((p) => html`<option value="${p.id}">${p.name}, ${p.size} (${p.stock})</option>`)}</select></label>
  <div class="two"><label>Quantité<input name="qty" type="number" inputmode="numeric" min="1" step="1" value="1" required></label><label>Prix unitaire<input name="unit_price" type="number" inputmode="decimal" min="0" step="0.01" required value="${data.products.find((p) => p.stock > 0)?.price ?? 0}"></label></div>
  <div class="two"><label>Client<input name="customer" autocomplete="off" maxlength="80"></label><label>Canal<select name="channel"><option>WhatsApp</option><option>Instagram</option><option>En personne</option><option>Site</option></select></label></div>
  <label class="check"><input type="checkbox" name="paid" checked>Déjà payé</label><div class="acts"><button class="btn">Enregistrer la vente</button></div></form>`;
export const saleSheet = (s) => html`<p class="big">${m(s.qty * s.unit_price)}</p><p class="quiet">${s.qty} × ${s.product_name}, ${s.size}<br>${[s.customer, s.channel].filter(Boolean).join(", ")}<br>${day(s.sold_at)}</p>
  <div class="acts"><button class="btn" data-act="sale-paid" data-id="${s.id}">${s.paid ? "Marquer impayé" : "Marquer payé"}</button><button class="btn ghost" data-act="del" data-table="sales" data-id="${s.id}">Annuler la vente et rendre le stock</button></div>`;
export const productForm = (p = {}) => html`<form data-form="product" data-id="${p.id ?? ""}"><label>Équipe et modèle<input name="name" required maxlength="120" value="${p.name ?? ""}" placeholder="Sénégal domicile 2026"></label>
  <div class="two"><label>Taille<input name="size" maxlength="10" value="${p.size ?? ""}" placeholder="M"></label><label>Stock<input name="stock" type="number" inputmode="numeric" min="0" step="1" required value="${p.stock ?? 1}"></label></div>
  <div class="two"><label>Prix d'achat<input name="cost" type="number" inputmode="decimal" min="0" step="0.01" required value="${p.cost ?? ""}"></label><label>Prix de vente<input name="price" type="number" inputmode="decimal" min="0" step="0.01" required value="${p.price ?? ""}"></label></div>
  <div class="acts"><button class="btn">Enregistrer le maillot</button>${p.id && html`<button type="button" class="btn ghost" data-act="del" data-table="products" data-id="${p.id}">Supprimer</button>`}</div></form>`;

/* ---------- Fac ---------- */
function fac() {
  const up = upcoming(), late = data.events.filter((e) => !e.done && e.source === "app" && !e.deleted_at && +new Date(e.starts_at) <= Date.now() && ["assignment", "projet"].includes(e.kind));
  const groups = new Map(), finished = data.events.filter((e) => e.done && !e.deleted_at).sort((a, b) => new Date(b.starts_at) - new Date(a.starts_at)).slice(0, 10);
  for (const e of up) { const k = +startOfDay(e.starts_at); groups.set(k, [...(groups.get(k) ?? []), e]); }
  const row = (e) => html`<div class="row"><button class="tick ${e.done && "on"}" data-act="event-done" data-id="${e.id}" aria-pressed="${String(e.done)}" aria-label="${e.title} : fait" ${e.source === "google" && "hidden"}>${icon("check")}</button><button class="grow plain" data-act="event" data-id="${e.id}"><b>${e.title}</b><span>${[time(e.starts_at), e.course, e.source === "google" ? "Google Agenda" : KINDS[e.kind]].filter(Boolean).join(", ")}</span></button></div>`;
  return html`${head("Fac", html`<button class="btn small" data-act="event">${icon("plus")}Échéance</button>`)}
  ${late.length > 0 && html`<section class="list late"><h2>Date passée</h2>${late.map(row)}</section>`}
  ${groups.size ? [...groups].map(([k, es]) => html`<section class="list agenda"><h2><span class="num">${new Date(k).getDate()}</span><span>${longDay(k).split(" ")[0]}<small>${longDay(k).split(" ").at(-1)}${daysUntil(k) < 7 && `, ${relDay(k)}`}</small></span></h2>${es.map(row)}</section>`) : empty("Rien de prévu. Ajoute tes évaluations, assignments et projets.", "event", "Ajouter une échéance")}
  ${finished.length > 0 && html`<section class="list"><h2>Faits</h2>${finished.map(row)}</section>`}`;
}
const REM = [[10080, "1 semaine"], [4320, "3 jours"], [1440, "1 jour"], [180, "3 heures"], [60, "1 heure"], [15, "15 minutes"]];
export function eventForm(e = {}) {
  if (e.source === "google") return html`<p class="big">${longDay(e.starts_at)} à ${time(e.starts_at)}</p><p class="quiet">Cet évènement vient de Google Agenda : modifie-le là-bas.</p>`;
  const rem = e.remind_minutes ?? [1440, 60], d = e.starts_at ?? +addDays(startOfDay(), 7) + 9 * 36e5;
  return html`<form data-form="event" data-id="${e.id ?? ""}"><label>Titre<input name="title" required maxlength="200" value="${e.title ?? ""}" placeholder="Examen de mi-session"></label>
  <div class="two"><label>Cours<input name="course" maxlength="40" value="${e.course ?? ""}" placeholder="Algèbre"></label><label>Type<select name="kind">${Object.entries(KINDS).map(([k, v]) => html`<option value="${k}" ${k === (e.kind ?? "evaluation") && "selected"}>${v}</option>`)}</select></label></div>
  <label>Date et heure<input name="starts_at" type="datetime-local" required value="${localInput(d)}"></label><label>Durée en minutes<input name="duration_min" type="number" inputmode="numeric" min="1" max="10080" required value="${e.duration_min ?? 60}"></label>
  <fieldset><legend>Me prévenir avant</legend><div class="chips wrap">${REM.map(([v, l]) => html`<label><input type="checkbox" name="remind" value="${v}" ${rem.includes(v) && "checked"}><span>${l}</span></label>`)}</div></fieldset>
  <label>Notes<textarea name="notes" rows="2">${e.notes ?? ""}</textarea></label>
  <div class="acts"><button class="btn">Enregistrer</button>${e.id && html`<button type="button" class="btn ghost" data-act="ics" data-id="${e.id}">Ajouter au calendrier iPhone</button><button type="button" class="btn ghost" data-act="del" data-table="events" data-id="${e.id}">Supprimer</button>`}</div></form>`;
}

/* ---------- Agent ---------- */
export const chatState = { busy: false, pending: "" };
const ASK = ["Qu'est-ce que je dois faire aujourd'hui ?", "Fais le bilan de mes ventes du mois", "Ajoute un quiz d'algèbre vendredi à 10 h", "Crée un site pour ma boutique de maillots"];
function agent() {
  if (!cloud) return html`${head("Agent")}<div class="empty tall"><p><b>L'agent n'est pas encore branché.</b></p><p>Il a besoin du serveur et de ta clé API Claude. Ensuite tu pourras lui écrire ou lui dicter ce genre de demande :</p><ul>${ASK.map((a) => html`<li>${a}</li>`)}</ul><a class="btn" href="#/reglages">Voir ce qu'il manque</a></div>`;
  const msgs = data.messages;
  return html`${head("Agent")}<section class="chat" aria-live="polite">${!msgs.length && !chatState.busy && html`<div class="ask">${ASK.map((a) => html`<button data-act="ask" data-id="${a}">${a}</button>`)}</div>`}
  ${msgs.map((x) => html`<p class="msg ${x.role}">${x.content}</p>`)}${chatState.busy && html`<p class="msg user">${chatState.pending}</p><p class="msg assistant wait"><i></i><i></i><i></i><span class="sr">L'agent réfléchit</span></p>`}</section>
  <form class="composer" data-form="chat"><textarea name="message" rows="1" required maxlength="8000" placeholder="Demande quelque chose" aria-label="Message pour l'agent"></textarea><button class="round go" aria-label="Envoyer" ${chatState.busy && "disabled"}>${icon("send")}</button></form>`;
}

/* ---------- WhatsApp ---------- */
export const wa = { message: "", draft: "" };
const whatsapp = () => html`${sub("Réponses WhatsApp")}
  <form data-form="wa"><label>Message du client<textarea name="message" rows="4" required maxlength="8000" placeholder="Colle ici le message reçu">${wa.message}</textarea></label><div class="acts"><button class="btn">Préparer la réponse</button></div></form>
  ${wa.draft && html`<section class="draft"><label>Ta réponse<textarea id="draft" rows="5">${wa.draft}</textarea></label><div class="acts"><button class="btn" data-act="wa-open">Ouvrir dans WhatsApp</button><button class="btn ghost" data-act="wa-copy">Copier</button></div></section>`}
  <section class="list"><div class="h"><h2>Réponses enregistrées</h2><button class="link" data-act="template">Ajouter</button></div>${data.templates.length ? data.templates.map((t) => html`<button class="row" data-act="template" data-id="${t.id}"><span class="grow"><b>${t.title}</b><span class="body">${t.body}</span></span></button>`) : html`<p class="quiet">Enregistre les réponses que tu donnes souvent.</p>`}</section>`;
export const templateForm = (t = {}) => html`<form data-form="template" data-id="${t.id ?? ""}"><label>Titre<input name="title" required maxlength="80" value="${t.title ?? ""}" placeholder="Livraison"></label><label>Mots qui la déclenchent<input name="keywords" maxlength="300" value="${t.keywords ?? ""}" placeholder="livraison, livrer, délai"></label><label>Réponse<textarea name="body" rows="5" required>${t.body ?? ""}</textarea></label><div class="acts"><button class="btn">Enregistrer la réponse</button>${t.id && html`<button type="button" class="btn ghost" data-act="del" data-table="templates" data-id="${t.id}">Supprimer</button>`}</div></form>`;

/* ---------- Sites ---------- */
const ST = { attente: "En attente", encours: "Création en cours, une à deux minutes", pret: "Prêt", erreur: "Échec" };
const sites = () => html`${sub("Mes sites")}
  ${cloud ? html`<form data-form="site"><label>Nom du site<input name="title" required maxlength="80" placeholder="Senseys Jerseys"></label><label>Ce que tu veux<textarea name="brief" rows="5" required maxlength="4000" placeholder="Une page pour vendre mes maillots, avec les modèles, les tailles et un bouton WhatsApp"></textarea></label><div class="acts"><button class="btn">Créer le site</button></div></form>` : empty("La création de sites démarre une fois l'agent branché.")}
  ${data.sites.length > 0 && html`<section class="list">${[...data.sites].reverse().map((s) => html`<button class="row" data-act="site" data-id="${s.id}"><span class="grow"><b>${s.title}</b><span>${s.error || ST[s.status]}</span></span></button>`)}</section>`}`;
export const siteSheet = (s) => s.status === "pret" ? html`<iframe class="site" sandbox title="Aperçu de ${s.title}" srcdoc="${s.html}"></iframe><div class="acts"><button class="btn" data-act="site-share" data-id="${s.id}">Partager le fichier</button><button class="btn ghost" data-act="del" data-table="sites" data-id="${s.id}">Supprimer</button></div>`
  : html`<p class="big">${ST[s.status]}</p><p class="quiet">${s.error || s.brief}</p><div class="acts">${s.status !== "encours" && html`<button class="btn" data-act="site-build" data-id="${s.id}">Lancer la création</button>`}<button class="btn ghost" data-act="del" data-table="sites" data-id="${s.id}">Supprimer</button></div>`;

/* ---------- Réglages ---------- */
export const google = { connected: null, last_sync: null, last_error: "" };
const reglages = () => html`${sub("Réglages")}
  <form data-form="settings"><div class="two"><label>Prénom<input name="name" maxlength="40" value="${settings.name}"></label><label>Monnaie<select name="currency">${["MYR", "EUR", "CAD", "USD", "XOF", "XAF", "GNF", "MAD", "GBP"].map((c) => html`<option ${c === settings.currency && "selected"}>${c}</option>`)}</select></label></div><label>Ton de tes réponses<input name="tone" maxlength="200" value="${settings.tone}"></label><div class="acts"><button class="btn">Enregistrer</button></div></form>
  ${cloud ? html`<section class="list"><h2>Connexions</h2><div class="row"><span class="grow"><b>Gmail et Google Agenda</b><span>${google.connected === null ? "Vérification" : google.connected ? google.last_error || (google.last_sync ? `Synchronisé ${relDay(google.last_sync)} à ${time(google.last_sync)}` : "Connecté") : "Pas connecté"}</span></span><button class="btn small" data-act="google">${google.connected ? "Reconnecter" : "Connecter"}</button></div>
  <div class="row"><span class="grow"><b>Notifications</b><span>Rappels de la fac et mails urgents</span></span><button class="btn small" data-act="push">Activer</button></div></section><div class="acts"><button class="btn ghost" data-act="logout">Se déconnecter</button></div>`
  : html`<section class="list"><h2>Pour activer l'agent complet</h2><ol class="steps"><li><b>Un serveur Supabase</b><span>Il garde tes données et travaille quand l'appli est fermée.</span></li><li><b>Une clé API Claude</b><span>Pour trier les mails, répondre et créer des sites.</span></li><li><b>Un accès Google</b><span>Pour Gmail et ton calendrier.</span></li></ol></section>
  <section class="list"><h2>Sauvegarde</h2><p class="quiet">Tes données sont uniquement sur ce téléphone. Garde une copie de temps en temps.</p><div class="acts"><button class="btn" data-act="export">Exporter mes données</button><button class="btn ghost" data-act="import">Restaurer une copie</button></div></section>`}`;
export const login = () => html`<div class="login"><p class="mark">M</p><h1>Moriba</h1><form data-form="login"><label>Email<input name="email" type="email" required autocomplete="username"></label><label>Mot de passe<input name="password" type="password" required autocomplete="current-password"></label><div class="acts"><button class="btn">Se connecter</button></div></form></div>`;

/* ---------- Résumé animé ---------- */
export function slides() {
  const s = stats(7), prev = stats(14).revenue - s.revenue, u = urgentMails(), next = deadlines(), low = lowStock();
  const out = [];
  if (u.length) out.push(["Mails", u.length, u.length > 1 ? "urgents" : "urgent", u.slice(0, 3).map((x) => [x.from_name, x.summary])]);
  if (next.length) out.push(["Fac", daysUntil(next[0].starts_at), `jour${daysUntil(next[0].starts_at) > 1 ? "s" : ""} avant ${next[0].title}`, next.slice(0, 3).map((e) => [e.title, `${relDay(e.starts_at)} à ${time(e.starts_at)}`])]);
  if (s.units) out.push(["Ventes", s.units, `maillot${s.units > 1 ? "s" : ""} en 7 jours`, [["Chiffre d'affaires", m(s.revenue)], ["Bénéfice", m(s.profit)], ["7 jours d'avant", m(prev)]]]);
  if (low.length) out.push(["Stock", low.length, low.length > 1 ? "maillots à racheter" : "maillot à racheter", low.slice(0, 3).map((p) => [p.name, `${p.size}, ${p.stock ? `${p.stock} en stock` : "rupture"}`])]);
  if (!out.length) out.push(["Aujourd'hui", 0, "urgence", [["Tout est calme", "Rien à traiter pour le moment."]]]);
  return out;
}
export const slide = ([t, n, l, rows], i, all) => html`<div class="segs">${all.map((_, j) => html`<i class="${j < i ? "past" : j === i ? "now" : ""}"></i>`)}</div><button class="round close" data-act="story-close" aria-label="Fermer le résumé">${icon("x")}</button>
  <button class="tapzone prev" data-act="story-prev" aria-label="Précédent"></button><button class="tapzone next" data-act="story-next" aria-label="Suivant"></button>
  <div class="slide" aria-live="polite"><p class="st">${t}</p><p class="sn">${n}</p><p class="sl">${l}</p><ul>${rows.map(([a, b], k) => html`<li style="animation-delay:${450 + k * 130}ms"><b>${a}</b><span>${b}</span></li>`)}</ul></div>`;

export const routes = { "": home, mails, ventes, fac, agent, whatsapp, sites, reglages };
