const CACHE_NAME = 'szumis-offline-v49';
const ASSETS = ['./', './index.html'];

self.addEventListener('install', (e) => {
    e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)));
    self.skipWaiting();
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (e) => {
    // Tylko własne pliki (GET). Powiadomienia (ntfy/webhook), biblioteki i inne domeny idą bez pośrednika.
    if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
    e.respondWith(
        fetch(e.request)
            .then((res) => {
                const copy = res.clone();
                caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
                return res;
            })
            .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
    );
});

// Kliknięcie powiadomienia (telefon lub zegarek) otwiera Szumisia
self.addEventListener('notificationclick', (e) => {
    e.notification.close();
    e.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
            for (const c of list) { if ('focus' in c) return c.focus(); }
            return self.clients.openWindow ? self.clients.openWindow('./') : undefined;
        })
    );
});
