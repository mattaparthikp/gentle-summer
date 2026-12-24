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
  const choose=(field,n)=>tap(`.xp-stars label:has(input[name="${field}"][value="${n}"])`)
  const rate=async(film,venue)=>{
    await choose('filmRating',film)
    await choose('theatreRating',venue)
  }
  const save=async()=>{
    await tap('.xp-edit .tr-primary')
    await p.waitForSelector('.xp-edit',{state:'detached'})
  }
  await go('travel/all')
  await p.waitForFunction(()=>navigator.serviceWorker.controller)
  await p.setViewportSize({width:320,height:650})
  await p.waitForSelector('#mobileDock a[href="#/vouchers"]')
  assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.mast,#mobileDock,#mobileDock a')].every(el=>el.scrollWidth<=el.clientWidth+1)))
  await p.setViewportSize({width:390,height:844})
  await tap('#mobileDock [href="#/experiences"]')
  await p.waitForSelector('.xp-hero')
  await snap('empty')
  await tap('#homeInstall')
  await snap('install')
  await tap('.install-help button')
  await p.evaluate(()=>{
    const event=new Event('beforeinstallprompt',{cancelable:true})
    event.prompt=async()=>window.installed=true
    dispatchEvent(event)
  })
  await tap('#homeInstall')
  assert.ok(await p.evaluate(()=>window.installed))
  await tap('#gs-account')
  if(await p.locator('.gs-panel').isVisible()){
    await snap('profile')
    await tap('[data-settings]')
  }
  await snap('settings')
  await tap('#closeMenu')
  await p.evaluate(()=>{
    localStorage.setItem('marginalia.v1',JSON.stringify({
      trips:[{id:'one',place:'Bengaluru',days:2,due:'2026-01-01',companions:'Maya'}],
      accounts:[{id:'a',type:'bank',name:'Everyday',balance:1000}]
    }))
  })
  await p.reload()
  await go('travel/one/plan')
  await tap('[data-add-stop=movie]')
  const field=n=>p.locator('.tr-sheet[open] [name='+n+']')
  for(const [n,v] of Object.entries({name:'Dune 3',venue:'PVR Orion',amount:'300'}))await field(n).fill(v)
  await field('accountId').selectOption('a')
  await snap('before-discount')
  await tap('.tr-discount button')
  await field('usual').fill('280')
  await tap('.tr-sheet [type=submit]')
  assert.match(await p.innerText('.tr-sheet [role=alert]'),/higher/)
  await field('usual').fill('400')
  await field('method').fill('Bank offer')
  assert.equal(await p.locator('.tr-sheet [role=alert]').isVisible(),false)
  assert.match(await p.innerText('.tr-discount output'),/100.*25%/)
  await snap('less')
  await tap('.tr-sheet [type=submit]')
  await p.waitForSelector('.tr-row[data-tone=movie]')
  let data=await db()
  assert.equal(data.txns[0].deal.usual,400)
  assert.equal(data.accounts[0].balance,700)
  assert.equal(data.plans[0].amount,300)
  await go('money')
  await p.getByText(/Saved ₹100/).first().waitFor()
  await go('experiences')
  await p.waitForSelector('[data-rate]')
  await snap('pending')
  await tap('[data-rate]')
  await rate(5,4)
  await field('note').fill('The score was incredible. Centre seats next time.')
  await snap('review')
  await save()
  assert.equal(await p.locator('[data-rate]').count(),0)
  assert.equal((await db()).experiences[0].visitId,data.visits[0].id)
  await tap('.xp-hero button')
  await field('film').fill('The Lunchbox')
  await field('theatre').fill('PVR Orion')
  await rate(4,3)
  await snap('manual')
  await save()
  await context.setOffline(true)
  await p.reload()
  await p.waitForSelector('.xp-ticket')
  await snap('diary')
  await p.setViewportSize({width:1280,height:850})
  await snap('wide')
  await p.setViewportSize({width:390,height:844})
  await tap('[href="#/experiences/theatres"]')
  assert.equal(await p.innerText('.xp-rank summary .xp-score'),'3.5')
  await tap('.xp-rank summary')
  await snap('theatres')
  await tap('.xp-ticket')
  await rate(3,5)
  await save()
  assert.equal(await p.innerText('.xp-rank summary .xp-score'),'4.5')
  await tap('[href="#/experiences/films"]')
  await snap('films')
  for(const width of [320,360,390,600,768,1440]){
    await p.setViewportSize({width,height:740})
    for(const theme of ['dark','light']){
      const overflow=await p.evaluate(theme=>{
        document.documentElement.dataset.theme=theme
        return [...document.querySelectorAll('html,.mast,#mobileDock,#mobileDock a,.xp,.xp-rank')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className)
      },theme)
      assert.deepEqual(overflow,[],width+'px '+theme+' '+overflow)
    }
  }
  await p.setViewportSize({width:390,height:844})
  await tap('[href="#/experiences/diary"]')
  await p.evaluate(()=>document.documentElement.dataset.theme='dark')
  await snap('dark')
  await tap('.xp-ticket')
  await tap('.xp-edit header button')
  assert.equal(await p.locator('.xp-edit[open]').count(),0)
  await tap('.xp-ticket')
  await tap('.xp-edit .tr-remove')
  await snap('confirm')
  await tap('.xp-confirm .tr-remove')
  assert.equal((await db()).experiences.length,1)
  await go('travel/one/plan')
  await tap('.tr-row[data-tone=movie] [data-edit]')
  assert.equal(await field('usual').inputValue(),'400')
  await field('payer').selectOption('Maya')
  await tap('.tr-sheet [type=submit]')
  data=await db()
  assert.equal(data.txns.length,0)
  assert.equal(data.accounts[0].balance,1000)
  assert.equal(data.plans[0].deal.method,'Bank offer')
  await tap('.tr-row[data-tone=movie] [data-edit]')
  await field('payer').selectOption('')
  await field('accountId').selectOption('a')
  await tap('.tr-discount button')
  await tap('.tr-sheet [type=submit]')
  data=await db()
  assert.equal(data.txns[0].deal,undefined)
  assert.equal(data.accounts[0].balance,700)
  assert.equal(data.visits[0].id,data.experiences[0].visitId)
  assert.deepEqual(errors,[])
  console.log('Install, profile, trip discounts, split payers, visit ratings, rankings, edits, deletion, layout and offline reload passed.')
}finally{
  await browser?.close()
  server.close()
}
