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
  const print=await browser.newPage()
  await print.setContent(`<style>@page{size:400px 540px;margin:0}body{font:15px Arial;color:#283831;margin:0}
    header{background:#254338;color:white;padding:30px;font-size:25px}section{padding:28px}
    p{color:#70675d;margin:24px 0 6px}h1{font:32px Georgia;margin:0 0 30px}small{letter-spacing:2px;color:#ac5d36}</style>
    <header>Greenwood House</header><section><small>SAMPLE CONFIRMATION</small>
    <h1>Mysuru</h1><p>Guest</p>Maya Rao<p>Check-in</p>24 December 2026 · 2 pm
    <p>Check-out</p>26 December 2026 · 11 am<p>Booking reference</p>GH–1248</section>
    <section style="break-before:page">Sample receipt · Paid in full</section>`)
  const pdf={name:'Mysuru confirmation.pdf',mimeType:'application/pdf',buffer:await print.pdf({preferCSSPageSize:true,printBackground:true})}
  await print.close()
  const png={name:'Receipt.png',mimeType:'image/png',buffer:readFileSync('dist/icon-192.png')}
  const choose=files=>p.setInputFiles('dialog[open] .doc-add input',files)
  const save=async()=>{
    await tap('dialog[open] [type=submit]')
    await p.waitForSelector('dialog[open]',{state:'hidden'})
  }
  const close=()=>tap('dialog[open] [aria-label=Close]')
  const localCount=()=>p.evaluate(()=>new Promise(resolve=>{
    const open=indexedDB.open('gentle-summer.local-documents')
    open.onsuccess=()=>{
      const count=open.result.transaction('files').objectStore('files').count()
      count.onsuccess=()=>resolve(count.result)
      open.result.close()
    }
  }))
  await go('travel/all')
  await p.waitForFunction(()=>navigator.serviceWorker.controller)
  await tap('[data-trip]')
  await p.fill('.tr-sheet [name=name]','Mysuru')
  await p.fill('.tr-sheet [name=days]','3')
  await save()
  await tap('[data-add-stop=hotel]')
  await p.fill('.tr-sheet [name=name]','Greenwood House')
  await p.locator('.tr-sheet [name=day]').selectOption('1')
  await choose({...pdf,buffer:Buffer.from('not a pdf')})
  await p.waitForSelector('.local-docs :text("Choose a PDF")')
  await choose([pdf,png])
  await p.waitForSelector('.doc-list>div:nth-child(2) .doc-open')
  await p.locator('.doc-open').last().scrollIntoViewIfNeeded()
  await snap('attach')
  await save()
  assert.equal((await db()).plans[0].localDocIds.length,2)
  assert.equal(await localCount(),2)
  const backup=await p.evaluate(async()=>JSON.stringify(await travelPhotos.backup(JSON.parse(localStorage.getItem('marginalia.v1')))))
  assert.ok(!backup.includes(pdf.name)&&!backup.includes('JVBERi')&&!backup.includes(png.name))
  await context.setOffline(true)
  await p.reload()
  await p.waitForSelector('[data-trip-files]')
  await snap('docs-trip')
  await tap('[data-trip-files]')
  await p.waitForSelector('.doc-open')
  await snap('documents')
  await tap('.doc-open:has-text("Mysuru")')
  await p.waitForSelector('.doc-stage canvas')
  assert.equal(await p.innerText('.doc-view footer span'),'1 / 2')
  await snap('pdf')
  await tap('.doc-zoom')
  assert.ok(await p.locator('.doc-stage').evaluate(el=>el.scrollWidth>el.clientWidth))
  await tap('.doc-zoom')
  await tap('[aria-label="Next page"]')
  await p.waitForSelector('canvas[aria-label="Page 2"]')
  await tap('.doc-view [aria-label=Close]')
  await tap('.doc-open:has-text("Receipt")')
  await p.waitForFunction(()=>document.querySelector('.doc-stage img')?.naturalWidth>0)
  await tap('.doc-view [aria-label=Close]')
  await choose(pdf)
  await p.waitForSelector('[data-docs] .doc-open')
  await close()
  assert.equal(await localCount(),2)
  await tap('[data-trip-files]')
  await choose(pdf)
  await p.waitForSelector('[data-docs] .doc-open')
  await save()
  assert.equal(await localCount(),3)
  await tap('[data-edit]')
  await tap('[aria-label="Remove Receipt.png"]')
  await save()
  assert.equal(await localCount(),2)
  await tap('[data-edit]')
  await tap('.tr-remove')
  await save()
  assert.equal(await localCount(),1)
  await tap('[data-trip-files]')
  await p.waitForSelector('.doc-open')
  await tap('.doc-open+button')
  await save()
  assert.equal(await localCount(),0)
  assert.deepEqual(errors,[])
  console.log('Device-only trip and booking attachments, rejection, cancellation, backup, offline PDF pages, images, deletion passed.')
}finally{await browser?.close();server.close()}
