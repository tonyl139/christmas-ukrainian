// Offline cache. Bump CORE on every release. Bump HEAVY only when existing audio, the speech model or vendor files change (about 25 MB).
const CORE='cu-v11',HEAVY='cu-heavy-1';
const heavy=f=>/^(audio|vendor)\/|\.onnx$/.test(f);
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const files=await(await fetch('files.json',{cache:'reload'})).json(),core=await caches.open(CORE),big=await caches.open(HEAVY);
  await core.addAll(files.filter(f=>!heavy(f)).map(f=>new Request(f,{cache:'reload'})));
  const left=[];for(const f of files.filter(heavy))if(!await big.match(f))left.push(f);
  while(left.length)await Promise.all(left.splice(0,8).map(async f=>{const r=await fetch(f,{cache:'reload'});if(!r.ok)throw Error(f);await big.put(f,r)}));
  await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('cu-')&&k!==CORE&&k!==HEAVY).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// App files: network first so updates arrive, but give up after 2 seconds on a weak signal. Heavy files: cache first.
self.addEventListener('fetch',e=>{
  const scope=self.registration.scope;if(e.request.method!=='GET'||!e.request.url.startsWith(scope))return;
  const f=e.request.url.slice(scope.length).split(/[?#]/)[0];
  e.respondWith((async()=>{
    if(heavy(f))return await(await caches.open(HEAVY)).match(f)||fetch(e.request);
    const c=await caches.open(CORE),hit=await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?await c.match('index.html'):undefined);
    const net=fetch(e.request).then(r=>{if(r.ok&&!r.redirected)c.put(e.request,r.clone());return r});
    if(!hit)return net;
    net.catch(()=>{});
    return Promise.race([net.then(r=>r.ok?r:hit).catch(()=>hit),new Promise(r=>setTimeout(()=>r(hit),2000))]);
  })());
});
