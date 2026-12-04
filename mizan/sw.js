/* Offline support. The whole app is stored at install time, then served from the
   cache. Financial data is never cached here: it stays in IndexedDB.
   Release: change VERSION here and in js/pwa.js, and add any new file to FILES. */
const VERSION = '0.1.0';
const PREFIX = 'mizan-app-';
const CACHE = PREFIX + VERSION;
const FILES = [
  './', 'manifest.webmanifest',
  'css/tokens.css', 'css/fonts.css', 'css/base.css', 'css/components.css', 'css/layout.css', 'css/views.css',
  'js/boot.js', 'js/main.js', 'js/prefs.js', 'js/pwa.js',
  'js/core/catalog.js', 'js/core/dates.js', 'js/core/ledger.js', 'js/core/money.js', 'js/core/search.js',
  'js/data/backup.js', 'js/data/db.js', 'js/data/store.js',
  'js/i18n/ar.js', 'js/i18n/en.js', 'js/i18n/fr.js',
  'js/ui/category-form.js', 'js/ui/dom.js', 'js/ui/form.js', 'js/ui/sheet.js', 'js/ui/toast.js',
  'js/ui/transaction-form.js', 'js/ui/wallet-form.js',
  'js/views/overview.js', 'js/views/settings.js', 'js/views/transaction-row.js', 'js/views/transactions.js', 'js/views/wallets.js',
  'assets/fonts/plex-arabic-400.woff2', 'assets/fonts/plex-arabic-500.woff2', 'assets/fonts/plex-arabic-700.woff2',
  'assets/fonts/plex-latin-400.woff2', 'assets/fonts/plex-latin-500.woff2', 'assets/fonts/plex-latin-700.woff2',
  'assets/icons/icon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png', 'assets/icons/apple-touch-icon.png'
];
/* While developing, prefer the files on disk and use the cache only offline. */
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const ROOT = new URL('./', location).href;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  /* Other sites share this origin: only remove our own old caches. */
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (event) => { if (event.data === 'activate') self.skipWaiting(); });

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  if (request.method !== 'GET' || !url.href.startsWith(ROOT)) return;
  const key = url.href === ROOT + 'index.html' ? ROOT : url.href;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(key);
    if (!saved) return fetch(request);
    if (!LOCAL) return saved;
    try { return await fetch(key, { cache: 'no-cache' }); } catch { return saved; }
  })());
});
