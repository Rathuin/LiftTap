const CACHE='lifttap-1.2.0';
const FILES=['./','./index.html','./style.css?v=1.2.0','./app.js?v=1.2.0','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('lifttap-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);if(e.request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
 if(url.pathname.endsWith('/version.json')){e.respondWith(fetch(e.request,{cache:'no-store'}));return}
 if(e.request.mode==='navigate'||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/')){
 e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(new URL('./index.html',self.registration.scope),copy))}return r}).catch(async()=>await (await caches.open(CACHE)).match(new URL('./index.html',self.registration.scope))||Response.error()));return}
 e.respondWith((async()=>{const cache=await caches.open(CACHE);const current=FILES.some(f=>new URL(f,self.registration.scope).href===url.href);if(current){const saved=await cache.match(e.request);if(saved)return saved}const r=await fetch(e.request,{cache:'no-store'});if(r.ok&&current)await cache.put(e.request,r.clone());return r})());
});
