// File: sw.js (Lưu ở thư mục ngoài cùng)
self.addEventListener('install', (e) => {
    console.log('[WMS AUTO] Cài đặt Service Worker thành công!');
    self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
    // Tạm thời cho phép tải thẳng mọi thứ từ mạng (Không cache để test cho dễ)
    e.respondWith(fetch(e.request));
});