// Network first. Only a reader's explicit offline selection is cached.
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  event.respondWith(
    fetch(request).catch(async () => {
      const store = await caches.open('hs-books');
      const response = await store.match(request, { ignoreSearch: true });
      if (response) return response;
      if (request.mode === 'navigate')
        return (
          (await store.match('/desk/')) ||
          new Response('当前离线，尚未保存文章。', {
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          })
        );
      return Response.error();
    }),
  );
});
