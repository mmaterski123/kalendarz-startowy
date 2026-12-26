// Cache only the self-contained read-only page. Never store API or OAuth responses.
const base = new URL(self.registration.scope);
const prefix = "starty:" + base.pathname + ":";
const cacheName = prefix + "offline-3";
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
     ![base.pathname,base.pathname+"index.html"].includes(url.pathname)) return;
  event.respondWith(fetch(req).catch(async () => (await caches.open(cacheName)).match(fallback)));
});

self.addEventListener("push",event=>{
  const topic=event.data?.json()?.topic;
  const messages={
    admin_account:"Nowe konto czeka na zatwierdzenie.",
    admin_suggestion:"Nowa sugestia wydarzenia czeka na sprawdzenie.",
    test:"Test działa! Powiadomienia docierają na to urządzenie.",
    members:"Do kalendarza dołączyła nowa osoba. Sprawdź, kto to!",
    friends:"Ktoś dodał Cię do znajomych.",
    events:"Masz nową wiadomość w kalendarzu.",
    registration:"Zmieniły się informacje o zapisach lub opłatach.",
    places:"Zmieniła się dostępność miejsc na obserwowanych zawodach."
  };
  event.waitUntil(self.registration.showNotification("Kalendarz startowy",{
    body:messages[topic]||"Sprawdź nowości w kalendarzu.",
    icon:new URL("icon-192.png",base).href,
    data:{topic}
  }));
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const tabs=await self.clients.matchAll({type:"window"});
    const tab=tabs.find(t=>new URL(t.url).pathname===base.pathname);
    if(tab){await tab.focus();tab.postMessage("push-open");return}
    await self.clients.openWindow(base.href);
  })());
});
