const CACHE_NAME = "offline-img-editor-v6";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
];

// インストール時にファイルを個別にキャッシュ（1つ失敗しても全体を止めない）
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const url of ASSETS) {
        try {
          await cache.add(url);
        } catch (err) {
          console.warn("キャッシュスキップ:", url);
        }
      }
    }),
  );
});

// 古いバージョンのキャッシュを自動削除
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

// オフライン対応＆Google Fontsの動的キャッシュ
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Google Fonts のCSS・フォントデータは取得時にキャッシュへ保存してオフラインでも使えるようにする
  if (
    url.origin === "https://fonts.googleapis.com" ||
    url.origin === "https://fonts.gstatic.com"
  ) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((networkResponse) => {
          const clone = networkResponse.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(event.request, clone));
          return networkResponse;
        });
      }),
    );
    return;
  }

  // ローカルアセットはキャッシュ優先
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      return cachedResponse || fetch(event.request);
    }),
  );
});
