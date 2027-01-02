const VERSION='834554b4c5e7253c', APP_VERSION='v2.0.22', FILES=["index.html","seats.html","blog.html","vouchers.html","blog-ixigo-newyear.html","blog-zingbus.html","offers-bus.html","offers-hotels.html","offers-movies.html","offers-dining.html","offers-activities.html","pdf-reader.js","pdf-worker.js","pdf-license.txt","app.webmanifest","icon-180.png","icon-192.png","icon-512.png","travel-source-sans-3.woff2","travel-source-sans-3-license.txt","travel-coast.webp","travel-city.webp","travel-sky.webp","travel-hills.webp","travel-lake.webp","travel-palms.webp","travel-peaks.webp","travel-temple.webp","travel-falls.webp","travel-dusk.webp","travel-isle.webp","travel-cloud.webp","travel-fuji.webp","travel-santorini.webp","drift.css?v=2677ca723bc4","travel-home.css?v=2eb7978a84c9","travel-trip.css?v=bcf21a5dbaa3","travel.css?v=14bd3ef762b3","places.css?v=5f7e098cc85c","summer-controls.css?v=8a6869f484b5","finance-studio.css?v=d9dabdac3032","notifications.css?v=7e365881ac94","daily.css?v=38bad93eac16","experiences.css?v=ba639bec9bd8","shortlists.css?v=8bb961f87149","dining.css?v=2108b5fe6324","voucher-wallet.css?v=07b28b5ef4b8","local-documents.css?v=b4c96f424242","spare-seats.css?v=9350d77816ed","travel-art.js?v=69b54493f9fd","drift.js?v=5b58d10e7720","travel-costs.js?v=9f666ff77ae9","local-documents.js?v=26c46a90a2b9","places.js?v=dcc7c20a6a34","travel.js?v=077e2f8b56ac","summer-controls.js?v=154edf14462c","money.js?v=560d768a7be4","earned.js?v=a2dce0fe41c9","savings.js?v=323f27871262","finance-studio.js?v=256e1c677433","experiences.js?v=e1e872ee9e0d","shortlists.js?v=bb5efef78285","dining.js?v=aaedb4c44510","voucher-wallet.js?v=60e8da35c775","private-space.js?v=6e02392ef685","spare-seats.js?v=4c2c3811153d","message-parser.js?v=cc7d51bb9471","daily-art.js?v=cd34e2aed8f0","daily.js?v=cc5b7b75811b","notifications.js?v=2e6eae706558","account.js?v=c202a727d9f2","journal.js?v=5317b9386821"];
// Shared by the offline worker and the paste form. Keep only candidate fields.
globalThis.messageDrafts=(()=>{
  'use strict';
  const secret=/\b(?:otp|o\.t\.p|one[\s-]*time|verification|passcode|password|security code|login code|auth(?:entication)? code|cvv|pin|do not share|never share|reset code|access code)\b/i;
  const skipped=/\b(?:failed|declined|unsuccessful|cancelled|canceled|pending|processing|request(?:ed)?|due date|payment due|will be debited|scheduled debit|credit limit|insufficient|attempted)\b/i;
  const money=/(?:₹|\bINR(?=\s|\d)|\bRs\.?(?=\s|\d))\s*([\d,]+(?:\.\d{1,2})?)/i;
  const clean=s=>(s||'').replace(/https?:\/\/\S+|\S+@\S+|[X*]{2,}\d+|\d{5,}|[<>]/gi,'').replace(/\s+/g,' ').trim().slice(0,80);
  function day(s,now){
    const numeric=s.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})\b/);
    const named=s.match(/\b(\d{1,2})[\s-]+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:[,\s-]+(\d{4}|\d{2})\b(?!:))?/i);
    const iso=s.match(/\b(\d{4})-(\d\d)-(\d\d)\b/);
    const date=numeric||named;
    if(!iso&&!date)return '';
    const y=iso?iso[1]:date[3]||String(now.getFullYear());
    const m=iso?iso[2]:numeric?numeric[2]:'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(named[2].toLowerCase())/3+1;
    const d=iso?iso[3]:date[1];
    const result=[y.length===2?'20'+y:y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
    return Number.isFinite(Date.parse(result))&&new Date(result).toISOString().startsWith(result)?result:'';
  }
  function parse(raw,now=new Date()){
    const s=raw.trim().replace(/\s+/g,' ');
    if(!s||s.length>1800||secret.test(s)||skipped.test(s))return null;
    const movie=/bookmyshow|pvr|inox|cinema|movie|theatre|film\s*:/i.test(s)&&/\btickets?\b|\bbook(?:ing|ed)\b|\bconfirmed\b|show\s*[:\-]/i.test(s);
    const coupon=s.match(/\b(?:coupon|promo|voucher|use)(?:\s+code)?\s*[:\-]?\s*([a-z\d_-]{4,24})\b/i);
    const incoming=/\b(?:credited|received|deposited|refunded|reversed|cashback received)\b/i.test(s);
    const outgoing=/\b(?:debit(?:ed)?|spent|paid|sent|withdrawn|deducted|purchased|transferred|charged|payment successful|payment of|order confirmed)\b/i.test(s);
    const amt=s.split(/\b(?:(?:avl|avail(?:able)?)\.?\s*(?:a\/c\s*)?bal|balance|bal[:.])/i)[0].match(money);
    const amount=amt?Number(amt[1].replaceAll(',','')):0;
    if(!Number.isSafeInteger(Math.round(amount*100)))return null;
    const date=day(s,now);
    const brand=clean(s.match(/\b(swiggy|zomato|uber|ola|amazon|flipkart|myntra|irctc|redbus|zingbus|district|blinkit|zepto|bookmyshow|rapido|bigbasket|ownly|dineout)\b/i)?.[1]);
    if(movie&&!/\b(refund(?:ed)?|reversed)\b/i.test(s)){
      const film=s.match(/(?:\b(?:movie|film|title)\s*[:\-]\s*|\b(?:tickets?|booking|booked|confirmed)\s+(?:confirmed\s+)?for\s+)(.+?)(?=\s+(?:at|on|in)\b|[,;|]|\s+(?:venue|theatre|show|date):|$)/i);
      const venue=s.match(/(?:\b(?:venue|theatre|cinema)\s*[:\-]\s*|\bat\s+(?!\d))(.+?)(?=\s+(?:on|at|show|seat|screen|date|time|paid|amount|tickets?)\b|[;|]|,\s*\d|$)/i);
      const clock=s.match(/\b(\d{1,2}):(\d\d)\s*(am|pm)?\b/i);
      const h=clock?+clock[1]%(clock[3]?12:24)+(/^pm$/i.test(clock[3])?12:0):0;
      const seat=s.match(/\bseats?\s*[:\-]?\s*([a-z]\s?-?\d{1,3}(?:\s*,\s*[a-z]?-?\d{1,3})*)/i);
      return {kind:'movie',name:clean(film?.[1]),venue:clean(venue?.[1]),seat:clean(seat?.[1]),amount,
        show:date,time:clock&&+clock[1]<24&&+clock[2]<60?String(h).padStart(2,'0')+':'+clock[2]:''};
    }
    if(coupon&&!incoming&&!outgoing&&/\b(off|coupon|promo|voucher|discount)\b/i.test(s)&&/[A-Za-z]/.test(coupon[1])){
      return {kind:'voucher',name:brand,code:coupon[1],expiry:date,
        offer:clean(s.match(/(?:₹|Rs\.?|INR)?\s*[\d,]+\s*%?\s*(?:off|discount)/i)?.[0])};
    }
    if(!amount||(!incoming&&!outgoing))return null;
    // UPI alerts often contain both "your account debited" and "recipient credited".
    const credit=incoming&&(!outgoing||!/\bdebited\b/i.test(s));
    const parties=[...s.matchAll(/\b(?:paid to|sent to|at|to|by|from)\s+([a-z][\w .&'-]{1,64}?)(?=\s+(?:on|via|at|by|to|ref|upi|avl|bank|using|for|txn|a\/c|from|inr|rs)\b|[;,@|()]|\. |$)/gi)];
    const counterparty=parties.find(m=>(credit?/^(?:by|from) /i:/^(?:paid to|sent to|to|at) /i).test(m[0])&&!/^(?:your|a\/c|account)\b/i.test(m[1]))?.[1];
    const name=brand||clean(counterparty);
    const category=credit?(/refund|reverse/i.test(s)?'Refund':'Income'):
      /swiggy|zomato|dineout|ownly|restaurant/i.test(s)?'Food':
      /indian oil|petrol|fuel|uber|ola\b|rapido|diesel/i.test(s)?'Transport':
      /irctc|redbus|zingbus|flight|hotel|railway/i.test(s)?'Travel':
      /blinkit|zepto|bigbasket/i.test(s)?'Groceries':
      /amazon|flipkart|myntra/i.test(s)?'Shopping':
      /pvr|inox|bookmyshow/i.test(s)?'Entertainment':'Other';
    return {kind:credit?'income':'expense',category,amount,name,day:date};
  }
  return (raw,batch=false)=>{
    const text=String(raw);
    if(text.length>16000)return [];
    // A share is one message, even if a verification warning is in its own paragraph.
    return (batch?text.split(/\n\s*\n/):[text]).slice(0,20).map(s=>parse(s)).filter(Boolean);
  };
})();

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
self.addEventListener('notificationclick',event=>{
  if(!event.notification.data?.daily)return;
  event.notification.close();
  event.waitUntil((async()=>{
    const target=url('#/daily/reminders');
    const windows=await self.clients.matchAll({type:'window'});
    const open=windows.find(client=>client.url===target);
    if(open)return open.focus();
    return self.clients.openWindow(target);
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

// Android's share sheet posts to the installed worker. Never redirect the SMS
// body through a URL. Only a short-lived, single-use set of parsed fields crosses
// the navigation. Unclaimed handoffs are pruned on the next share.
self.addEventListener('fetch',event=>{
  const r=event.request;
  if(r.method!=='POST'||r.url!==url('receive-message'))return;
  event.respondWith((async()=>{
    const inbox=token=>Response.redirect(url('./#/notifications/'+token),303);
    try{
      if(r.mode!=='navigate'||r.headers.get('Sec-Fetch-Site')==='cross-site'||Number(r.headers.get('content-length'))>64000)return inbox('ignored');
      const form=await r.formData();
      const drafts=messageDrafts(form.get('text')||form.get('title')||'');
      if(!drafts.length)return inbox('ignored');
      const box=await caches.open('gs-incoming');
      const keys=await box.keys();
      const now=Date.now();
      for(const k of keys){
        if(Number((await box.match(k))?.headers.get('expires-at'))<now||keys.indexOf(k)<keys.length-8)await box.delete(k);
      }
      const id=crypto.randomUUID();
      await box.put(url('incoming/'+id),new Response(JSON.stringify(drafts),{headers:{'expires-at':String(now+120000)}}));
      return inbox(id);
    }catch{return inbox('failed')}
  })());
});
