const VERSION='e8f0c59d4e9ee528', FILES=["index.html","app.webmanifest","icon-180.png","icon-192.png","icon-512.png","travel-geist.woff2","travel-font-license.txt","travel-coast.webp","travel-city.webp","travel-sky.webp","travel-hills.webp","travel-lake.webp","travel-palms.webp","travel-peaks.webp","travel-temple.webp","travel-falls.webp","travel-dusk.webp","travel-isle.webp","styles.css?v=da71ae73c49d","finance.css?v=fe04eab33e91","pickers.css?v=307cbf83cef5","kept.css?v=49933dd493d9","plate.css?v=0cc0e883d177","life.css?v=1cb1608e1583","daybook.css?v=5a468f8a1236","notes.css?v=a77915a96049","calendar.css?v=1200318679c7","watch.css?v=6fcaa1e1fded","watch-shelf.css?v=a9bfb78a0702","cinemas.css?v=0cc37197dd49","cin-pz.css?v=0cc37197dd49","cin-detail.css?v=02d7535e1b4d","cin-book.css?v=b5ac01cb322b","cin-book2.css?v=5823d6674b92","cin-film.css?v=75108399f149","restaurants.css?v=1b8bdcb80d64","vouchers.css?v=130ebecfbff7","grocery.css?v=d6092b724968","vault.css?v=1d42497d6b53","travel.css?v=9b00b6fbc218","travel-home.css?v=1c308707213b","travel-trip.css?v=094eeb0d8d87","apps.css?v=7fcf92f4a592","mobile.css?v=b56da8d8a7f4","money.css?v=e8759a300365","drift.css?v=9df5384dfe24","cinemas.js?v=c1fd53219ccc","restaurants.js?v=6201716de628","vouchers.js?v=8353bb96cd63","grocery.js?v=fbf8540089e5","vault.js?v=611149cb6c1c","apps.js?v=a515b2d31d05","savings.js?v=f01ac03ead1e","travel-art.js?v=f6873da7ceb7","drift.js?v=cb11e3afd79d","travel.js?v=5b7a488a5d03","money.js?v=6b1cd7148ca9","app.js?v=28fd07e4e40c","pickers.js?v=a31dbffb5790","mobile.js?v=f6575c3973c6"];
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
