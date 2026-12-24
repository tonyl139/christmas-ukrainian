// Offline cache. Bump VERSION when files change so phones pick up the update.
const VERSION='cu-v1';
const FILES=['./','index.html','phrases.js','match.js','audio.js','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('cu-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Network first so updates arrive, but give up after 2 seconds on a weak signal. Audio never changes within a version: cache first.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{
    const c=await caches.open(VERSION),hit=await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?await c.match('index.html'):undefined);
    if(hit&&e.request.url.endsWith('audio.js'))return hit;
    const net=fetch(e.request).then(r=>{if(r.ok&&!r.redirected)c.put(e.request,r.clone());return r});
    if(!hit)return net;
    net.catch(()=>{});
    return Promise.race([net.then(r=>r.ok?r:hit).catch(()=>hit),new Promise(r=>setTimeout(()=>r(hit),2000))]);
  })());
});
