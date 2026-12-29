// Parcourt l'appli en mode local, au format iPhone.
import playwright from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import assert from "node:assert/strict";
const root = new URL("../app/", import.meta.url).pathname, shots = process.env.SHOTS;
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const srv = createServer(async (q, r) => { const p = q.url.split("?")[0]; try { const b = await readFile(join(root, p === "/" ? "index.html" : p)); r.setHeader("content-type", mime[extname(p) || ".html"] ?? "text/plain"); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const url = `http://localhost:${srv.address().port}/`;
const b = await playwright.chromium.launch(), ctx = await b.newContext({ ...playwright.devices["iPhone 14"], locale: "fr-FR" });
const p = await ctx.newPage(), errors = [];
p.on("console", (m) => m.type() === "error" && errors.push(m.text())); p.on("pageerror", (e) => errors.push(String(e))); p.on("dialog", (d) => d.accept());
const shot = async (n) => { if (shots) { await p.waitForTimeout(700); await p.screenshot({ path: join(shots, n + ".png") }); } };
const fits = async (n) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "débordement horizontal : " + n);
const go = async (r) => { await p.goto(url + "#/" + r); await p.waitForSelector("main h1"); await fits(r); };
try {
  await p.goto(url); await p.waitForSelector(".jersey"); await fits("accueil"); await shot("accueil");
  await p.click(".play"); await p.waitForSelector(".sn"); await shot("resume"); await p.click(".tapzone.next"); await p.waitForTimeout(100); await shot("resume2"); await p.click(".close"); assert.ok(await p.isHidden("#story"));
  for (const r of ["mails", "ventes", "fac", "agent", "whatsapp", "sites", "reglages"]) { await go(r); await shot(r); }
  await go("mails"); await p.click(".row"); await p.waitForSelector("dialog[open]"); await shot("mail"); await p.click('[data-act="mail-done"]'); assert.equal(await p.locator(".row.off").count(), 1);
  await go("whatsapp"); await p.fill("[name=message]", "Salut c'est combien la LIVRAISON ?"); await p.click("[data-form=wa] .btn"); assert.match(await p.inputValue("#draft"), /ville/);

  await go(""); await p.click('[data-act="clear"]'); await p.waitForSelector(".empty");
  await go("ventes"); await p.click('.top [data-act="sale"]');
  await p.fill("[name=name]", '<img src=x onerror=alert(1)>'); await p.fill("[name=size]", "L"); await p.fill("[name=stock]", "5"); await p.fill("[name=cost]", "10"); await p.fill("[name=price]", "25"); await p.click("dialog .btn");
  assert.equal(await p.locator("main img").count(), 0, "texte non échappé");
  await p.click('.top [data-act="sale"]'); assert.equal(await p.inputValue("[name=unit_price]"), "25"); await shot("vente"); await p.fill("[name=qty]", "9"); await p.click("dialog .btn"); await p.waitForSelector("#toast.bad"); await shot("erreur");
  await p.fill("[name=qty]", "3"); await p.click("dialog .btn"); await p.waitForSelector("dialog:not([open])", { state: "attached" });
  assert.match(await p.textContent(".score"), /75\sRM/); assert.match(await p.textContent("main"), /2 en stock/);
  await p.click('[data-act="sale-open"]'); await p.click('dialog [data-act="del"]'); await p.waitForFunction(() => /5 en stock/.test(document.querySelector("main").textContent));

  await go("fac"); await p.click('.top [data-act="event"]'); await p.fill("[name=title]", "Examen final"); await p.fill("[name=course]", "Algèbre"); await shot("echeance"); await p.click("dialog .btn");
  await p.waitForFunction(() => document.querySelector("main").textContent.includes("Examen final"));
  await p.click(".tick"); await p.waitForSelector(".tick.on"); await p.click(".tick.on"); await p.waitForSelector(".agenda .tick");
  await p.reload(); await p.waitForSelector("main h1"); assert.match(await p.textContent("main"), /Examen final/, "données perdues au rechargement");
  await go(""); assert.equal((await p.textContent(".jnum")).trim(), "7");
  await p.waitForFunction(() => navigator.serviceWorker.controller); await p.reload(); await p.waitForSelector(".jersey"); await p.waitForTimeout(500);
  await ctx.setOffline(true); await p.reload(); await p.waitForSelector(".jersey"); await ctx.setOffline(false);
  assert.deepEqual(errors.filter((e) => !/Stock insuffisant|ERR_INTERNET/.test(e)), []);
  console.log("application : ok");
} finally { await b.close(); srv.close(); }
