// عامل الخدمة: يستقبل إشعارات الجوال (طلب متجر انسند لك) حتى لو البرنامج مقفل. ما يخزّن أي ملفات.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: e.data ? e.data.text() : 'كسوة قماش' }; }
  const title = d.title || 'كسوة قماش';
  e.waitUntil(Promise.all([
    self.registration.showNotification(title, {
      body: d.body || '', tag: d.tag || 'kiswa', renotify: true, requireInteraction: true, dir: 'rtl', lang: 'ar',
      icon: 'img/icon-192.png', badge: 'img/app-192.png', vibrate: [400, 150, 400, 150, 600], data: { url: d.url || '#prep', code: d.code || null }
    }),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => cs.forEach(c => c.postMessage({ t: 'kiswa-push', code: d.code || null })))
  ]));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {}, url = new URL('./' + (d.url || '#prep'), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ t: 'kiswa-open', code: d.code || null, url: d.url || null }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
