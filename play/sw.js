// Service worker for Unity Defense Remastered (browser version).
// The game opens straight from the copy saved on the device (fast: no 8 MB network check or re-save on every visit).
// A new version arrives through the "Update Now" banner: bumping CACHE_VERSION on every publish makes the browser install the
// new worker, which downloads the fresh files into its own cache first. Bump CACHE_VERSION on every publish.
const CACHE_VERSION = 'ugd-v41';
const CACHE_NAME = 'unity-defense-remastered-' + CACHE_VERSION;

const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './manifest.json',
    './icon-192.png',
    './icon-512.png'
];

self.addEventListener('install', (event) => {
    // 'reload' skips the browser's HTTP cache so the cache never gets filled with an old copy
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) =>
            Promise.all(ASSETS_TO_CACHE.map((url) =>
                fetch(new Request(url, { cache: 'reload' })).then((res) => res.ok ? cache.put(url, res) : null).catch(() => null)
            ))
        )
    );
    // (no skipWaiting here: the page shows the "Update Now" banner and switches when the player presses it)
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    if (new URL(req.url).origin !== location.origin) return;   // other sites (Firebase etc.) are not touched
    event.respondWith(
        caches.open(CACHE_NAME).then((cache) =>
            cache.match(req, { ignoreSearch: true }).then((hit) => {
                if (hit) return hit;                              // saved copy: instant
                return fetch(req).then((res) => {                 // not saved yet: get it, and keep it
                    if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
                    return res;
                }).catch(() => (req.mode === 'navigate' ? cache.match('./index.html') : Response.error()));
            })
        )
    );
});

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
