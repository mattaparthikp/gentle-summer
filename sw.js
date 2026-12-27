const VERSION='494fa0897eee6b30', APP_VERSION='v2.0.18', FILES=["index.html","seats.html","blog.html","blog-zingbus.html","offers-bus.html","offers-hotels.html","offers-movies.html","offers-dining.html","offers-activities.html","pdf-reader.js","pdf-worker.js","pdf-license.txt","app.webmanifest","icon-180.png","icon-192.png","icon-512.png","travel-source-sans-3.woff2","travel-source-sans-3-license.txt","travel-coast.webp","travel-city.webp","travel-sky.webp","travel-hills.webp","travel-lake.webp","travel-palms.webp","travel-peaks.webp","travel-temple.webp","travel-falls.webp","travel-dusk.webp","travel-isle.webp","travel-cloud.webp","travel-fuji.webp","travel-santorini.webp","drift.css?v=2677ca723bc4","travel-home.css?v=2eb7978a84c9","travel-trip.css?v=9c336d2dbf4a","travel.css?v=14bd3ef762b3","places.css?v=5f7e098cc85c","summer-controls.css?v=8a6869f484b5","finance-studio.css?v=6ba4412c6b23","experiences.css?v=9c151e0f133d","dining.css?v=ae9c4f5bc685","voucher-wallet.css?v=07b28b5ef4b8","local-documents.css?v=b4c96f424242","spare-seats.css?v=ce0ba3d0f217","travel-art.js?v=69b54493f9fd","drift.js?v=5b58d10e7720","travel-costs.js?v=fed66621ad64","local-documents.js?v=26c46a90a2b9","places.js?v=6ac9981ba468","travel.js?v=6f864aeea478","summer-controls.js?v=154edf14462c","money.js?v=d50b0bb5fd20","earned.js?v=173207fce3a6","savings.js?v=cfdb29a6508c","finance-studio.js?v=256e1c677433","experiences.js?v=c3cff1aa99d4","dining.js?v=a7394fbf6713","voucher-wallet.js?v=60e8da35c775","private-space.js?v=1bd76842b427","spare-seats.js?v=4c2c3811153d","account.js?v=a51cf35c96fe","journal.js?v=700af1db6a04"];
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
