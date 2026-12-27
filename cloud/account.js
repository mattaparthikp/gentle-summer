import {AuthClient} from '@supabase/auth-js'
import {sharing} from './sharing.js'
import css from './account.css'

window.startAccount=async function({guest,notebook,esc,read,replace}){
  const style=document.createElement('style')
  style.textContent=css
  document.head.append(style)
  const chip=document.querySelector('#gs-account')
  const settingsLink='<a href="#/vault" class="gs-row"><b>Private vault</b><small>Logins, cards &amp; notes →</small></a><button data-settings class="gs-row"><b>Settings</b><small>Theme, backups & more →</small></button>'
  const sheet=document.createElement('dialog')
  sheet.className='gs-panel tr-sheet'
  sheet.setAttribute('aria-labelledby','gs-title')
  document.body.append(sheet)
  sheet.addEventListener('click',e=>{if(e.target.closest('a[href="#/vault"]'))sheet.close()})
  const q=s=>sheet.querySelector(s)
  function page(title,content,mandatory=false){
    sheet.innerHTML=`<header><h2 id="gs-title">${esc(title)}</h2>${mandatory?'':'<button aria-label="Close">×</button>'}</header>
      ${content}<p role="status"></p>`
    sheet.oncancel=mandatory?e=>e.preventDefault():null
    if(!mandatory)q('header button').onclick=()=>sheet.close()
    if(!sheet.open)sheet.showModal()
    sheet.scrollTop=0
  }
  const message=s=>q('[role=status]').textContent=s
  function bind(selector,action){
    const el=q(selector)
    if(!el)return
    el[el.tagName==='FORM'?'onsubmit':'onclick']=async e=>{
      e.preventDefault()
      if(el.inert)return
      el.inert=true
      message('')
      try{await action(el)}
      catch(error){if(el.isConnected)message(error.publicMessage||'Unable to complete this. Check your connection and try again.')}
      finally{el.inert=false}
    }
  }
  const auth=new AuthClient({url:GS_URL+'/auth/v1',headers:{apikey:GS_KEY},storageKey:'gs.session',flowType:'pkce',detectSessionInUrl:false})
  const code=new URL(location.href).searchParams.get('code')
  let failed=new URL(location.href).searchParams.has('error')||location.hash.startsWith('#error=')
  if(failed)history.replaceState(null,'',location.pathname+'#/travel/all')
  if(code){
    history.replaceState(null,'',location.pathname+(sessionStorage.getItem('gs.return')||'#/travel/all'))
    sessionStorage.removeItem('gs.return')
    failed=!!(await auth.exchangeCodeForSession(code)).error
  }
  const sharedId=location.hash.match(/^#\/shared\/([0-9a-f-]{36})$/i)?.[1]
  if(sharedId)history.replaceState(null,'','#/travel/all')
  const user=(await auth.getSession()).data.session?.user
  const store=user?'gs.notebook.'+user.id:guest
  let leaving=false
  auth.onAuthStateChange((event,session)=>{
    if(!leaving&&session?.user?.id!==user?.id&&event!=='INITIAL_SESSION'){
      leaving=true
      location.reload()
    }
  })
  // Public feed and authenticated mutations have no access to the notebook.
  const seats={
    signedIn:!!user,
    async call(action,city,payload={}){
      const {data:{session}}=await auth.getSession()
      if(leaving||session?.user.id!==user?.id)throw Error()
      const headers={apikey:GS_KEY,'Content-Type':'application/json'}
      if(session)headers.Authorization='Bearer '+session.access_token
      const res=await fetch(GS_URL+'/rest/v1/rpc/gs_seats',{
        method:'POST',cache:'no-store',headers,signal:AbortSignal.timeout(15000),
        body:JSON.stringify({action,city_key:city,payload})
      })
      if(!res.ok)throw Error('Seat request failed')
      return res.json()
    }
  }
  if(!user){
    const login=()=>{
      page('Profile',`${settingsLink}<p>Sign in to sync trips, photos, experiences and finances across your devices. Only itineraries you choose to share are visible to friends.</p>
        <button class="gs-primary" id="gs-google">Continue with Google</button>
        <p>You can keep using this device without signing in. Local records are lost if site data is cleared.</p>`)
      bind('#gs-google',async button=>{
        if(!navigator.onLine)return message('Connect to the internet to sign in.')
        message('Checking Google sign-in…')
        const settings=await fetch(GS_URL+'/auth/v1/settings',{
          cache:'no-store',headers:{apikey:GS_KEY},signal:AbortSignal.timeout(12000)
        })
        if(!button.isConnected||!sheet.open)return
        if(!settings.ok)throw Error()
        if(!(await settings.json()).external?.google){
          return message('Google sign-in is still being set up. Your records are on this device only. Please try again later.')
        }
        message('Opening Google…')
        sessionStorage.setItem('gs.return',sharedId?'#/shared/'+sharedId:location.hash)
        const {error}=await auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}})
        if(error)message('Sign-in failed. Please retry.')
      })
    }
    chip.onclick=login
    if(sharedId)login()
    if(failed){login();message('Google sign-in did not finish. Try again.')}
    return {store,seats}
  }

  const name=user.user_metadata?.full_name||user.user_metadata?.name||user.email||'Account'
  chip.removeAttribute('aria-label')
  chip.innerHTML=`<b>${esc(String(name).split(' ')[0])}</b><small></small>`
  document.querySelector('#mobileMenu h3+p').textContent='Your signed-in notebook syncs to your private account. Documents and receipts stay in the original browser and are excluded from sync and JSON exports.'
  function status(label){
    chip.lastChild.textContent=label
    const line=q('#gs-state')
    if(line)line.textContent=label
  }
  async function rpc(fn,args){
    const {data:{session}}=await auth.getSession()
    if(!session||session.user.id!==user.id||leaving)throw Error()
    const res=await fetch(GS_URL+'/rest/v1/rpc/gs_'+fn,{method:'POST',cache:'no-store',
      headers:{apikey:GS_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
      body:JSON.stringify(args),signal:AbortSignal.timeout(45000)})
    if(!res.ok)throw Object.assign(Error(),{publicMessage:res.status===403?'Access denied. Ask the owner to check your email.':'Cloud request failed. Please retry.'})
    return res.json()
  }

  // Each local commit stores the snapshot and its sync state together.
  let raw=localStorage.getItem(store), record=JSON.parse(raw), timer, busy=false, conflict=false
  function write(next){
    if(leaving||localStorage.getItem(store)!==raw)throw Error('Notebook changed in another tab')
    const s=JSON.stringify(next)
    localStorage.setItem(store,s)
    raw=s
    record=next
  }
  async function receive(remote){
    if(!remote.body?.trips||!remote.revision)throw Error()
    const data=notebook(remote.body)
    travelCosts.validate(data)
    const prior=record
    await travelPhotos.restore(data)
    try{
      if(record!==prior||document.querySelector('dialog[open]:not(.gs-panel)'))throw Error()
      write({data,revision:remote.revision,modified:remote.modified,dirty:false})
    }catch(e){travelPhotos.discard(data.trips,data.travelPortraits);throw e}
    if(prior)travelPhotos.discard(prior.data.trips,prior.data.travelPortraits)
    return data
  }
  async function logout(){
    if(busy||record?.dirty)return message('Sync your changes before signing out.')
    leaving=true
    const {error}=await auth.signOut({scope:'local'})
    if(error){leaving=false;return message('Could not sign out. Reconnect and try again.')}
    if(record&&localStorage.getItem(store)===raw){
      localStorage.removeItem(store)
      await travelPhotos.discard(record.data.trips,record.data.travelPortraits)
    }
    location.replace(location.pathname)
  }
  if(!record){
    status('Checking cloud')
    try{
      const remote=await rpc('notebook',{})
      if(remote.revision)await receive(remote)
      else{
        const original=localStorage.getItem(guest)
        if(original){
          page('Bring your records?',`<p>Sync this device’s trips, photos, experiences, finances and private savings to <strong>${esc(user.email)}</strong>? After the upload, these records move out of guest mode.</p>
          <button class="gs-primary" id="gs-move">Move my records</button>
          <button id="gs-empty">Start empty · leave guest data here</button><button id="gs-out">Sign out</button>`,true)
          bind('#gs-out',logout)
          await new Promise(resolve=>{
            bind('#gs-move',async()=>{
              const controls=sheet.querySelectorAll('button')
              controls.forEach(button=>button.disabled=true)
              message('Saving your records and checking the cloud copy…')
              try{
                await moveRecords()
              }finally{controls.forEach(button=>button.disabled=false)}
            })
            async function moveRecords(){
              const data=notebook(JSON.parse(original))
              travelCosts.validate(data)
              const payload=await travelPhotos.backup(data)
              const result=await rpc('notebook',{expected:0,payload})
              if(result.conflict){location.reload();return}
              const copy=await rpc('notebook',{})
              if(!copy.body||copy.revision!==result.revision)throw Error()
              // Restore the verified cloud copy before retiring guest data.
              await receive(copy)
              if(localStorage.getItem(guest)===original){
                await window.localDocs.moveGuest(data,guest,store)
                localStorage.removeItem(guest)
                await travelPhotos.discard(data.trips,data.travelPortraits)
              }
              sheet.close()
              resolve()
            }
            bind('#gs-empty',()=>{sheet.close();resolve()})
          })
        }
        if(!record)write({data:notebook({}),revision:0,dirty:true})
      }
    }catch{
      page('Couldn’t open your notebook','<p>Your cloud records are unchanged. Reconnect before opening this device for the first time.</p><button id="gs-retry">Retry</button><button id="gs-out">Sign out</button>',true)
      bind('#gs-out',logout)
      bind('#gs-retry',()=>location.reload())
      return null
    }
  }
  function schedule(){
    clearTimeout(timer)
    status(navigator.onLine?'Pending':'Offline · pending')
    timer=setTimeout(sync,900)
  }
  function save(data){
    try{write({...record,data,dirty:true});schedule();return true}
    catch{return false}
  }
  async function sync(){
    if(busy||leaving)return
    if(!navigator.onLine)return status(record.dirty?'Offline · pending':'Offline')
    if(conflict)return status('Review changes')
    busy=true
    const snapshot=record
    try{
      if(snapshot.dirty){
        status('Syncing…')
        const payload=await travelPhotos.backup(snapshot.data)
        if(new Blob([JSON.stringify(payload)]).size>23000000)return status('Too large · local only')
        const result=await rpc('notebook',{expected:snapshot.revision,payload})
        if(result.conflict){conflict=true;return status('Review changes')}
        write({...record,...result,dirty:record!==snapshot})
      }else{
        const remote=await rpc('notebook',{expected:snapshot.revision})
        if(remote.revision!==snapshot.revision){
          if(record!==snapshot)return schedule()
          if(document.querySelector('dialog[open]:not(.gs-panel)'))return status('Update waiting')
          replace(await receive(remote))
        }
      }
      if(record.dirty)schedule()
      else status('Synced')
    }catch{status(record.dirty?'Unsynced · retry':'Check connection')}
    finally{busy=false}
  }
  const shared=sharing({rpc,q,bind,page,esc,message,read})
  function profile(){
    page('Profile',`<h3>${esc(name)}</h3><p>${esc(user.email)}</p>
      ${settingsLink}
      <div class="gs-info"><strong id="gs-state">${esc(chip.lastChild.textContent)}</strong>
      <p>${record.modified?'Last synced '+new Date(record.modified).toLocaleString():'Your first backup is pending.'}</p>
      <p>Wait for Synced before clearing site data. Offline edits stay on this device until then.</p></div>
      ${conflict?'<p>Two devices made changes. Export a copy in Settings before replacing either notebook.</p><button id="gs-pull">Replace this copy with cloud</button><button id="gs-push">Replace cloud with this copy</button>':'<button id="gs-sync">Sync now</button>'}
      <button id="gs-shared">Shared trips</button><button id="gs-out">Sign out</button>`)
    bind('#gs-sync',async()=>{await sync();profile()})
    bind('#gs-pull',async()=>{
      if(!await window.summerConfirm('Use the cloud copy?', 'This will discard unsynced edits on this device.', 'Replace local copy'))return
      const remote=await rpc('notebook',{})
      replace(await receive(remote));conflict=false;status('Synced');profile()
    })
    bind('#gs-push',async()=>{
      const remote=await rpc('notebook',{})
      if(!await window.summerConfirm('Replace cloud copy?', 'Your notebook on this device will overwrite the cloud version from '+new Date(remote.modified).toLocaleString()+'.', 'Replace cloud copy'))return
      write({...record,revision:remote.revision,dirty:true})
      conflict=false;await sync();profile()
    })
    bind('#gs-out',logout)
    bind('#gs-shared',shared)
  }
  chip.onclick=profile
  function ready(){
    sync()
    if(sharedId){
      profile()
      shared.open(sharedId).catch(()=>message('Itinerary unavailable. Check which email was invited.'))
    }
    addEventListener('online',sync)
    addEventListener('offline',()=>status(record.dirty?'Offline · pending':'Offline'))
    addEventListener('storage',e=>{
      if(e.key===store&&localStorage.getItem(store)!==raw)location.reload()
    })
    document.addEventListener('visibilitychange',()=>{if(!document.hidden||record.dirty)sync()})
    setInterval(()=>{if(!document.hidden)sync()},60000)
  }
  return {store,seats,initial:notebook(record.data),save,ready,share:shared.preview}
}
