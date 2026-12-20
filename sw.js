const CACHE = 'kolong-lunch-v8';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'css/base.css',
  'js/app.js', 'js/bones.js', 'js/browse.js', 'js/controls.js', 'js/core.js',
  'js/personal.js', 'js/restaurants.js', 'js/state.js', 'js/texts.js', 'js/ui.js',
  'menu.html', 'css/menu.css', 'js/menu.js', 'js/menu-core.js',
  'js/dev-view.js', 'js/devnotes.js', 'js/devnotes-core.js', 'css/devnotes.css',
  'sprites/front.webp', 'sprites/curious.webp', 'icon-180.png', 'icon-192.png', 'icon-512.png'
];
const localUrls = new Set(FILES.map(file => new URL(file, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('kolong-lunch-') && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !localUrls.has(event.request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(event.request);
      if (response.ok) {
        try { await cache.put(event.request, response.clone()); } catch { /* Cache space can run out. */ }
      }
      return response;
    } catch {
      return await cache.match(event.request) ?? Response.error();
    }
  })());
});
