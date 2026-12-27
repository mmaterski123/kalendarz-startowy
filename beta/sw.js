// Retire the separate BETA service worker on already-installed clients.
// The production service worker is a different file and scope.
const betaScope = new URL(self.registration.scope);
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  if (!betaScope.pathname.endsWith("/beta/")) return;
  try {
    const sub = await self.registration.pushManager?.getSubscription();
    if (sub) await sub.unsubscribe();
  } catch (error) { console.warn("Nie udało się wyłączyć beta Push", error); }
  try {
    const prefix = "starty:" + betaScope.pathname + ":";
    for (const key of await caches.keys()) if (key.startsWith(prefix)) await caches.delete(key);
  } catch (error) { console.warn("Nie udało się wyczyścić beta cache", error); }
  await self.registration.unregister();
})()));
