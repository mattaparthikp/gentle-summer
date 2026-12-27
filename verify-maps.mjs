// Run from the repo root after node build-public.mjs.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFileSync, readdirSync} from 'node:fs'
const files=new Set(readdirSync('dist'))
const server=createServer((req,res)=>{
  const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
  if(!files.has(file))return res.writeHead(404).end()
  const types={js:'text/javascript',css:'text/css',png:'image/png',webp:'image/webp',woff2:'font/woff2',webmanifest:'application/manifest+json'}
  res.setHeader('Content-Type',types[file.split('.').pop()]||'text/html; charset=utf-8')
  res.end(readFileSync('dist/'+file))
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
  browser=await chromium.launch()
  const context=await browser.newContext({isMobile:true,hasTouch:true,deviceScaleFactor:process.env.MAP_SHOTS?2:1,viewport:{width:390,height:844},timezoneId:'Asia/Kolkata',reducedMotion:'reduce'})
  const p=await context.newPage()
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  p.setDefaultTimeout(4000)
  await p.clock.setFixedTime(new Date('2026-12-21T12:00:00+05:30'))
  const goto=route=>p.goto('http://127.0.0.1:'+server.address().port+'/#/'+route)
  const load=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('marginalia.v1')))
  const snap=async name=>{
    if(!process.env.MAP_SHOTS)return
    await p.waitForFunction(()=>!document.querySelector("#notice").textContent)
    await p.evaluate(async()=>{
      const sheet=document.querySelector('dialog[open]')
      if(sheet)await Promise.all(sheet.getAnimations().map(a=>a.finished))
      await document.fonts.ready
    })
    await p.waitForTimeout(100)
    await p.screenshot({path:process.env.MAP_SHOTS+'/'+name+'.png'})
  }
  const tap=sel=>p.locator(sel).first().tap()
  const trip={id:'old-city',place:'Hyderabad',days:2,cover:'City',due:'2026-12-21'}
  const plans=[['Charminar',17.3616,78.4747,'09:00'],['Chowmahalla Palace',17.3578,78.4717,'10:15'],['Salar Jung Museum',17.3716,78.4803,'12:30']].map(([name,lat,lon,time],i)=>({id:'p'+i,name,time,kind:'place',parent:trip.id,pin:[lat,lon],day:1,notes:'Morning walk'}))
  plans.push({id:'p3',name:'Birla Mandir',kind:'place',parent:trip.id,day:2})
  const requests=[]
  p.on('request',req=>{if(!req.url().includes('127.0.0.1'))requests.push(req.url())})
  const live=!!process.env.MAP_LIVE
  if(!live){
    await context.route('https://tile.openstreetmap.org/**',r=>r.abort())
    await context.route('https://router.project-osrm.org/**',r=>r.fulfill({json:{routes:[{legs:[{distance:1200,duration:410},{distance:3400,duration:825}],geometry:{coordinates:plans.slice(0,3).map(s=>[s.pin[1],s.pin[0]])}}]},headers:{'Access-Control-Allow-Origin':'*'}}))
  }
  await context.route('https://photon.komoot.io/**',r=>r.fulfill({json:{features:[{properties:{name:'Garden Café',locality:'Abids',city:'Hyderabad',country:'India'},geometry:{coordinates:[78.47,17.38]}}]},headers:{'Access-Control-Allow-Origin':'*'}}))
  await goto('travel')
  await p.evaluate(data=>localStorage.setItem('marginalia.v1',JSON.stringify(data)),{trips:[trip],plans})
  await p.reload()
  await goto('travel/old-city/days')
  await p.waitForSelector('.gs-day')
  assert(!requests.some(url=>/google|osrm|openstreetmap|photon/.test(url)))
  assert.equal(await p.evaluate(()=>summerMaps.directions(Array.from({length:10},(_,i)=>'a '+i)).split('<a ').length-1),3)
  await tap('[data-map-day="1"]')
  await p.waitForSelector('.gs-number')
  const url=new URL(await p.getAttribute('.gs-actions a','href'))
  assert.equal(url.searchParams.get('waypoints'),'17.3578,78.4717')
  assert.equal(url.searchParams.get('origin'),'17.3616,78.4747')
  assert.equal(url.searchParams.get('destination'),'17.3716,78.4803')
  await tap('[data-drive-day]')
  await p.waitForFunction(()=>document.querySelector('.gs-status')?.textContent&&!document.querySelector('.gs-status').textContent.startsWith('Checking'),null,{timeout:19000})
  console.log(await p.innerText('.gs-status'),await p.innerText('.gs-route-total'))
  if(live){
    await p.waitForFunction(()=>document.querySelector(".leaflet-tile-loaded, .gs-map-note:not(:empty)"),null,{timeout:15000})
    await p.waitForTimeout(1000)
    console.log("Visible tiles",await p.locator(".leaflet-tile-loaded").count())
  }
  await snap('route')
  assert.match(await p.innerText('.gs-route-total'),/Estimated drive/)
  if(!live)assert.match(await p.innerText('.gs-route-total'),/4.6 km · 21 min/)
  await tap('.gs-itinerary footer [type=submit]')
  await p.waitForSelector('dialog[open]',{state:'hidden'})
  assert.equal(Object.keys((await load()).trips[0].legs).length,2)
  await snap('days')
  await tap('[data-leg="1"]')
  await snap('leg')
  await tap('.tr-sheet header button')
  await p.waitForSelector('dialog[open]',{state:'hidden'})
  await tap('[data-trip]')
  await snap('destination')
  await tap('.tr-sheet header button')
  await p.waitForSelector('dialog[open]',{state:'hidden'})
  await p.waitForFunction(()=>navigator.serviceWorker.controller)
  await context.setOffline(true)
  await p.reload()
  await p.waitForSelector('[data-leg="1"]')
  assert.match(await p.innerText('[data-leg="1"]'),/driving · /)
  await tap('[data-map-day="1"]')
  assert.match(await p.innerText('.gs-route-total'),/Saved drive/)
  await p.evaluate(()=>document.documentElement.dataset.theme='dark')
  await snap('offline')
  const widths=async()=>{
    for(const width of [320,360,390,430,768,1024,1440]){
      await p.setViewportSize({width,height:844})
      for(const theme of ['dark','light']){
        await p.evaluate(x=>document.documentElement.dataset.theme=x,theme)
        assert.deepEqual(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open],.gs-itinerary,.gs-stops,.gs-finder,.gs-lookup,.gs-day')].filter(el=>el.scrollWidth>el.clientWidth+1).map(x=>x.className)),[])
      }
    }
    await p.setViewportSize({width:390,height:844})
  }
  await widths()
  await p.setViewportSize({width:1280,height:870})
  await snap('wide')
  await p.setViewportSize({width:390,height:844})
  await context.setOffline(false)
  await tap('.gs-itinerary footer [type=submit]')
  await tap('[data-map-day="2"]')
  assert(await p.locator('.gs-map').isHidden())
  await tap('[data-pin-stop]')
  await tap('[data-start-map] .gs-find')
  await p.fill('[data-start-map] [type=search]','Garden Café, Hyderabad')
  await tap('[data-start-map] .gs-lookup button')
  await p.waitForSelector('.gs-results button')
  await snap('find')
  await tap('.gs-results button')
  assert.equal(await p.inputValue('[name=pin]'),'17.38, 78.47')
  await tap('.tr-sheet [type=submit]')
  await p.waitForSelector('dialog[open]',{state:'hidden'})
  assert.deepEqual((await load()).plans.find(s=>s.id==='p3').pin,[17.38,78.47])
  await goto('restaurants')
  await tap('.dn [data-log]')
  await tap('.gs-find')
  await p.fill('.gs-lookup input','Garden Café, Hyderabad')
  await tap('.gs-lookup button')
  await p.waitForSelector('.gs-results button')
  await widths()
  await snap('restaurant')
  await tap('.gs-results button')
  assert.equal(await p.inputValue('[name=restaurant]'),'Garden Café')
  assert.equal(await p.inputValue('[name=area]'),'Abids, Hyderabad')
  await p.fill('[name=bill]','310')
  await tap('.dn-sheet [type=submit]')
  await tap('.dn-visit')
  await snap('meal')
  await tap('.dn-sheet header button')
  await goto('experiences')
  await tap('.xp-hero [data-log]')
  await p.fill('[name=theatre]','Prasads, Hyderabad')
  assert.match(await p.getAttribute('.gs-link','href'),/Prasads/)
  await widths()
  await snap('cinema')
  assert(!requests.some(x=>x.includes('Morning')||x.includes('google.com')))
  assert.deepEqual(errors,[])
  console.log('Maps passed. Route legs, saved durations, offline, map links, place lookups and responsive views.')
}finally{
  if(browser)await browser.close()
  server.close()
}
