// Service Worker — 交班报表助手
const CACHE_NAME = 'report-helper-v31';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
];

// Install: cache all assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Fetch: network-first for page navigation, cache-first for other assets
self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    // 页面导航优先请求网络，保证每次打开都是最新版本；离线时回退缓存
    event.respondWith(
      fetch(event.request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
        return response;
      }).catch(() => {
        return caches.match('./index.html');
      })
    );
  } else {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((resp) => {
          // 识别引擎资源缓存起来，第二次用就不必重新下载
          if (resp && resp.ok && event.request.url.indexOf('/ocr/') >= 0) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return resp;
        });
      })
    );
  }
});
