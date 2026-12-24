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
  const db=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('marginalia.v1')))
  const tap=s=>p.locator(s).first().tap()
  const go=where=>p.goto(host+'#/'+where)
  p.on('pageerror',e=>console.error(e.message))
  await p.clock.setFixedTime(new Date('2026-12-24T10:00:00'))
  await go('travel/all')
  await p.waitForFunction(()=>navigator.serviceWorker.controller)
  await p.evaluate(()=>localStorage.setItem('marginalia.v1',JSON.stringify({
    trips:[{id:'one',place:'Bengaluru',days:4,due:'2026-12-26'}],accounts:[{id:'a',balance:2450,type:'bank'}],
    vouchers:[{name:'Old gift',amount:23}]
  })))
  await p.reload()
  const nav=async path=>{
    await tap('#mobileDock [href="#/'+path+'"]')
    await p.waitForURL(host+'#/'+path)
    assert.deepEqual(await p.locator('#mobileDock a').allTextContents(),['Travel','Finance','Experiences','Vouchers'])
  }
  await nav('vouchers')
  await snap('empty')
  const form=p.locator('.vw-editor[open]')
  const field=name=>form.locator('[name="'+name+'"]')
  const fill=async vals=>{
    for(const [k,v] of Object.entries(vals)){
      if(k==='type')await field(k).selectOption(v)
      else if(k==='tags')for(const tag of v)await form.locator('input[value="'+tag+'"]').check()
      else await field(k).fill(v)
    }
  }
  const save=async()=>{
    await tap('.vw-editor .tr-primary')
    await form.waitFor({state:'detached'})
  }
  const add=async vals=>{
    await tap('.vw-add')
    await fill(vals)
    await save()
  }
  await tap('.vw-add')
  await fill({app:'zingbus',value:'20',limit:'250',code:'Ride20',minimum:'499',expiry:'2026-12-25',notes:'First booking only'})
  await tap('.vw-editor .tr-primary')
  assert.match(await form.innerText(),/Choose at least/)
  await fill({tags:['travel']})
  await snap('add')
  await save()
  await add({app:'ZingBus',code:'RETURN',type:'flat',value:'120',tags:['travel'],expiry:'2027-01-15'})
  await add({app:'BookMyShow',code:'NIGHTOUT',type:'text',description:'Buy 1, get 1 free',tags:['movies'],expiry:'2026-12-29'})
  await add({app:'MakeMyTrip',code:'ESCAPE',value:'12',limit:'800',tags:['travel','stays'],expiry:'2027-01-02'})
  await add({app:'Swiggy',type:'credit',value:'500',tags:['food'],code:'FOOD500'})
  await add({app:'Cafe',type:'flat',value:'100',tags:['food'],expiry:'2026-12-23'})
  await tap('[data-state=active]')
  await p.reload()
  await p.waitForSelector('.vw-app')
  assert.equal(await p.locator('.vw-app').count(),4)
  assert.equal(await p.locator('.vw-row').count(),5)
  await snap('wallet')
  await p.waitForSelector('#mobileDock .due-soon')
  await p.evaluate(()=>document.documentElement.dataset.theme='dark')
  await snap('dark')
  await p.evaluate(()=>document.documentElement.dataset.theme='light')
  await tap('[data-tag=travel]')
  assert.equal(await p.locator('.vw-row').count(),3)
  await snap('travel')
  await tap('.vw-copy')
  assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'Ride20')
  await tap('[data-state=soon]')
  assert.equal(await p.locator('.vw-row').count(),2)
  await tap('[data-state=active]')
  await tap('.vw-find')
  await p.fill('.vw input[type=search]','NIGHT')
  assert.equal(await p.locator('.vw-row').count(),1)
  await tap('.vw-find')
  await tap('.vw-detail')
  await field('used').check()
  await snap('edit')
  await save()
  assert.equal(await p.locator('[data-state=used]').getAttribute('aria-pressed'),'true')
  await tap('.vw-detail')
  await field('used').uncheck()
  await save()
  await tap('[data-state=expired]')
  assert.equal(await p.locator('.vw-copy').count(),0)
  await tap('.vw-detail')
  await tap('.vw-editor .tr-remove')
  await snap('delete')
  await tap('.vw-confirm .tr-remove')
  assert.equal((await db()).offerWallet.length,5)
  await nav('travel/all')
  await snap('home')
  await tap('.vw-link')
  await p.waitForSelector('[data-tag=travel][aria-pressed=true]')
  await nav('experiences')
  await tap('.vw-link')
  await p.waitForSelector('[data-tag=movies][aria-pressed=true]')
  await nav('money')
  await snap('finance')
  await go('travel/one/plan')
  await tap('[data-add-stop=ride]')
  await p.selectOption('.tr-sheet [name=transportMode]','bus')
  await p.fill('.tr-sheet [name=name]','Evening express')
  await tap('.vw-assist summary')
  await snap('ride')
  await tap('.vw-assist .vw-copy')
  assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'Ride20')
  assert.equal(await p.inputValue('.tr-sheet [name=name]'),'Evening express')
  for(const [kind,expected] of [['movie','BookMyShow'],['food','Swiggy'],['hotel','MakeMyTrip']]){
    await p.selectOption('.tr-sheet [name=kind]',kind)
    await tap('.vw-assist summary')
    assert.ok((await p.innerText('.vw-assist')).includes(expected))
  }
  await tap('.tr-sheet header button')
  await nav('vouchers')
  await context.setOffline(true)
  await p.reload()
  await p.waitForSelector('.vw-app')
  await add({app:'A'.repeat(80),type:'text',description:'B'.repeat(100),tags:['activities','groceries','shopping','other'],code:'C'.repeat(130)})
  for(const width of [320,360,390,414,768,1440]){
    await p.setViewportSize({width,height:844})
    for(const theme of ['dark','light']){
      const over=await p.evaluate(theme=>{
        document.documentElement.dataset.theme=theme
        return [...document.querySelectorAll('html,#mobileDock a,.vw,.vw-row,.vw-copy,.vw-app,.vw-tags')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className)
      },theme)
      assert.deepEqual(over,[],width+'px '+over)
    }
  }
  await p.clock.setFixedTime(new Date('2026-12-26T09:00:00'))
  await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
  await tap('[data-state=expired]')
  assert.match(await p.innerText('.vw-groups'),/Ride20/)
  const data=await db()
  assert.equal(data.txns.length,0)
  assert.equal(data.accounts[0].balance,2450)
  assert.equal(data.vouchers[0].amount,23)
  assert.deepEqual(errors,[])
  console.log('Voucher lifecycle, groups, filtering, clipboard, context, rollover, offline and layouts passed.')
}finally{
  await browser?.close()
  server.close()
}
