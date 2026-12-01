/* Service Worker · 광고 없는 PDF 리더기
   동일 출처의 정적 파일만 캐시합니다. 외부 네트워크 요청은 만들지 않습니다.

   공유하기(share_target)로 들어온 POST는 여기서 가로채
   PDF를 기기 안 Cache Storage에 잠시 보관한 뒤 앱 화면(?shared=1)으로 넘깁니다.
   파일은 외부로 전송되지 않고, 앱이 열어 본 뒤 바로 지웁니다. */
const CACHE = 'pdf-reader-v2';
const SHARE_CACHE = 'pdf-reader-share';          /* 공유받은 PDF 임시 보관함 (기기 안) */
const SCOPE = self.registration.scope;
const SHARE_PATH = new URL('share-target', SCOPE).pathname;
const SHARE_FILE_URL = new URL('share-target/file', SCOPE).href;
const SHARE_REDIRECT = new URL('?shared=1', SCOPE).href;
const CORE = [
  SCOPE,
  new URL('index.html', SCOPE).href,
  new URL('manifest.json', SCOPE).href,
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
      return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== SHARE_CACHE; })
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

/* 공유하기로 받은 파일을 기기 안에 보관하고 앱으로 리다이렉트한다. */
async function handleSharedFile(request) {
  try {
    const form = await request.formData();
    const file = form.get('file');
    const cache = await caches.open(SHARE_CACHE);
    if (file && typeof file !== 'string' && file.size > 0) {
      await cache.put(SHARE_FILE_URL, new Response(file, {
        headers: {
          'Content-Type': file.type || 'application/pdf',
          'X-Share-Name': encodeURIComponent(file.name || '공유받은 문서.pdf')
        }
      }));
    } else {
      await cache.delete(SHARE_FILE_URL);
    }
  } catch (err) {
    /* 형식이 맞지 않아도 앱 화면으로는 넘긴다. */
  }
  return Response.redirect(SHARE_REDIRECT, 303);
}

self.addEventListener('fetch', function (event) {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;      /* 외부 요청은 손대지 않음 */

  /* 공유하기(POST) → 기기 안 보관 후 앱으로 이동 */
  if (request.method === 'POST' && url.pathname === SHARE_PATH) {
    event.respondWith(handleSharedFile(request));
    return;
  }

  if (request.method !== 'GET') return;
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
