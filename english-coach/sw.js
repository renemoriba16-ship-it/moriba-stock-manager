const C = "bille-2";
const F = ["./","index.html","app.js","data.js","lessons.js","talk.js","check.js","glass.jpg","manifest.json","icon-180.png","icon-192.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Réseau d'abord pour recevoir les mises à jour, copie locale hors connexion.
self.addEventListener("fetch", e => { if (e.request.method !== "GET") return; e.respondWith(fetch(e.request).then(r => { if (r.ok || r.type === "opaque") { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch:true }))); });
