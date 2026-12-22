// Rassemble le texte des cours choisis : notes, textes Moodle, PDF, Word, PowerPoint.
import { extractText, getDocumentProxy } from "unpdf";
import { strFromU8, unzipSync } from "fflate";
const LIMIT = 120000; // caractères envoyés à l'IA pour un quiz
const xml = s => s.replace(/<\/(a:p|w:p|text:p|text:h)>/g, "\n").replace(/<(w:tab|w:br|a:br)[^>]*>/g, " ").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, "&");
export async function read(data, name, type = "") {
  const n = name.toLowerCase();
  if (type === "application/pdf" || n.endsWith(".pdf")) return (await extractText(await getDocumentProxy(data), { mergePages: true })).text;
  if (/\.(docx|pptx|odt|odp)$/.test(n)) {
    let total = 0; // garde-fou contre les archives piégées
    const z = unzipSync(data, { filter: f => /^(word\/document|ppt\/slides\/slide\d+|ppt\/notesSlides\/notesSlide\d+|content)\.xml$/.test(f.name) && (total += f.originalSize) < 60e6 });
    return Object.keys(z).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).map(k => xml(strFromU8(z[k]))).join("\n");
  }
  if (/^text\//.test(type) || /\.(txt|md|csv)$/.test(n)) return new TextDecoder().decode(data);
  return null;
}
export async function collect(scope, nodes, get) {
  const by = new Map(nodes.filter(n => !n.data.hidden).map(n => [n.id, n.data])), ids = new Set([scope]);
  for (const x of ids) for (const [id, d] of by) if (d.parent === x) ids.add(id);
  const docs = [], blind = [], heavy = [];
  let load = 0;
  for (const id of ids) {
    const d = by.get(id); if (!d) continue;
    const bits = [d.body || "", d.moodle?.text || ""];
    if (d.asset) {
      if (d.asset.size > 25e6 || (load += d.asset.size) > 150e6) heavy.push(d.title);
      else { let t = null; try { t = await read(await get(d.asset.id), d.title, d.asset.type); } catch { /* illisible */ } if (t && t.trim().length > 40) bits.push(t); else if (!/^(image|audio|video)\//.test(d.asset.type)) blind.push(d.title); }
    } else if (d.moodle?.src) heavy.push(d.title);
    const text = bits.join("\n").replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, "$2").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n\n").trim();
    if (text.length > 20) docs.push({ title: d.title, text });
  }
  // Si tout ne tient pas, chaque cours garde une part équitable, prise au début, au milieu et à la fin.
  let left = LIMIT, cap = Infinity; const sizes = docs.map(d => d.text.length).sort((a, b) => a - b);
  for (let i = 0; i < sizes.length; i++) { const share = left / (sizes.length - i); if (sizes[i] > share) { cap = Math.floor(share); break; } left -= sizes[i]; }
  let trimmed = 0;
  for (const d of docs) if (d.text.length > cap) { trimmed++; const k = Math.floor(cap / 3), t = d.text, mid = Math.floor((t.length - k) / 2); d.text = [t.slice(0, k), t.slice(mid, mid + k), t.slice(-k)].join("\n[…]\n"); }
  const list = l => l.slice(0, 4).join(", ") + (l.length > 4 ? ` et ${l.length - 4} autres` : "");
  const note = [trimmed ? `Beaucoup de contenu : ${trimmed} cours ont été lus en partie. Lance un quiz par chapitre pour tout couvrir.` : "", blind.length ? `Sans texte lisible (souvent des pages scannées) : ${list(blind)}.` : "", heavy.length ? `Non lus car trop lourds ou pas encore copiés : ${list(heavy)}.` : ""].filter(Boolean).join(" ");
  return { docs, note, size: docs.reduce((s, d) => s + d.text.length, 0) };
}
// Écarte les questions bancales au lieu de les montrer.
export function valid(x) {
  const uniq = l => new Set(l.map(s => s.trim().toLowerCase())).size === l.length && l.every(s => s.trim()), sub = x.answers.every(a => x.choices.includes(a)) && uniq(x.answers) && uniq(x.choices);
  if (!x.question.trim()) return false;
  switch (x.type) {
    case "qcm": return x.choices.length >= 3 && x.answers.length === 1 && sub;
    case "multi": return x.choices.length >= 3 && x.answers.length >= 1 && x.answers.length < x.choices.length && sub;
    case "vf": return x.answers.length === 1 && ["Vrai", "Faux"].includes(x.answers[0]);
    case "texte": return x.answers.length > 0 && x.answers.every(a => a.trim());
    case "trou": return x.answers.length > 0 && x.answers.every(a => a.trim()) && x.question.includes("___");
    case "assoc": return x.pairs.length >= 2 && uniq(x.pairs.map(p => p.left)) && uniq(x.pairs.map(p => p.right));
    case "ordre": return x.answers.length >= 3 && uniq(x.answers);
    case "ouverte": return x.answers.length > 0 && !!x.answers[0].trim();
  }
  return false;
}
