/* عامل الخدمة: يجعل التطبيق يعمل دون إنترنت (ما عدا التلاوات التي تُبث مباشرة). غيّر الرقم عند كل تحديث. */
const CACHE = 'quran-v5';
const FILES = ['./', 'index.html', 'style.css', 'i18n.js', 'app.js', 'prayer.js', 'manifest.webmanifest', 'privacy.html',
  'data/meta.json', 'data/quran.json', 'data/en.json', 'data/tafsir.json', 'data/cities.json',
  'fonts/amiri-arabic-400-normal.woff2', 'fonts/amiri-arabic-700-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // التلاوات تمر مباشرة
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
