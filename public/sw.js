/* Muestra las notificaciones de productos nuevos. No guarda páginas ni datos. */
self.addEventListener('push', (e) => {
  e.waitUntil(fetch('/api/avisos/', { cache: 'no-store' }).then((r) => r.json()).catch(() => ({})).then((a) =>
    self.registration.showNotification(a.titulo || 'Hay novedades en Squishgt', {
      body: a.texto || 'Entra a ver los squishies nuevos.', icon: '/icono-192.png', badge: '/insignia.png', tag: 'novedades', lang: 'es',
    })));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow('/#nuevos'));
});
