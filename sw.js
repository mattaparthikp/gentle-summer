const VERSION='83c7688e01d37144', FILES=["index.html","app.webmanifest","icon-180.png","icon-192.png","icon-512.png","travel-source-sans-3.woff2","travel-source-sans-3-license.txt","travel-coast.webp","travel-city.webp","travel-sky.webp","travel-hills.webp","travel-lake.webp","travel-palms.webp","travel-peaks.webp","travel-temple.webp","travel-falls.webp","travel-dusk.webp","travel-isle.webp","travel-cloud.webp","travel-fuji.webp","travel-santorini.webp","drift.css?v=7fc029172d98","travel-home.css?v=0d14a6dc175c","travel-trip.css?v=9c336d2dbf4a","travel.css?v=57b2f3e4e2de","summer-controls.css?v=af2991ee7cdf","finance-studio.css?v=e2b90d9fa59d","travel-art.js?v=69b54493f9fd","drift.js?v=5b58d10e7720","travel-costs.js?v=fed66621ad64","travel.js?v=0b4ad92b664f","summer-controls.js?v=619b4915987f","money.js?v=3c5321037541","savings.js?v=a848f3579d63","finance-studio.js?v=75086d1a144f","account.js?v=c8e91d55c2d3","journal.js?v=8f0377f0ee2e"];
// The build prepends VERSION and FILES. Cache the public shell only.
const prefix='gentle-summer-shell-';
const name=prefix+VERSION;
const url=path=>new URL(path,self.registration.scope).href;
const assets=new Set(FILES.map(url));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(name).then(cache=>cache.addAll(
    FILES.map(file=>new Request(url(file),{cache:'reload'}))
  )));
});
// Wait for the old app to close before dropping its offline files.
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
