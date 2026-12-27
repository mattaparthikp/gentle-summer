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
  const context=await browser.newContext({isMobile:true,hasTouch:true,deviceScaleFactor:process.env.DINING_SHOTS?2:1,viewport:{width:390,height:844},timezoneId:'Asia/Kolkata',reducedMotion:'reduce'})
  const p=await context.newPage()
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  p.setDefaultTimeout(4000)
  await p.clock.setFixedTime(new Date('2026-12-21T12:00:00+05:30'))
  const goto=route=>p.goto('http://127.0.0.1:'+server.address().port+'/#/'+route)
  const load=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('marginalia.v1')))
  const snap=async name=>{
    if(!process.env.DINING_SHOTS)return
    await p.waitForFunction(()=>!document.querySelector("#notice").textContent)
    await p.evaluate(async()=>{
      const sheet=document.querySelector('dialog[open]')
      if(sheet)await Promise.all(sheet.getAnimations().map(a=>a.finished))
      await document.fonts.ready
    })
    await p.waitForTimeout(100)
    await p.screenshot({path:process.env.DINING_SHOTS+'/'+name+'.png'})
  }
  const tap=sel=>p.locator(sel).first().tap()
  const input=async (n,v)=>p.fill('.dn-sheet [name='+n+']',String(v))
  const select=(n,v)=>p.selectOption('.dn-sheet [name='+n+']',v,{force:true})
  const submit=async()=>{
    await tap('.dn-sheet [type=submit]')
    await p.waitForSelector('.dn-sheet',{state:'hidden'})
  }
  const assertWidth=async()=>{
    const problem=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.dn-visit,.dn-group,.dn-sheet[open],.dn-tools,.dn nav,.dn-stats,.dn-sheet form,.dn-paper,#sectionNav')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.scrollWidth,el.clientWidth]))
    assert.deepEqual(problem,[])
  }
  await goto('experiences')
  await p.waitForSelector('.xp-hero')
  await snap('entry')
  await tap('#sectionNav [href="#/restaurants"]')
  await p.waitForSelector('.dn-empty')
  await snap('empty')
  const base={accounts:[{id:'a',type:'bank',name:'Everyday',balance:10000},{id:'b',name:'Rewards',type:'card',balance:0}],
    offerWallet:[{id:'district',app:'District',code:'TABLE20',type:'percent',value:20,minimum:500,limit:300,tags:['food'],description:'',notes:'Dining only',used:'',expiry:'2027-01-01'}]}
  await p.evaluate(data=>localStorage.setItem('marginalia.v1',JSON.stringify(data)),base)
  await p.reload()
  await tap('.dn-hero [data-log]')
  await input('restaurant','The Tamarind Table')
  await input('area','Jubilee Hills')
  await tap('.dn-stars [data-stars="5"]')
  await input('dish','Gongura biryani')
  await input('price',580)
  await tap('.dn-dish [data-stars="5"]')
  await tap('[data-more]')
  await p.fill('.dn-dish:last-child [name=dish]','Apricot delight')
  await p.fill('.dn-dish:last-child [name=price]','220')
  await tap('.dn-dish:last-child [data-stars="4"]')
  await input('review','Ask for the courtyard table. Come back for the biryani.')
  await select('account','a')
  await input('bill',2000)
  await tap('[data-offer]')
  assert.equal(await p.inputValue('[name=off]'),'300')
  await input('bill','')
  assert.equal(await p.inputValue('[name=off]'),'160')
  assert.match(await p.innerText('.dn-due'),/₹640 paid/)
  await p.locator('.dn-sheet').evaluate(el=>el.scrollTop=0)
  await snap('form')
  await p.locator('.dn-sheet').evaluate(el=>el.scrollTop=el.scrollHeight)
  await snap('offer')
  await input('off',900)
  await tap('.dn-sheet [type=submit]')
  assert.match(await p.innerText('.dn-sheet [role=alert]'),/exceed/)
  await snap('invalid')
  await input('off',160)
  await submit()
  let data=await load()
  assert.equal(data.txns.length,1)
  const first=data.txns[0]
  assert.equal(first.amount,640)
  assert.equal(first.deal.scope,'ledger')
  assert.equal(data.accounts[0].balance,9360)
  assert.equal(first.meal.dishes[0].price,58000)
  assert.equal(data.offerWallet[0].used,'')
  await tap('.dn-visit')
  await snap('receipt')
  await tap('.dn-sheet [data-repeat]')
  assert.equal(await p.inputValue('[name=bill]'),'')
  assert.equal(await p.inputValue('[name=app]'),'')
  await snap('again')
  await tap('[data-fav="0"]')
  assert.equal(await p.inputValue('[name=dish]'),'Gongura biryani')
  assert.equal(await p.inputValue('[name=price]'),'')
  await input('bill',1250)
  await select('mode','percent')
  await input('off',20)
  await tap('[data-app="EazyDiner"]')
  await tap('.dn-stars [data-stars="4"]')
  await submit()
  assert.equal((await load()).txns.length,2)
  await goto('money')
  await p.waitForSelector('.m-results .row')
  assert.match(await p.innerText('.flow-rows'),/₹410/)
  await snap('ledger')
  await tap('.row:has-text("Saved ₹160")')
  await tap('[data-edit]')
  await select('account','b')
  await select('mode','paid')
  await input('off',600)
  await submit()
  data=await load()
  assert.equal(data.txns.length,2)
  assert.equal(data.accounts[0].balance,9000)
  assert.equal(data.accounts[1].balance,600)
  await goto('money/reserve')
  await tap('.eb-door')
  for(const n of ['next','repeat'])await p.fill('.book-modal [name='+n+']','514879')
  await tap('.book-modal [type=submit]')
  assert.equal(await p.innerText('.bk-stat strong'),'₹450')
  await tap('[data-book=receipts]')
  await snap('quiet')
  await tap('.bk-ticket a')
  await tap('[data-edit]')
  await tap('[data-remove]')
  await snap('delete')
  await tap('.summer-confirm .tr-primary')
  await p.waitForSelector('.dn-sheet',{state:'hidden'})
  data=await load()
  assert.equal(data.txns.length,1)
  assert.equal(data.txns[0].amount===600?data.accounts[0].balance:data.accounts[1].balance,data.txns[0].amount===600?10000:0)
  assert.equal(data.realSavings?.length||0,0)
  // Go through the real Travel editor to catch replacement of the linked expense.
  await goto('travel/all')
  await tap('[data-trip]')
  const travelForm=async fields=>{
    for(const [n,v] of Object.entries(fields)){
      const field=p.locator('dialog[open] form [name='+n+']').first()
      if(await field.evaluate(el=>el.tagName==='SELECT'))await field.selectOption(v,{force:true})
      else await field.fill(v)
    }
    await tap('dialog[open] [type=submit]')
    await p.waitForSelector('dialog.tr-sheet[open]',{state:'hidden'})
  }
  await travelForm({name:'Hyderabad',days:'2',due:'2026-12-21'})
  await tap('[data-add-stop=food]')
  await travelForm({name:'Spice Market',amount:'320',accountId:'a'})
  await goto('restaurants')
  await tap('.dn-import summary')
  await tap('.dn-import button:has-text("Spice Market")')
  await input('dish','Masala chai')
  await submit()
  await tap('.dn-visit:has-text("Spice Market")')
  await tap('.dn-receipt a')
  await p.waitForSelector('dialog[open] .dn-fin')
  await snap('plan')
  await travelForm({amount:'350'})
  const linked=(await load()).txns.filter(t=>t.stopId)
  assert.equal(linked.length,1)
  assert.equal(linked[0].amount,350)
  assert.equal(linked[0].meal.dishes[0].name,'Masala chai')

  const dining=(id,n,area,restaurant,price,discount,method,foods,stars=5)=>({
    id,at:'2026-12-'+n,type:'out',note:restaurant,cat:'Food',amount:price-discount,
    deal:discount?{usual:price,method,scope:'ledger'}:undefined,
    meal:{area,rating:stars,review:'',dishes:foods.map(([name,price,rating])=>({name,price:price*100,rating}))}
  })
  const seed={...base,txns:[first,
    dining('2',19,'Banjara Hills','Café Saffron',600,150,'EazyDiner',[['Iced latte',180,5],['Almond croissant',240,4]],4),
    dining('3',16,'Jubilee Hills','The Tamarind Table',1350,300,'District',[['Gongura biryani',580,5],['Pepper fry',370,5]],4),
    dining('4',14,'Madhapur','House of Noodles',850,170,'Swiggy Dineout',[['Chilli wontons',320,4],['Dan dan noodles',420,4]],4),
    dining('5',10,'Begumpet','Little Madras',240,0,'',[['Ghee podi dosa',180,5],['Filter coffee',60,5]]),
    {id:'6',at:'2026-11-20',type:'out',cat:'Food',note:'Market café',amount:100,tripId:'t',stopId:'s'},
    {id:'7',at:'2026-11-20',type:'out',cat:'Food',note:'Hidden',amount:90,deal:{usual:1000}},
    {id:'8',at:'2026-11-20',type:'out',cat:'Food',note:'Tea shop',amount:120}]}
  await p.evaluate(x=>localStorage.setItem('marginalia.v1',JSON.stringify(x)),seed)
  await p.reload()
  await goto('restaurants')
  await p.waitForSelector('.dn-visit')
  assert.doesNotMatch(await p.innerText('body'),/Hidden/)
  assert.equal(await p.locator('.dn-import button').count(),2)
  await snap('visits')
  for(const view of ['Visits','Places','Dishes','Savings']){
    await tap('[data-tab='+view+']')
    if(view==='Places')await tap('.dn-group:has-text("The Tamarind Table") summary')
    if(view==='Savings')assert.match(await p.innerText('.dn-list'),/₹460/)
    if(view!=='Visits')await snap(view.toLowerCase())
    for(const width of [320,360,390,430,768,1024,1440]){
      await p.setViewportSize({width,height:844})
      for(const theme of ['dark','light']){
        await p.evaluate(x=>document.documentElement.dataset.theme=x,theme)
        await assertWidth()
        if(view==='Visits'&&width===360&&theme==='dark')await snap('dark')
        if(view==='Visits'&&width===1440&&theme==='light')await snap('desktop')
      }
    }
    await p.setViewportSize({width:390,height:844})
  }
  await tap('[data-tab=Visits]')
  await p.fill('.dn-tools input','biryani')
  assert.equal(await p.locator('.dn-visit').count(),2)
  await p.fill('.dn-tools input','')
  await tap('.dn-import summary')
  await snap('link')
  await tap('.dn-import button:has-text("Market")')
  await input('dish','Coffee')
  await snap('trip')
  await submit()
  data=await load()
  assert.equal(data.txns.length,8)
  assert.equal(data.txns[5].meal.dishes[0].name,'Coffee')
  await p.waitForFunction(()=>navigator.serviceWorker.controller)
  await context.setOffline(true)
  await p.reload()
  await p.waitForSelector('.dn-visit')
  assert.equal(await p.locator('.dn-visit').count(),6)
  await tap('.dn-hero [data-log]')
  await input('restaurant','Offline')
  await input('bill',300)
  await input('off',300)
  await p.setViewportSize({width:320,height:630})
  await assertWidth()
  await submit()
  await p.reload()
  await p.waitForSelector('.dn-visit')
  assert.equal((await load()).txns.at(-1).amount,0)
  await tap('.dn-hero [data-log]')
  await input('restaurant','Storage check')
  await input('bill',120)
  await select('account','a')
  await p.evaluate(()=>Storage.prototype.setItem=()=>{throw new Error('test')})
  await tap('.dn-sheet [type=submit]')
  assert.match(await p.innerText('.dn-sheet [role=alert]'),/storage/)
  assert.equal((await load()).txns.length,9)
  assert.deepEqual(errors,[])
  console.log('Dining passed: single posting, edits, reversals, voucher cap, wishlist, travel, 56 layouts, offline and storage failure.')
}finally{
  await browser?.close()
  server.close()
}
