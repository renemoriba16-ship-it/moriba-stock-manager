// Garde l'appli elle-même sur l'appareil. Le réseau d'abord, la copie ensuite. Les données ont leur propre copie (store.js).
const C = 'cerveau-1', SHELL = ['/', '/style.css', '/config.js', '/supabase.js', '/graph.js', '/store.js', '/app.js', '/quiz.js', '/moodle.js', '/compte.js', '/manifest.webmanifest', '/icon-192.png'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); });
addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== C) await caches.delete(k); await clients.claim(); })()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith((async () => { const c = await caches.open(C); try { const r = await fetch(e.request); if (r.ok) c.put(u.pathname, r.clone()); return r; } catch (x) { const k = await c.match(u.pathname) || (e.request.mode === 'navigate' && await c.match('/')); if (k) return k; throw x; } })());
});
