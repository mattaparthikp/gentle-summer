// The build prepends VERSION, APP_VERSION and FILES. Cache the public shell only.
const prefix='gentle-summer-shell-';
const name=prefix+VERSION;
const url=path=>new URL(path,self.registration.scope).href;
const assets=new Set(FILES.map(url));
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(name);
    await cache.addAll(FILES.map(file=>new Request(url(file),{cache:'reload'})));
    const html=await (await cache.match(url('index.html'))).text();
    if(!html.includes(`<meta name="app-version" content="${APP_VERSION}">`)){
      await caches.delete(name);
      throw Error('Deployment still propagating');
    }
  })());
});
// Normally wait for open windows to close. A manual update can activate a complete shell now.
self.addEventListener('message',event=>{
  if(event.data==='APPLY_UPDATE')event.waitUntil(self.skipWaiting());
  if(event.data==='APP_VERSION')event.ports[0]?.postMessage(APP_VERSION);
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==name)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const target=new URL(req.url);
  const shell=req.mode==='navigate'&&[url('./'),url('index.html')].includes(target.origin+target.pathname);
  if(!shell&&!assets.has(req.url))return;
  event.respondWith((async()=>{
    const cache=await caches.open(name);
    return await cache.match(shell?url('index.html'):req.url)||fetch(req);
  })());
});
