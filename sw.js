// Patio Cinco · abre aunque la red falle y se actualiza sola.
// 1) Al instalarse guarda una copia de la app (si algún archivo falla, guarda los demás).
// 2) Al abrir una página: intenta la versión nueva, pero si la red no responde en 3 s usa la copia guardada.
const CACHE = 'patiocinco-v20261201a';
const SHELL = [
  './sobres.html', './compras.html', './inventario.html', './resultados.html',
  './sobres-inv.js', './inv-catalog.js', './patio-cinco.css', './tema-sitio.css', './tema-sub.css',
  './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './favicon.svg', './favicon.ico',
  './p-logo.png', './logo.png', './logo-dark.png',
  './fonts/montserrat-latin-400-normal.woff2', './fonts/montserrat-latin-500-normal.woff2',
  './fonts/montserrat-latin-600-normal.woff2', './fonts/montserrat-latin-700-normal.woff2',
  './fonts/montserrat-latin-800-normal.woff2',
  './fonts/barlow-condensed-latin-500-normal.woff2', './fonts/barlow-condensed-latin-600-normal.woff2'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => null)))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
function saved(req) {
  return caches.open(CACHE).then(c => c.match(req, {ignoreSearch: true}).then(r => r || c.match('./sobres.html')));
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // Google, Firebase, CDN: directo a la red
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
  if (isPage) {
    const fresh = fetch(req, {cache: 'no-store'}).then(r => {
      if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return r;
    });
    e.waitUntil(fresh.catch(() => null));
    const timeout = new Promise(res => setTimeout(res, 3000)).then(() => saved(req));
    e.respondWith(Promise.race([fresh.catch(() => saved(req)), timeout]).then(r => r || fresh));
    return;
  }
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(r => r || fetch(req).then(res => {
    if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return res;
  })));
});
