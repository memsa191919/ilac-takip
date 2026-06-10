var CACHE_NAME = 'ilac-takip-v1';
var urlsToCache = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) {
        return cache.addAll(urlsToCache);
      })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(cacheNames) {
      return Promise.all(
        cacheNames.filter(function(cacheName) {
          return cacheName !== CACHE_NAME;
        }).map(function(cacheName) {
          return caches.delete(cacheName);
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function(event) {
  event.respondWith(
    caches.match(event.request)
      .then(function(response) {
        if (response) return response;
        return fetch(event.request).then(function(response) {
          if (!response || response.status !== 200) return response;
          var responseToCache = response.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(event.request, responseToCache);
          });
          return response;
        });
      })
  );
});

self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var client = clientList[i];
        if (client.url.indexOf('./') !== -1 && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow('./index.html');
      }
    })
  );
});

self.addEventListener('message', function(event) {
  if (event.data && event.data.type === 'CHECK_NOTIFICATIONS') {
    var data = event.data.payload;
    if (data && data.alerts && data.alerts.length > 0) {
      var title = 'İlaç Takip Uyarısı';
      var body = data.alerts.length + ' kalemda stok veya SKT uyarısı var!';
      var items = data.alerts.slice(0, 5).map(function(a) { return '- ' + a; }).join('\n');
      if (data.alerts.length > 5) {
        items += '\n...ve ' + (data.alerts.length - 5) + ' tane daha';
      }
      self.registration.showNotification(title, {
        body: items,
        icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><rect width="192" height="192" rx="20" fill="%231a5276"/><text x="96" y="130" font-size="100" text-anchor="middle" fill="white">💊</text></svg>',
        badge: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="10" fill="%23e74c3c"/><text x="48" y="65" font-size="50" text-anchor="middle" fill="white">⚠</text></svg>',
        tag: 'ilac-takip-alert',
        renotify: true,
        requireInteraction: false,
        vibrate: [200, 100, 200]
      });
    }
  }
});
