// Serve consecutive versions of the built app on a single origin with a real Chromium worker.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
const files=new Map(readdirSync('dist').map(name=>[name,readFileSync('dist/'+name)]))
const current=files.get('index.html').toString().match(/name="app-version" content="([^"]+)"/)[1]
let version='v0.0.1',broken=false
function typesFor(file){
  const types={js:'text/javascript',css:'text/css',png:'image/png',webp:'image/webp',woff2:'font/woff2',webmanifest:'application/manifest+json'}
  return types[file.split('.').pop()]||'text/html; charset=utf-8'
}
let previous
if(process.env.GS_PREVIOUS){
  const dir=process.env.GS_PREVIOUS
  // A guest preview can follow a release whose worker still precaches the account bundle.
  previous=new Map(readdirSync(dir).filter(f=>files.has(f)||f==='account.js').map(f=>[f,readFileSync(dir+'/'+f)]))
}
const server=createServer((req,res)=>{
  const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
  if(previous?.has(file)){
    res.setHeader('Content-Type',typesFor(file))
    return res.end(previous.get(file))
  }
  if(!files.has(file)||broken&&file==='voucher-wallet.js')return res.writeHead(404).end()
  res.setHeader('Content-Type',typesFor(file))
  let data=files.get(file)
  if(file==='index.html'||file==='sw.js')data=data.toString().replaceAll(current,version).replace(/const VERSION='\w+'/, "const VERSION='"+version+"'")
  res.end(data)
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
  browser=await chromium.launch()
  const host='http://127.0.0.1:'+server.address().port+'/#/money'
  if(previous){
    const prior=await browser.newContext()
    const old=await prior.newPage()
    await old.goto(host)
    await old.waitForFunction(()=>navigator.serviceWorker.controller)
    version=current
    previous=null
    const next=prior.waitForEvent('serviceworker')
    await old.evaluate(async()=>{
      window.testRegistration=await navigator.serviceWorker.ready
      await window.testRegistration.update()
    })
    await old.waitForFunction(()=>window.testRegistration.waiting?.state==='installed')
    const worker=await next
    await old.close()
    // The previous version activates naturally after the last client closes.
    await worker.evaluate(()=>new Promise((resolve,reject)=>{
      const candidate=self.registration.waiting||self.registration.active
      const timeout=setTimeout(()=>reject(Error('Activation timed out')),12000)
      function check(){
        if(candidate.state==='activated'){clearTimeout(timeout);resolve()}
      }
      candidate.addEventListener('statechange',check)
      check()
    }))
    const fresh=await prior.newPage()
    await fresh.goto(host)
    await fresh.waitForSelector('#updateApp',{state:'attached'})
    assert.equal(await fresh.textContent('.app-version'),current)
    await prior.close()
    version='v0.0.1'
    console.log('Upgrade from previous production after closing the old window passed.')
  }
  const context=await browser.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true})
  context.setDefaultTimeout(9500)
  const p=await context.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const settings=async tab=>{
    await tab.click('#gs-account')
    if(!await tab.isVisible('#mobileMenu'))await tab.click('.gs-panel [data-settings]')
    await tab.waitForSelector('#updateApp')
  }
  const check=async text=>{
    await p.click('#updateApp')
    await p.locator('#updateStatus').filter({hasText:text}).waitFor()
  }
  await p.goto(host)
  await p.waitForFunction(()=>navigator.serviceWorker.controller)
  await p.click('[data-new=Expense]')
  await p.fill('#txnForm [name=name]','Offline fare')
  await p.fill('#txnForm [name=amount]','100')
  await p.setInputFiles('.doc-add input',{name:'local-receipt.png',mimeType:'image/png',buffer:files.get('icon-192.png')})
  await p.waitForSelector('.doc-open')
  await p.click('.m-save')
  await p.waitForSelector('[data-row]')
  const saved=await p.evaluate(()=>localStorage.getItem('marginalia.v1'))
  const other=await context.newPage()
  await other.goto(host)
  await other.click('[data-new=Expense]')
  await other.fill('#txnForm [name=name]','Draft')
  await settings(p)
  await check('up to date')
  await context.setOffline(true)
  await check('offline')
  await context.setOffline(false)
  version='v0.0.2'
  broken=true
  await check('Couldn’t update')
  assert.equal(await p.innerText('.app-version'),'v0.0.1')
  broken=false
  await p.click('#updateApp')
  await p.waitForFunction(()=>document.querySelector('.app-version')?.textContent==='v0.0.2')
  assert.equal(p.url(),host)
  assert.equal(await other.inputValue('#txnForm [name=name]'),'Draft')
  await settings(p)
  version=current
  await p.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()})
  await p.locator('#updateStatus').filter({hasText:'Update ready'}).waitFor()
  await context.setOffline(true)
  await p.click('#updateApp')
  await p.waitForFunction(v=>document.querySelector('.app-version')?.textContent===v,current)
  await p.waitForSelector('[data-row]')
  assert.equal(await p.evaluate(()=>localStorage.getItem('marginalia.v1')),saved)
  await p.click('[data-row]')
  await p.locator('.doc-open').filter({hasText:'local-receipt.png'}).waitFor()
  await context.setOffline(false)
  await p.click('dialog[open] [aria-label=Close]')
  await settings(p)
  await check('up to date')
  assert.deepEqual(errors,[])
  console.log('Passed manual install, offline and current statuses, failed download, staged update, draft isolation, route, guest ledger and receipt preservation.')
}finally{await browser?.close();server.close()}
