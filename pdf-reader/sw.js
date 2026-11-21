/* Service Worker · 광고 없는 PDF 리더기
   동일 출처의 정적 파일만 캐시합니다. 외부 네트워크 요청은 만들지 않습니다. */
const CACHE = 'pdf-reader-v1';
const SCOPE = self.registration.scope;
const CORE = [
  SCOPE,
  new URL('index.html', SCOPE).href,
  new URL('manifest.webmanifest', SCOPE).href,
  new URL('icon-192.png', SCOPE).href,
  new URL('icon-512.png', SCOPE).href
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(CORE);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function cachePut(request, response) {
  if (response && response.ok && response.type === 'basic') {
    const copy = response.clone();
    caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
  }
  return response;
}

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;      /* 외부 요청은 손대지 않음 */
  if (url.pathname.indexOf(new URL(SCOPE).pathname) !== 0) return;

  /* 화면 이동은 네트워크 우선(업데이트 반영), 실패하면 캐시 */
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(function (res) { return cachePut(request, res); })
        .catch(function () {
          return caches.match(request).then(function (hit) {
            return hit || caches.match(new URL('index.html', SCOPE).href);
          });
        })
    );
    return;
  }

  /* 그 밖의 정적 파일은 캐시 우선 */
  event.respondWith(
    caches.match(request).then(function (hit) {
      if (hit) return hit;
      return fetch(request).then(function (res) { return cachePut(request, res); })
        .catch(function () { return caches.match(new URL('index.html', SCOPE).href); });
    })
  );
});
