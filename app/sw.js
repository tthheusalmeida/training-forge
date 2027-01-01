/* Forja: funciona sem internet depois da primeira visita. */
var CACHE = 'forja-v10';
var CORE = [
  './',
  'index.html',
  'styles.css',
  'core.js',
  'app.js',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
  'fonts/anton-latin-400-normal.woff2',
  'fonts/barlow-condensed-latin-500-normal.woff2',
  'fonts/barlow-condensed-latin-600-normal.woff2',
  'fonts/barlow-condensed-latin-700-normal.woff2',
  'fonts/barlow-condensed-latin-800-normal.woff2',
  'fonts/barlow-latin-400-normal.woff2',
  'fonts/barlow-latin-500-normal.woff2',
  'fonts/barlow-latin-600-normal.woff2',
  'fonts/barlow-latin-700-normal.woff2',
];

/* Estratégia: o conjunto de arquivos do app é guardado inteiro em um cache com versão (CACHE).
   Uma versão nova só entra quando TODOS os arquivos essenciais foram baixados; assim nunca se misturam
   app.js de uma versão com core.js de outra. Ao publicar uma atualização, mude o número em CACHE.
   Depois de ativar, o app se recarrega sozinho quando é seguro (veja tryUpdate em app.js). */
var APP = CORE.filter(function (u) {
  return u.indexOf('fonts/') !== 0;
});
var FONTS = CORE.filter(function (u) {
  return u.indexOf('fonts/') === 0;
});

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches
      .open(CACHE)
      .then(function (c) {
        var fresh = function (u) {
          return new Request(u, { cache: 'reload' });
        };
        return c.addAll(APP.map(fresh)).then(function () {
          return Promise.all(
            FONTS.map(function (u) {
              return c.add(fresh(u)).catch(function () {});
            }),
          ); // fonte que falhar não cancela a instalação
        });
      })
      .then(function () {
        return self.skipWaiting();
      }),
  );
});
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches
      .keys()
      .then(function (ks) {
        return Promise.all(
          ks
            .filter(function (k) {
              return k !== CACHE;
            })
            .map(function (k) {
              return caches.delete(k);
            }),
        );
      })
      .then(function () {
        return self.clients.claim();
      }),
  );
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(function (c) {
      return c.match(req, { ignoreSearch: req.mode === 'navigate' }).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate')
          return c.match('index.html').then(function (idx) {
            return idx || fetch(req);
          });
        return fetch(req).then(function (res) {
          if (res && res.ok) c.put(req, res.clone());
          return res;
        });
      });
    }),
  );
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ('focus' in list[i]) return list[i].focus();
      }
      return self.clients.openWindow('./');
    }),
  );
});
/* Reservado para push de servidor (próxima etapa). */
self.addEventListener('push', function (e) {
  var d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch (x) {}
  e.waitUntil(
    self.registration.showNotification(d.title || 'Forja', {
      body: d.body || '',
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      data: { url: './' },
    }),
  );
});
