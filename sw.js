const CACHE_NAME = 'somiti-app-cache-v1';

// অফলাইনে চালানোর জন্য প্রয়োজনীয় ফাইলসমূহ
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// ১. ইনস্টল ধাপ: অ্যাপের মূল ফাইলগুলো ক্যাশে সংরক্ষণ করা
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// ২. অ্যাক্টিভেট ধাপ: পুরোনো ভার্সনের অপ্রয়োজনীয় ক্যাশ মুছে ফেলা
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// ৩. ফেচ ধাপ: অনলাইনে থাকলে লাইভ সার্ভার থেকে ডাটা নেবে, অফলাইনে থাকলে ক্যাশ থেকে চালাবে
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // অনলাইন থেকে পাওয়া নতুন ফাইল ক্যাশে আপডেট করে রাখা
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // ইন্টারনেট না থাকলে (Offline) ক্যাশ থেকে ফাইল লোড করা
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          // নেভিগেশন রিকোয়েস্টের জন্য index.html রিটার্ন করা
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
      })
  );
});
