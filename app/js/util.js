class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const part = (v) => Array.isArray(v) ? v.map(part).join("") : v instanceof Safe ? v.s : v === false || v == null ? "" : esc(v);
/** Gabarit HTML : toute valeur est échappée (les mails viennent d'inconnus). */
export const html = (strings, ...vals) => new Safe(strings.reduce((a, s, i) => a + part(vals[i - 1]) + s));

export const DAY = 864e5;
export const startOfDay = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const daysUntil = (d) => Math.round((startOfDay(d) - startOfDay()) / DAY);
const f = (o) => new Intl.DateTimeFormat("fr-FR", o);
const dDay = f({ weekday: "short", day: "numeric", month: "short" }), dLong = f({ weekday: "long", day: "numeric", month: "long" }), dTime = f({ hour: "2-digit", minute: "2-digit" });
export const day = (d) => dDay.format(new Date(d));
export const longDay = (d) => dLong.format(new Date(d));
export const time = (d) => dTime.format(new Date(d));
export const relDay = (d) => { const n = daysUntil(d); return n === 0 ? "aujourd'hui" : n === 1 ? "demain" : n === -1 ? "hier" : n > 1 && n < 7 ? `dans ${n} jours` : day(d); };
export const localInput = (d) => { const x = new Date(d); return new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
export const money = (n, cur) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: cur, currencyDisplay: "narrowSymbol", maximumFractionDigits: Number.isInteger(+n) ? 0 : 2 }).format(n);
export const plural = (n, one, many = one + "s") => `${n} ${n > 1 ? many : one}`;
export const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

let timer;
export function toast(msg, bad = false) {
  const t = document.getElementById("toast");
  // Passe au-dessus de la fenêtre ouverte (couche supérieure du navigateur).
  if (t.showPopover) { if (t.matches(":popover-open")) t.hidePopover(); t.showPopover(); }
  t.textContent = msg; t.className = "on" + (bad ? " bad" : "");
  clearTimeout(timer); timer = setTimeout(() => { t.className = ""; t.hidePopover?.(); }, bad ? 5000 : 2600);
}

export async function shareFile(name, type, content) {
  const file = new File([content], name, { type });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/** Fichier calendrier avec alarmes : l'iPhone sonne même sans serveur. */
export function ics(e) {
  const z = (d) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const t = (s) => String(s).replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Moriba//FR", "BEGIN:VEVENT", `UID:${e.id}@moriba`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(e.starts_at)}`,
    `DTEND:${z(+new Date(e.starts_at) + e.duration_min * 6e4)}`, `SUMMARY:${t(e.course ? e.course + " : " + e.title : e.title)}`, `DESCRIPTION:${t(e.notes)}`,
    ...e.remind_minutes.flatMap((m) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${t(e.title)}`, `TRIGGER:-PT${m}M`, "END:VALARM"]),
    "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
