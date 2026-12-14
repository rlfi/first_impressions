// ResLife Hub service worker — push notifications for the Catch Team.
// No fetch handler: the Hub loads exactly as it did before.
const CATCH_API = 'https://reslife-catch-team.mgrobinson07.workers.dev';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', event => {
  event.waitUntil((async () => {
    let items = [];
    try {
      const sub = await self.registration.pushManager.getSubscription();
      if (sub) {
        const r = await fetch(CATCH_API + '/inbox', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        items = (await r.json()).items || [];
      }
    } catch (e) {}
    if (!items.length) items = [{ title: 'Catch Team', body: 'You have an update. Tap to open.' }];
    await Promise.all(items.map((it, i) => self.registration.showNotification(it.title, {
      body: it.body,
      icon: 'icon-180.png',
      badge: 'icon-180.png',
      tag: 'catch-' + (it.id || Date.now() + i),
      data: { url: 'catch-team.html' },
    })));
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || 'catch-team.html', self.registration.scope).href;
  event.waitUntil((async () => {
    const wins = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.includes('catch-team.html')) { await w.focus(); w.postMessage('refresh'); return; }
    }
    if (wins[0] && 'navigate' in wins[0]) { await wins[0].navigate(url); return wins[0].focus(); }
    return clients.openWindow(url);
  })());
});
