// Cache only the self-contained read-only page. Never store API or OAuth responses.
const base = new URL(self.registration.scope);
const prefix = "starty:" + base.pathname + ":";
const cacheName = prefix + "offline-1";
const fallback = new URL("offline.html",base).href;
self.addEventListener("install", event => event.waitUntil((async () => {
  const page = await fetch(fallback,{cache:"reload"});
  if(!page.ok || !page.headers.get("content-type")?.includes("text/html")) throw Error("offline.html");
  await (await caches.open(cacheName)).put(fallback,page);
  await self.skipWaiting();
})()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  for(const key of await caches.keys()) if(key.startsWith(prefix) && key!==cacheName) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener("fetch", event => {
  const req=event.request, url=new URL(req.url);
  if(req.mode!=="navigate" || req.method!=="GET" || url.origin!==base.origin ||
     ![base.pathname,base.pathname+"index.html"].includes(url.pathname) || url.search) return;
  event.respondWith(fetch(req).catch(async () => (await caches.open(cacheName)).match(fallback)));
});
