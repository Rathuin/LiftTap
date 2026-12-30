const VERSION='1.3.1',CACHE='lifttap-'+VERSION;
const FILES=['./index.html','./style.css?v='+VERSION,'./app.js?v='+VERSION,'./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const urlFor=f=>new URL(f,self.registration.scope);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{
  const results=await Promise.all(FILES.map(async f=>{
   const request=new Request(urlFor(f),{cache:'reload'}),response=await fetch(request);
   if(!response.ok)throw Error('App file unavailable: '+f);
   if(f==='./index.html'){const html=await response.clone().text();if(!html.includes('app.js?v='+VERSION)||!html.includes('style.css?v='+VERSION))throw Error('App shell version mismatch')}
   if(f.startsWith('./app.js')){const js=await response.clone().text();if(!js.includes("const VERSION='"+VERSION+"'"))throw Error('Script version mismatch')}
   return [request,response];
  }));
  await Promise.all(results.map(([request,response])=>cache.put(request,response)));
 }catch(error){await caches.delete(CACHE);throw error}
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 // Keep the previous cache for any open tab, bound older cache growth.
 const old=(await caches.keys()).filter(k=>k.startsWith('lifttap-')&&k!==CACHE).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}));
 await Promise.all(old.slice(1).map(k=>caches.delete(k)));
})()));
self.addEventListener('message',e=>{if(e.data?.type==='LIFTTAP_VERSION'&&e.ports[0])e.ports[0].postMessage({version:VERSION})});
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(urlFor('./').pathname))return;
 if(url.pathname.endsWith('/version.json')){e.respondWith(fetch(e.request,{cache:'no-store'}));return}
 if(e.request.mode==='navigate'||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/')){
  e.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(urlFor('./index.html').href)||await fetch(e.request)})());return;
 }
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE),current=FILES.some(f=>urlFor(f).href===url.href);
  if(current){const saved=await cache.match(e.request);if(saved)return saved}
  if(/\/(?:app\.js|style\.css)$/.test(url.pathname)&&url.searchParams.has('v')){
   const v=url.searchParams.get('v'),key='lifttap-'+v;
   if(/^\d+\.\d+\.\d+$/.test(v)&&v!==VERSION&&(await caches.keys()).includes(key)){const old=await (await caches.open(key)).match(e.request);if(old)return old}
  }
  const response=await fetch(e.request,{cache:'no-store'});if(response.ok&&current)await cache.put(e.request,response.clone());return response;
 })());
});

