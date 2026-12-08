/* DTL 서비스 워커 — 정적 자산 캐시 + 오프라인 폴백
 * 데이터(Airtable)는 크로스 오리진이라 캐시하지 않음 (항상 네트워크)
 */
const CACHE = 'dtl-v32';
const ASSETS = [
  './',
  'index.html',
  'en.html',
  'global.html',
  'booking.html',
  'ranking.html',
  'results.html',
  'schedule.html',
  'social.html',
  'teammatch.html',
  'travel.html',
  'js/api.js',
  'manifest.json',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'images/autumn-leaves.svg',
  'images/autumn-field.svg',
  'images/logo-wide.jpg',
  'images/logo-emblem.jpg',
  'images/banner-sporty.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 같은 오리진 GET만 처리: 네트워크 우선, 실패 시 캐시 폴백 (항상 최신 페이지 + 오프라인 대비)
// HTML은 브라우저 HTTP 캐시(GitHub Pages max-age=600)를 거치지 않고 항상 서버에 재검증 —
// 그렇지 않으면 배포 후 최대 10분간 예전 화면이 나올 수 있음 (ETag 304라 부담 없음)
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const isHTML = e.request.mode === 'navigate' || (e.request.headers.get('accept') || '').includes('text/html');
  e.respondWith((async () => {
    try {
      const res = isHTML ? await fetch(e.request.url, { cache: 'no-cache' }) : await fetch(e.request);
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    } catch (err) {
      return (await caches.match(e.request)) || Response.error();
    }
  })());
});
