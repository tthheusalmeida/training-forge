/* Forja: funciona sem internet depois da primeira visita. */
var CACHE = 'forja-v18';
var CORE = [
  './',
  'index.html',
  'components/theme.js',
  'styles.css',
  'core.js',
  'components/splash.js',
  'context.js',
  'components/format.js',
  'components/motion.js',
  'components/collapse.js',
  'storage.js',
  'components/icon.js',
  'components/field.js',
  'components/stepper.js',
  'components/sheet.js',
  'components/rank-badge.js',
  'components/card.js',
  'components/segmented-tabs.js',
  'components/switch-row.js',
  'components/charts.js',
  'components/tab-bar.js',
  'screens/common.js',
  'screens/today.js',
  'screens/progress.js',
  'screens/plan.js',
  'screens/settings.js',
  'screens/sheets.js',
  'screens/about.js',
  'screens/onboarding.js',
  'app.js',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
  'icon-maskable-512.png',
  'favicon.ico',
  'favicon-16.png',
  'favicon-32.png',
  'logo.png',
  'images/mascote-homem.webp',
  'images/mascote-mulher.webp',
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
/* fontes e ilustrações enfeitam o app: se uma falhar, a instalação continua */
var OPTIONAL_FILES = CORE.filter(function (url) {
  return url.indexOf('fonts/') === 0 || url.indexOf('images/') === 0;
});
var APP_FILES = CORE.filter(function (url) {
  return OPTIONAL_FILES.indexOf(url) < 0;
});

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(function (cache) {
        var fresh = function (url) {
          return new Request(url, { cache: 'reload' });
        };
        return cache.addAll(APP_FILES.map(fresh)).then(function () {
          return Promise.all(
            OPTIONAL_FILES.map(function (url) {
              return cache.add(fresh(url)).catch(function () {});
            }),
          ); // fonte ou imagem que falhar não cancela a instalação
        });
      })
      .then(function () {
        return self.skipWaiting();
      }),
  );
});
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (cacheNames) {
        return Promise.all(
          cacheNames
            .filter(function (cacheName) {
              return cacheName !== CACHE;
            })
            .map(function (cacheName) {
              return caches.delete(cacheName);
            }),
        );
      })
      .then(function () {
        return self.clients.claim();
      }),
  );
});
self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;
  var url = new URL(request.url);
  if (url.origin !== location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(request, { ignoreSearch: request.mode === 'navigate' }).then(function (cached) {
        if (cached) return cached;
        if (request.mode === 'navigate')
          return cache.match('index.html').then(function (indexPage) {
            return indexPage || fetch(request);
          });
        return fetch(request).then(function (response) {
          if (response && response.ok) cache.put(request, response.clone());
          return response;
        });
      });
    }),
  );
});
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var index = 0; index < list.length; index++) {
        if ('focus' in list[index]) return list[index].focus();
      }
      return self.clients.openWindow('./');
    }),
  );
});
/* Reservado para push de servidor (próxima etapa). */
self.addEventListener('push', function (event) {
  var payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (error) {}
  event.waitUntil(
    self.registration.showNotification(payload.title || 'Forja', {
      body: payload.body || '',
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      data: { url: './' },
    }),
  );
});
