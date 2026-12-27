import {PGlite} from '@electric-sql/pglite'
import {chromium} from 'playwright'
import {readFileSync,readdirSync} from 'node:fs'
import {createServer} from 'node:http'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {parse,collect} from './cloud/reddit-seats.mjs'
const url='https://aaaaaaaaaaaaaaaaaaaa.supabase.co'
const db=new PGlite()
const ids=[1,2,3,4].map(n=>'10000000-0000-0000-0000-00000000000'+n)
await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
insert into auth.users values ${ids.map((v,i)=>`('${v}','tester${i}@example.org',${i===3?'null':'now()'})`)};`)
for(const file of ['notebooks','seats'])await db.exec(readFileSync('cloud/'+file+'.sql','utf8'))
const role=(who,sql,args=[])=>db.transaction(async tx=>{
  await tx.query("select set_config('test.uid',$1,true)",[ids[who]||''])
  await tx.exec('set local role '+(who==='job'?'service_role':ids[who]?'authenticated':'anon'))
  return (await tx.query(sql,args)).rows[0]?.result
})
const call=(who,action='browse',data={},city='hyderabad')=>role(who,'select public.gs_seats($1,$2,$3) result',[action,city,JSON.stringify(data)])
const sync=rows=>role('job','select public.gs_seats_refresh($1)',[JSON.stringify(rows)])
const ist=offset=>new Date(Date.now()+19800000+offset*3600000).toISOString().slice(0,16)
const sample={movie:'The Odyssey',theatre:'Prasads PCX, Necklace Road',language:'English',format:'IMAX',qty:2,show:ist(2),original:400,price:250,handle:'sample_user'}
for(const who of [null,0]){
  await assert.rejects(role(who,'select * from seats.offers'),/permission denied/)
  await assert.rejects(role(who,"select public.gs_seats_refresh('[]')"),/permission denied/)
}
await assert.rejects(call(null,'publish',sample))
await assert.rejects(call(3,'publish',sample))
await assert.rejects(call(0,'publish',{...sample,price:401}))
assert((await call(0,'publish',{...sample,show:ist(-1)})).error)
const a=await call(0,'publish',sample)
assert.equal((await call(null))[0].mine,false)
assert(!JSON.stringify(await call(null)).includes(ids[0]))
assert((await call(0))[0].mine)
await assert.rejects(call(1,'sold',a))
await assert.rejects(call(0,'report',{...a,reason:'sold'}))
for(const who of [1,1,2]){
  await call(who,'report',{...a,reason:'sold'})
  assert.equal((await call(null)).length,who===2?0:1)
}
const data={name:'t3_abc',author:'cinema_example',subreddit:'Example',permalink:'/r/Example/comments/abc/cinema/',
  created_utc:Math.floor(Date.now()/1000)-120,
  title:'Selling 2 The Odyssey tickets AMB Hyd tomorrow 9:45pm. English IMAX. Asking: ₹200 each.'}
const item={kind:'t3',data}
assert.equal(parse(item).price,200)
assert.equal(parse(item).movie,sample.movie)
for(const title of ['WTB '+data.title,data.title+' Sold','Selling 2 tickets','Looking for 2 tickets'])assert.equal(parse({kind:'t3',data:{...data,title}}),undefined)
assert(!parse({kind:'t3',data:{...data,author:'[deleted]'}}))
const comment={kind:'t1',data:{...data,name:'t1_xyz',title:null,permalink:data.permalink+'xyz/',body:'WTS\nMovie: Moonrise\nTheatre: INOX, Hyderabad\n2 seats tomorrow 7:00 pm Telugu 2D\nTotal: ₹300'}}
const fixtures=await collect(['Example','Example/abc'],async path=>{
  const listing={data:{children:[item,{...item,data:{...data,name:'t3_dup'}}]}}
  return path.includes('/comments/')?[listing,{data:{children:[comment]}}]:listing
})
assert.equal(fixtures.length,2)
assert.equal(fixtures[1].price,150)
await sync(fixtures)
assert.equal((await call(null)).length,2)
await db.exec("update seats.offers set checked=now()-interval '22 minutes' where reddit_id is not null")
assert.equal((await call(null)).length,0)
await sync([])
assert.equal((await db.query('select * from seats.offers where reddit_id is not null')).rows.length,0)
await sync(fixtures)
await call(1,'publish',{...sample,show:ist(3)})
await call(1,'publish',{...sample,show:ist(6),movie:'The Last Train to the Coast',theatre:'PVR Inorbit Mall, Madhapur',price:0})
await call(2,'publish',{...sample,show:ist(10),theatre:'VR Bengaluru'},'bengaluru')
console.log('PostgreSQL permissions, pricing, reports, refresh, deletion and Reddit fixtures passed')
if(process.argv.includes('--sql'))process.exit(0)
execFileSync(process.execPath,['build-public.mjs'],{env:{...process.env,GS_TEST_BUILD:'1',GS_SUPABASE_URL:url,GS_PUBLISHABLE_KEY:'sb_publishable_testing'}})
const files=new Set(readdirSync('dist-cloud-test'))
const demo=process.argv.includes('--demo')
const server=createServer(async(req,res)=>{
  if(demo){
    res.setHeader('Cache-Control','no-store')
    if(req.url.startsWith('/journal.js'))return res.writeHead(200,{'Content-Type':'text/javascript'}).end(
      readFileSync('dist-cloud-test/journal.js','utf8').replace('setupUpdates();',''))
    if(req.url==='/seats.html')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(
      readFileSync('dist-cloud-test/seats.html','utf8').replace(url+'/rest/v1/rpc/gs_seats','/demo')
        .replace('</body>',`<script>document.querySelector('.mast small').textContent='Public demo'
          document.addEventListener('click',e=>{
            if(e.target.closest('.ss-sheet a')){e.preventDefault();alert('Fictional listing. External links are disabled.')}
          })</script></body>`))
    if(req.url==='/demo'&&req.method==='POST'){
      if(req.headers.origin!=='http://'+req.headers.host)return res.writeHead(403).end()
      try{
        let raw=''
        for await(const chunk of req){raw+=chunk;if(raw.length>3000)throw Error()}
        const {action,city,city_key,payload}=JSON.parse(raw)
        const result=await call(city_key?null:0,action,payload,city_key||city)
        return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(result))
      }catch{return res.writeHead(400).end()}
    }
    if(req.url.startsWith('/account.js')){
      // Only this localhost test server substitutes the signed-in account.
      return res.writeHead(200,{'Content-Type':'text/javascript'}).end(`window.startAccount=async()=>{
        const chip=document.querySelector('#gs-account')
        chip.textContent='Demo only'
        chip.dataset.settings=''
        document.addEventListener('click',e=>{
          if(e.target.closest('.ss-sheet a')){e.preventDefault();alert('Fictional listing. External links are disabled.')}
        })
        return {store:'gs.sample',seats:{signedIn:true,async call(action,city,payload={}){
          const r=await fetch('/demo',{method:'POST',body:JSON.stringify({action,city,payload})})
          if(!r.ok)throw Error()
          return r.json()
        }}}
      }`)
    }
  }
  const file=req.url.split('?')[0].slice(1)||'index.html'
  if(!files.has(file))return res.writeHead(404).end()
  res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',woff2:'font/woff2',webp:'image/webp'})[file.split('.').pop()]||'text/html')
  res.end(readFileSync('dist-cloud-test/'+file))
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const host='http://127.0.0.1:'+server.address().port+'/'
if(demo){
 console.log('Synthetic Spare Seats demo only. Stop with Ctrl+C. '+host)
 await new Promise(resolve=>server.on('close',resolve))
 process.exit(0)
}
const browser=await chromium.launch()
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'})
 p.setDefaultTimeout(4500)
 p.on('pageerror',e=>{errors.push(e);console.log(e.message)})
 const requests=[]
 await p.route(url+'/**',async route=>{
   const req=route.request()
   requests.push({url:req.url(),authorization:req.headers().authorization})
   if(req.url().endsWith('/gs_notebook'))return route.fulfill({json:{revision:0}})
   const {city_key,action,payload}=req.postDataJSON()
   const who=req.headers().authorization==='Bearer test-token'?0:null
   const result=await call(who,action,payload,city_key)
   await route.fulfill({json:result})
 })
 const shot=async name=>{if(process.env.SEAT_SHOTS)await p.screenshot({path:process.env.SEAT_SHOTS+'/'+name+'.png'})}
 const tap=s=>p.locator(s).first().tap()
 // A first-time launch must work even if this device has unreadable private data.
 await p.goto(host)
 await p.evaluate(()=>localStorage.setItem('marginalia.v1','invalid'))
 await p.reload()
 await p.waitForSelector('.welcome')
 await p.waitForFunction(()=>!document.querySelector('#notice').textContent)
 await p.evaluate(()=>document.fonts.ready)
 for(const [width,height] of [[320,568],[360,740],[390,844],[430,932],[568,320],[768,1024],[1024,768],[1440,900]]){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
     document.querySelector('.welcome nav').getBoundingClientRect().bottom<=innerHeight+1&&
     [...document.querySelectorAll('.welcome a')].every(a=>a.offsetHeight>=44&&a.scrollWidth<=a.clientWidth+1)),width+'px')
   if([320,390,568,1440].includes(width))await shot('welcome-'+width)
 }
 await p.setViewportSize({width:390,height:844})
 assert.equal(requests.length,0)
 await p.evaluate(()=>localStorage.setItem('marginalia.theme','dark'))
 await tap('.welcome a[href="blog.html"]')
 await p.waitForSelector('.story')
 await p.evaluate(()=>document.fonts.ready)
 await shot('public-blog')
 await tap('#sectionNav [href="seats.html"]')
 await p.waitForSelector('.ss-ticket')
 await p.evaluate(()=>document.fonts.ready)
 await shot('public-seats')
 assert.equal(await p.getAttribute('html','data-theme'),'dark')
 await p.evaluate(()=>localStorage.removeItem('marginalia.theme'))
 assert.equal(await p.locator('#gs-account,#mobileDock').count(),0)
 assert.equal(requests.length,1)
 assert.equal(requests[0].url,url+'/rest/v1/rpc/gs_seats')
 assert.equal(requests[0].authorization,undefined)
 assert(await p.evaluate(()=>!window.startAccount&&localStorage.getItem('marginalia.v1')==='invalid'))
 await p.evaluate(()=>localStorage.removeItem('marginalia.v1'))
 await tap('.mast a')
 await p.waitForSelector('.welcome')
 await tap('.welcome a[href="#/travel/all"]')
 await p.waitForSelector('.postcards')
 await tap('.mast a')
 await p.waitForSelector('.welcome')
 await p.goto(host+'seats.html')
 await p.waitForSelector('.ss-ticket')
 await tap('[data-add]')
 await p.waitForSelector('#gs-google')
 await tap('.gs-panel header button')
 await p.goto(host+'#/experiences')
 await tap('#sectionNav [href="#/seats"]')
 await p.waitForSelector('.ss-ticket')
 assert.equal(await p.locator('.ss-ticket').count(),4)
 await p.evaluate(()=>document.fonts.ready)
 await shot('board')
 await tap('.ss-ticket')
 await shot('detail')
 assert.match(await p.innerText('.ss-sheet'),/₹500/)
 await tap('.ss-sheet header button')
 await tap('[data-add]')
 await p.waitForSelector('#gs-google')
 await tap('.gs-panel header button')
 await tap('.ss nav button:nth-child(2)')
 assert.match(await p.innerText('.ss-list h2:first-child'),/Prasads/)
 await tap('[data-filter]')
 await p.fill('.ss-sheet [name=max]','0')
 await tap('.ss-sheet .tr-primary')
 assert.equal(await p.locator('.ss-ticket').count(),1)
 await tap('[data-filter]')
 await tap('.ss-sheet .tr-cancel')
 await tap('.ss-city button')
 await p.getByRole('button',{name:'Bengaluru',exact:true}).tap()
 await p.getByText('VR Bengaluru',{exact:true}).waitFor()
 await p.reload()
 await p.getByText('VR Bengaluru',{exact:true}).waitFor()
 await p.goto(host+'#/seats/hyderabad/'+fixtures[0].key)
 await p.getByText('This offer is no longer listed.').waitFor()
 await p.goto(host+'#/seats/hyderabad/'+(await call(null)).find(x=>x.source==='Reddit').id)
 await p.waitForSelector('.ss-sheet a')
 assert.match(await p.getAttribute(".ss-sheet a.gs-link","href"),/maps.*INOX.*Hyderabad/)
 assert.match(await p.getAttribute('.ss-sheet a.tr-primary','href'),/^https:\/\/www.reddit.com\/r\/Example/)
 await tap('.ss-sheet header button')
 for(const width of [320,360,390,430,768,1024,1440]){
   await p.setViewportSize({width,height:844})
   for(const theme of ['dark','light']){
     await p.evaluate(t=>document.documentElement.dataset.theme=t,theme)
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.ss-ticket')].every(e=>e.scrollWidth<=e.clientWidth+1)))
     if(width===360&&theme==='dark'||width===1024&&theme==='light')await shot(theme)
   }
 }
 await p.setViewportSize({width:390,height:844})
 await p.evaluate(id=>localStorage.setItem('gs.session',JSON.stringify({access_token:'test-token',refresh_token:'test',expires_at:Date.now()/1000+3600,user:{id,email:'test@example.org'}})),ids[0])
 await p.reload()
 await p.waitForSelector('.ss-ticket')
 await tap('[data-add]')
 await p.waitForSelector('.ss-sheet form')
 await shot('publish')
 const form={...sample,movie:'My sample film',show:ist(26)}
 for(const [field,v] of Object.entries(form)){
   if(['show','format','language'].includes(field))continue
   await p.fill('.ss-sheet [name='+field+']',String(v))
 }
 await p.evaluate(show=>{
   for(const [field,v] of Object.entries({date:show.slice(0,10),time:show.slice(11)})){
     const el=document.querySelector('.ss-sheet [name='+field+']')
     el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))
   }
 },form.show)
 await tap('.ss-sheet .tr-primary')
 await p.getByText(form.movie,{exact:false}).first().waitFor()
 await tap('.ss-ticket:has-text("Your listing")')
 await tap('[data-sold]')
 await tap('.summer-confirm .tr-primary')
 await p.waitForSelector('.ss-ticket:has-text("Your listing")',{state:'detached'})
 assert(!(await call(null)).some(r=>r.movie===form.movie))
 await p.context().setOffline(true)
 await p.getByText('Go online to see live offers').waitFor()
 assert.equal(await p.locator('.ss-ticket').count(),0)
 await p.context().setOffline(false)
 await p.waitForSelector('.ss-ticket')
 assert.deepEqual(errors,[])
 console.log('Guest and owner workflows, deep links, cities, filters, offline and 14 responsive layouts passed')
}finally{await browser.close();server.close();await db.close()}
