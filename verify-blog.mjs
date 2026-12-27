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
  const host='http://127.0.0.1:'+server.address().port+'/'
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    deviceScaleFactor:2,permissions:['clipboard-write','clipboard-read']})
  const p=await context.newPage()
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.setDefaultTimeout(6000)
  const snap=async name=>{
    if(!process.env.TRAVEL_SHOTS)return
    await p.evaluate(()=>document.fonts.ready)
    await p.waitForTimeout(350)
    await p.screenshot({path:process.env.TRAVEL_SHOTS+'/'+name+'.png'})
  }
  const code='Yd4DpDsSsUPBRph'
  for(const name of ['blog.html','blog-zingbus.html']){
    await p.goto(host+name)
    assert.equal(await p.innerText('.mast small').then(v=>v.toLowerCase()),'public')
    assert.equal(await p.evaluate(()=>window.startAccount===undefined&&localStorage.length===0),true)
    assert.match(await p.innerText('main'),/Travelling by bus\? Get a 30% coupon on sign-up/)
    assert.match(await p.innerText('main'),/zingbus/)
    await snap(name.split('.')[0])
    for(const width of [320,360,390,414,768,1440]){
      await p.setViewportSize({width,height:844})
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await p.setViewportSize({width:390,height:844})
    if(name==='blog.html'){
      await p.tap('.story')
      await p.waitForURL(host+'blog-zingbus.html')
    }
  }
  assert.match(await p.innerText('.disclosure'),/30%/)
  assert.equal(await p.innerText('code'),code)
  await p.tap('.ticket button')
  assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),code)
  await p.tap('.mast a:last-child')
  await p.waitForSelector('.travel-tip')
  await p.waitForFunction(()=>navigator.serviceWorker.controller)
  assert.equal(await p.innerText('.travel-tip span'),'Travelling by bus?')
  await snap('travel-link')
  await p.tap('[data-trip]')
  await p.fill('.tr-sheet [name=name]','Mysuru')
  await p.fill('.tr-sheet [name=days]','3')
  await p.tap('.tr-sheet [type=submit]')
  await p.waitForSelector('.tr-banner')
  assert.match(await p.innerText('.travel-tip span'),/^Travelling by bus\?/)
  await snap('plan-link')
  await p.tap('[data-add-stop=hotel]')
  const close=async selector=>{
    const button=p.locator(selector)
    const box=await button.boundingBox()
    assert.ok(box.width>=44&&box.height>=44)
    assert.equal(await button.evaluate(el=>getComputedStyle(el,'::before').width),'18px')
    await button.tap()
  }
  await snap('close-stay')
  await p.tap('.tr-sheet [name=day]+.pick-trigger')
  await snap('close-picker')
  await close('.summer-picker header button')
  await close('dialog[open] [aria-label=Close]')
  await p.goto(host+'#/money')
  await p.tap('[data-new=Expense]')
  await snap('close-expense')
  await close('dialog[open] [aria-label=Close]')
  await p.locator('.book-title').press('Shift+Enter')
  await snap('close-pin')
  await close('dialog[open] [aria-label=Close]')
  await p.goto(host+'#/travel/all')
  await context.setOffline(true)
  await p.goto(host+'blog.html')
  await p.tap('#sectionNav [href="seats.html"]')
  await p.getByText('Go online to see live offers').waitFor()
  await p.tap('.mast a:last-child')
  await p.waitForSelector('.travel-tip')
  assert.doesNotMatch(await p.innerText('.travel-tip'),/%/)
  for(const [index,slug] of ['bus','hotels','movies','dining','activities'].entries()){
    await p.tap('.travel-tip .pick-trigger')
    if(!index)await snap('topics')
    await p.locator('.pick-list button').nth(index).tap()
    assert.equal(await p.getAttribute('.travel-tip a','href'),'offers-'+slug+'.html')
    assert.equal((await p.innerText('.travel-tip a')).trim(),['Bus','Stay','Movie','Dining','Activity'][index]+' offers')
    if(index===1)await snap('stay-link')
    await p.setViewportSize({width:320,height:700})
    assert.ok(await p.locator('.travel-tip').evaluate(el=>el.scrollWidth<=el.clientWidth&&el.querySelector('span').scrollWidth<=el.querySelector('span').clientWidth))
    await p.setViewportSize({width:390,height:844})
    await p.tap('.travel-tip a')
    await p.waitForURL(host+'offers-'+slug+'.html')
    assert.equal(await p.getAttribute('.topics [aria-current]','href'),'offers-'+slug+'.html')
    await p.waitForSelector(index?'.no-posts':'.story')
    if(!index)await snap('bus-list')
    await p.goBack()
    await p.waitForSelector('.travel-tip')
  }
  await p.tap('.travel-tip .pick-trigger')
  await p.locator('.pick-list button').first().tap()
  await p.tap('.travel-tip a')
  await p.tap('.story')
  await p.waitForSelector('code')
  assert.equal(await p.innerText('code'),code)
  await p.tap('main nav a')
  await p.waitForSelector('.story')
  assert.deepEqual(errors,[])
  console.log('Public reading, travel links, referral disclosure, code copying, responsive layouts, close buttons and offline reading passed.')
}finally{await browser?.close();server.close()}
