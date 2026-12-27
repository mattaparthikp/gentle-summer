const VERSION='c3d803f6b05aae32', APP_VERSION='v2.0.14', FILES=["index.html","blog.html","blog-zingbus.html","offers-bus.html","offers-hotels.html","offers-movies.html","offers-dining.html","offers-activities.html","pdf-reader.js","pdf-worker.js","pdf-license.txt","app.webmanifest","icon-180.png","icon-192.png","icon-512.png","travel-source-sans-3.woff2","travel-source-sans-3-license.txt","travel-coast.webp","travel-city.webp","travel-sky.webp","travel-hills.webp","travel-lake.webp","travel-palms.webp","travel-peaks.webp","travel-temple.webp","travel-falls.webp","travel-dusk.webp","travel-isle.webp","travel-cloud.webp","travel-fuji.webp","travel-santorini.webp","drift.css?v=9bdfc359bfd0","travel-home.css?v=0d14a6dc175c","travel-trip.css?v=9c336d2dbf4a","travel.css?v=14bd3ef762b3","summer-controls.css?v=8a6869f484b5","finance-studio.css?v=6ba4412c6b23","experiences.css?v=9c151e0f133d","voucher-wallet.css?v=07b28b5ef4b8","local-documents.css?v=b4c96f424242","travel-art.js?v=69b54493f9fd","drift.js?v=5b58d10e7720","travel-costs.js?v=fed66621ad64","local-documents.js?v=26c46a90a2b9","travel.js?v=29623cee1dd2","summer-controls.js?v=154edf14462c","money.js?v=f05bdbcb9f65","earned.js?v=173207fce3a6","savings.js?v=49ef09436ec4","finance-studio.js?v=256e1c677433","experiences.js?v=591dc5675386","voucher-wallet.js?v=60e8da35c775","private-space.js?v=1bd76842b427","account.js?v=86b979eede23","journal.js?v=729a81e618e0"];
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
