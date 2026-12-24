// Local PostgreSQL and browser fixtures. No real accounts or cloud requests.
import {PGlite} from '@electric-sql/pglite'
import {chromium} from 'playwright'
import {readFileSync,readdirSync} from 'node:fs'
import {createServer} from 'node:http'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const url='https://aaaaaaaaaaaaaaaaaaaa.supabase.co'
execFileSync(process.execPath,['build-public.mjs'],{env:{...process.env,GS_TEST_BUILD:'1',GS_SUPABASE_URL:url,GS_PUBLISHABLE_KEY:'sb_publishable_testing'}})
const db=new PGlite()
const ids=['10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000003']
await db.exec(`create role anon;create role authenticated;create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
insert into auth.users values ('${ids[0]}','maya@example.org',now()),('${ids[1]}','leo@example.org',now()),('${ids[2]}','guest@example.org',null);`)
await db.exec(readFileSync('cloud/notebooks.sql','utf8'))
await db.exec('set role anon')
await assert.rejects(db.query('select public.gs_notebook()'),/permission denied/)
await db.exec('set role authenticated')
await assert.rejects(db.query('select * from gs_private.notebooks'),/permission denied/)
const call=(who,fn,args)=>db.transaction(async tx=>{
  await tx.query("select set_config('test.uid',$1,true)",[ids[who]])
  const fields=fn==='trips'?['action','trip','expected','payload','recipient_email','access_level']:['expected','payload']
  const params=fields.map((k,i)=>k+'=>$'+(i+1)).join(',')
  return (await tx.query('select public.gs_'+fn+'('+params+') as result',fields.map(k=>k==='payload'&&args[k]?JSON.stringify(args[k]):args[k]??null))).rows[0].result
})
const api=(who,action,args={})=>call(who,'trips',{action,...args})
const payload={name:'Bengaluru',stops:[]}
const {id:trip}=await api(0,'create',{payload})
await assert.rejects(api(1,'open',{trip}))
await api(0,'invite',{trip,recipient_email:'GUEST@example.org',access_level:'editor'})
await assert.rejects(api(2,'open',{trip}))
await api(0,'invite',{trip,recipient_email:'leo@example.org',access_level:'viewer'})
assert.equal((await api(1,'open',{trip})).members,null)
await assert.rejects(api(1,'edit',{trip,expected:1,payload}))
await api(0,'invite',{trip,recipient_email:'leo@example.org',access_level:'editor'})
assert.equal((await api(1,'edit',{trip,expected:1,payload})).revision,2)
assert.ok((await api(0,'edit',{trip,expected:1,payload})).conflict)
await assert.rejects(api(1,'delete',{trip}))
await assert.rejects(api(1,'invite',{trip,recipient_email:'a@example.org',access_level:'viewer'}))
await api(0,'revoke',{trip,recipient_email:'leo@example.org'})
await assert.rejects(api(1,'open',{trip}))
await api(0,'delete',{trip})
console.log('Postgres permissions, verified addresses, roles, revocation and conflicts passed.')
const dir='dist-cloud-test/'
const files=new Set(readdirSync(dir))
const server=createServer((req,res)=>{
  const file=req.url.split('?')[0].slice(1)||'index.html'
  if(!files.has(file))return res.writeHead(404).end()
  res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',woff2:'font/woff2',webp:'image/webp'})[file.split('.').pop()]||'text/html')
  res.end(readFileSync(dir+file))
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const host='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch()
const errors=[]
const login=async(who,guest)=>{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  let enabled=!guest
  await ctx.route(url+'/**',async route=>{
    const req=route.request()
    try{
      const target=new URL(req.url())
      if(target.pathname==='/auth/v1/settings')return route.fulfill({json:{external:{google:enabled}}})
      if(target.pathname==='/auth/v1/authorize'){
        assert.equal(target.searchParams.get('provider'),'google')
        assert.equal(target.searchParams.get('redirect_to'),host)
        assert.ok(target.searchParams.get('code_challenge'))
        return route.fulfill({status:302,headers:{Location:host+'?code=sandbox'}})
      }
      if(target.pathname==='/auth/v1/token'){
        assert.equal(target.searchParams.get('grant_type'),'pkce')
        assert.equal(req.postDataJSON().auth_code,'sandbox')
        assert.ok(req.postDataJSON().code_verifier)
        const user={id:ids[who],email:who?'leo@example.org':'maya@example.org',user_metadata:{full_name:who?'Leo White':'Maya Rose'}}
        return route.fulfill({json:{user,expires_in:3500,access_token:'fixture',refresh_token:'fixture',token_type:'bearer'}})
      }
      if(req.url().includes('/logout'))return route.fulfill({status:204})
      const fn=req.url().split('gs_').pop()
      assert.ok(['trips','notebook'].includes(fn))
      const result=await call(who,fn,req.postDataJSON())
      await route.fulfill({json:result})
    }catch(e){errors.push(e);await route.fulfill({status:403})}
  })
  const p=await ctx.newPage()
  p.setDefaultTimeout(6000)
  p.on('pageerror',e=>{errors.push(e);console.log(e.message)})
  await p.goto(host+'#/money')
  await p.waitForSelector('.money-page')
  if(guest)await p.evaluate(async guest=>{
    await travelPhotos.save(new Map([['photo',document.createElement('canvas').toDataURL('image/jpeg')]]))
    localStorage.setItem('marginalia.v1',JSON.stringify(guest))
  },guest)
  await p.click('#gs-account')
  if(guest){
    await shot(p,'login')
    await p.click('#gs-google')
    await p.waitForSelector('.gs-panel:has-text("still being set up")')
    enabled=true
  }
  await p.click('#gs-google')
  await p.waitForSelector('#gs-account b')
  if(guest)await p.waitForSelector('#gs-move')
  return p
}
const guest={trips:[{id:'one',name:'Bali',days:2,upload:'photo'}],plans:[{id:'a',parent:'one',name:'Market',kind:'place',day:1,ref:'private',note:'private',amount:500}],accounts:[{id:'bank',type:'bank',name:'Private bank',balance:800}]}
const synced=p=>p.locator('#gs-account small').getByText('Synced',{exact:true}).waitFor({timeout:7000})
const shot=async(p,k)=>{if(process.env.TRAVEL_SHOTS){await p.waitForTimeout(300);await p.screenshot({path:process.env.TRAVEL_SHOTS+'/'+k+'.png'})}}
try{
  const p=await login(0,guest)
  await shot(p,'move')
  await p.click('#gs-move')
  await synced(p)
  assert.equal(await p.evaluate(()=>localStorage.getItem('marginalia.v1')),null)
  await p.goto(host+'#/vouchers')
  await p.click('.vw-add')
  await p.fill('.vw-editor [name=app]','Bus operator')
  await p.check('.vw-editor [value=travel]')
  await p.fill('.vw-editor [name=value]','15')
  await p.fill('.vw-editor [name=code]','MYCODE')
  await p.click('.vw-editor .tr-primary')
  await synced(p)
  await p.goto(host+'#/experiences')
  await p.click('[data-log]')
  await p.fill('.xp-edit [name=film]','Dune 3')
  await p.fill('.xp-edit [name=theatre]','PVR Orion')
  await p.check('.xp-edit [name=filmRating][value="5"]')
  await p.check('.xp-edit [name=theatreRating][value="4"]')
  await p.click('.xp-edit .tr-primary')
  await synced(p)
  await p.goto(host+'#/money')
  await p.click('[data-new=Expense]')
  await p.fill('#txnForm [name=name]','Train fare')
  await p.fill('#txnForm [name=amount]','125')
  await p.click('.m-save')
  await synced(p)
  const remote=await call(0,'notebook',{})
  assert.equal(remote.body.accounts[0].balance,675)
  assert.equal((await call(1,'notebook',{})).revision,0)
  assert.ok((await call(0,'notebook',{expected:0,payload:guest})).conflict)
  await p.context().close()
  const a=await login(0)
  await synced(a)
  await a.waitForSelector('.row')
  assert.match(await a.innerText('.row'),/Train fare/)
  await shot(a,'signed')
  assert.ok(await a.evaluate(()=>{
    const css=s=>getComputedStyle(document.querySelector('#gs-account '+s))
    return parseFloat(css('b').fontSize)>parseFloat(css('small').fontSize)&&css('small').textTransform==='none'
  }))
  await a.goto(host+'#/vouchers')
  assert.equal(await a.innerText('.vw-copy'),'MYCODE')
  await a.goto(host+'#/experiences')
  await a.waitForSelector('.xp-ticket')
  assert.match(await a.innerText('.xp-ticket'),/Dune 3/)
  await shot(a,'account-diary')
  await a.click('#gs-account')
  await shot(a,'signed-profile')
  await a.click('[data-settings]')
  await a.click('#closeMenu')
  await a.goto(host+'#/money')
  assert.equal(await a.evaluate(async()=>{
    const {data}=JSON.parse(localStorage.getItem('gs.notebook.'+JSON.parse(localStorage.getItem('gs.session')).user.id))
    return Object.keys((await travelPhotos.backup(data)).travelMedia).length
  }),1)
  await a.context().setOffline(true)
  await a.click('[data-new=Expense]')
  await a.fill('#txnForm [name=name]','Bus fare')
  await a.fill('#txnForm [name=amount]','25')
  await a.click('.m-save')
  await a.waitForSelector('#gs-account:has-text("Offline")')
  await a.context().setOffline(false)
  await synced(a)
  assert.equal((await call(0,'notebook',{})).body.accounts[0].balance,650)
  await a.goto(host+'#/travel/one/plan')
  await a.waitForSelector('[data-share-trip]')
  await shot(a,'trip')
  await a.click('[data-share-trip]')
  await a.waitForSelector('#gs-create')
  await a.click('.gs-panel header button')
  await a.goto(host+'#/money')
  await a.waitForSelector('.money-page')
  await a.click('#gs-account')
  await shot(a,'profile')
  await a.click('#gs-shared')
  await a.click('#gs-new')
  await a.click('#plan-0')
  await shot(a,'review')
  await a.click('#gs-create')
  await a.click('#gs-manage')
  await a.fill('[name=address]','leo@example.org')
  await a.selectOption('[name=role]','editor')
  await shot(a,'invite')
  await a.click('.gs-panel form button.gs-primary')
  await a.waitForSelector('#revoke-0')
  const shared=(await api(1,'list'))[0]
  const itinerary=await api(1,'open',{trip:shared.id})
  assert.doesNotMatch(JSON.stringify(itinerary.body),/private|ref|amount|500|MYCODE|offerWallet/i)
  const b=await login(1)
  await synced(b)
  await b.goto(host+'#/shared/'+shared.id)
  await b.reload()
  await b.waitForSelector('#gs-add')
  await b.click('#gs-add')
  await b.fill('.gs-panel [name=title]','Sunset walk')
  await b.fill('.gs-panel [name=day]','2')
  await shot(b,'stop')
  await b.click('.gs-panel form button.gs-primary')
  await b.waitForSelector('#stop-1')
  assert.equal(await b.locator('#gs-manage').count(),0)
  await a.click('#gs-back')
  await a.click('#gs-refresh')
  await a.waitForSelector('#stop-1')
  await shot(a,'shared')
  await a.click('.gs-panel header button')
  await a.click('#gs-account')
  await a.click('#gs-out')
  await a.waitForSelector('#gs-account:text("Profile")')
  assert.equal(await a.locator('.row').count(),0)
  assert.deepEqual(errors,[])
  console.log('Mobile sign-in session fixture, migration, cloud restore in a clean profile, sharing, editing and sign-out passed.')
}finally{await browser.close();server.close();await db.close()}
