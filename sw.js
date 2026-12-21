const CACHE_NAME = 'Click-0050';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/parent-config.js',
  './js/app.js',
  './js/pet.js',
  './js/cycle.js',
  './js/parent.js',
  './js/chits-content.js',
  './save.html',
  './load.html',
  './cheats.html',
  './js/cheats.js',
  './img/ruble.png'
];

// Установка: скачиваем и кэшируем все файлы
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Кэширование файлов...');
        return cache.addAll(urlsToCache);
      })
  );
  self.skipWaiting(); // Сразу активируем новый SW
});

// Активация: удаляем старый кэш
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('Удаление старого кэша:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Стратегия Cache First (Сначала ищем в кэше, потом в сети)
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Если файл есть в кэше - отдаем его
        if (response) {
          return response;
        }
        // Если нет - качаем из сети
        return fetch(event.request).then(
          function(response) {
            // Проверяем, что ответ валидный
            if(!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            // (Опционально) можно кэшировать новые картинки на лету
            return response;
          }
        );
      })
  );
});
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'GET_VERSION') {
    event.source.postMessage({ type: 'VERSION', version: CACHE_NAME });
  }
});
