const V = "moriba-1";
const FILES = ["./", "styles.css", "manifest.webmanifest", "js/app.js", "js/config.js", "js/store.js", "js/util.js", "js/views.js", "icons/icon-192.png", ...["400", "500", "600"].map((w) => `fonts/barlow-latin-${w}-normal.woff2`), ...["600", "800"].map((w) => `fonts/barlow-condensed-latin-${w}-normal.woff2`)];
addEventListener("install", (e) => { skipWaiting(); e.waitUntil(caches.open(V).then((c) => c.addAll(FILES))); });
addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => clients.claim())));
// Réseau d'abord pour recevoir les mises à jour, copie locale si hors ligne.
addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok && !r.redirected) { const c = r.clone(); e.waitUntil(caches.open(V).then((x) => x.put(e.request, c))); } return r; }).catch(async () => (await caches.match(e.request)) ?? (e.request.mode === "navigate" ? caches.match("./") : Response.error())));
});
addEventListener("push", (e) => { const d = e.data?.json() ?? {}; e.waitUntil(registration.showNotification(d.title ?? "Moriba", { body: d.body, icon: "icons/icon-192.png", data: d.url })); });
addEventListener("notificationclick", (e) => { e.notification.close(); const url = new URL(e.notification.data ?? "#/", registration.scope).href; e.waitUntil(clients.matchAll({ type: "window" }).then((l) => (l[0] ? l[0].navigate(url).then((c) => c?.focus()) : clients.openWindow(url)))); });
