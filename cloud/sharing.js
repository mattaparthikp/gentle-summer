// Share only an explicit projection. Never send the source plan or transaction.
export function sharing({rpc,q,bind,page,esc,message,read}){
  const api=(action,params={})=>rpc('trips',{action,...params})
  const row=(id,title,note)=>`<button id="${id}" class="gs-row"><b>${esc(title)}</b><small>${esc(note)}</small></button>`
  const link=id=>location.origin+location.pathname+'#/shared/'+encodeURIComponent(id)
  async function list(){
    const items=await api('list')
    page('Shared trips',`<p>Plan together without sharing your private journal or ledger.</p>
      <button class="gs-primary" id="gs-new">Share a trip</button>
      ${items.map((t,i)=>row('trip-'+i,t.name,t.role)).join('')||'<p>Trips shared with your email will appear here.</p>'}`)
    bind('#gs-new',choose)
    items.forEach((t,i)=>bind('#trip-'+i,async()=>view(await api('open',{trip:t.id}))))
  }
  function choose(){
    const {trips}=read()
    page('Choose a trip',trips.map((t,i)=>row('plan-'+i,t.place||t.name,t.due||'Dates open')).join('')||'<p>Add a trip in Travel first.</p>')
    trips.forEach((t,i)=>bind('#plan-'+i,()=>preview(t)))
  }
  function preview(t){
    const body={name:t.place||t.name,date:t.due||'',stops:read().plans.filter(p=>p.parent===t.id&&p.kind!=='expense')
      .map(p=>({day:p.day||0,name:p.name,time:p.time||''}))}
    page('Check your itinerary',`<p>Only these details go into a shared copy. Edits to this copy stay separate from your private trip.</p>
      <h3>${esc(body.name)}${body.date?' · '+esc(body.date):''}</h3>
      ${body.stops.map((s,i)=>`<label class="gs-check"><input type="checkbox" checked value="${i}">${esc(caption(s))} · ${esc(s.name)}</label>`).join('')}
      <button id="gs-create" class="gs-primary">Create shared copy</button>`)
    bind('#gs-create',async()=>{
      const stops=Array.from(q('#gs-create').parentElement.querySelectorAll('input:checked'),c=>body.stops[c.value])
      view(await api('create',{payload:{...body,stops}}))
    })
  }
  const caption=s=>[s.day?'Day '+s.day:'Unscheduled',s.time].filter(Boolean).join(' · ')
  function view(item){
    const {role,id:trip,body,revision,members}=item
    const edit=role!=='viewer'
    const stops=body.stops.map((s,i)=>({...s,i})).sort((a,b)=>(a.day||999)-(b.day||999)||String(a.time||'24').localeCompare(String(b.time||'24')))
    page(body.name,`<p>${body.date?esc(body.date)+' · ':''}Shared itinerary · ${esc(role)}</p>
      <div class="gs-tools"><button id="gs-list">All trips</button><button id="gs-refresh">Refresh</button>
      ${role==='owner'?'<button id="gs-manage">Manage access</button>':''}</div>
      <div class="gs-stops">${stops.map(s=>edit?row('stop-'+s.i,s.name,caption(s)):`<div class="gs-row"><b>${esc(s.name)}</b><small>${esc(caption(s))}</small></div>`).join('')||'<p>No stops yet.</p>'}</div>
      ${edit?'<button id="gs-add" class="gs-primary">Add a stop</button>':''}
      <button id="gs-link">Copy link</button><p>Only invited accounts can open this link.</p>`)
    bind('#gs-add',()=>stopEditor(item))
    bind('#gs-list',list)
    bind('#gs-manage',()=>access(item))
    bind('#gs-refresh',async()=>view(await api('open',{trip})))
    bind('#gs-link',async()=>{await navigator.clipboard.writeText(link(trip));message('Link copied.')})
    if(edit)stops.forEach(s=>bind('#stop-'+s.i,()=>stopEditor(item,s.i)))
  }
  function stopEditor(item,index){
    const {body,id:trip,revision:expected}=item
    const stop=body.stops[index]
    page(stop?'Edit stop':'Add a stop',`<form>
      <label>Stop<input name="title" maxlength="150" value="${esc(stop?.name)}" required></label>
      <div class="tr-pair"><label>Day<input type="number" min="1" max="366" name="day" value="${esc(stop?.day||'')}" placeholder="Open"></label>
      <label>Time<input type="time" name="time" value="${esc(stop?.time)}"></label></div>
      <button class="gs-primary">Save stop</button></form>
      ${stop?'<button id="gs-remove">Remove stop</button>':''}<button id="gs-back">Back to itinerary</button>`)
    async function commit(next){
      const stops=body.stops.slice()
      if(stop)stops.splice(index,1,...(next?[next]:[]))
      else stops.push(next)
      const result=await api('edit',{trip,expected,payload:{...body,stops}})
      if(result.conflict)return message('Someone updated this trip. Go back and refresh before editing.')
      view(result)
    }
    bind('form',form=>{
      const d=Object.fromEntries(new FormData(form))
      if(!d.title.trim())return message('Enter a stop.')
      return commit({name:d.title.trim(),day:Number(d.day),time:d.time})
    })
    bind('#gs-remove',async()=>await window.summerConfirm('Remove this stop?', 'This changes the shared itinerary for everyone.', 'Remove stop')&&commit())
    bind('#gs-back',()=>view(item))
  }
  function access(item){
    const trip=item.id, members=Object.entries(item.members||{})
    page('Manage access',`<p>Grant access to a verified email, then send the link yourself. Editors can change stops. Only you can invite or remove people.</p>
      <form><label>Email<input name="address" required type="email" maxlength="254"></label>
      <label>Access<select name="role"><option value="viewer">View only</option><option value="editor">Can edit</option></select></label>
      <button class="gs-primary">Grant access</button></form>
      ${members.map(([email,role],i)=>row('revoke-'+i,email,role+' · Remove')).join('')}
      <button id="gs-back">Back to itinerary</button><button id="gs-delete">Delete shared copy</button>`)
    bind('form',async form=>{
      const {address,role}=Object.fromEntries(new FormData(form))
      access(await api('invite',{trip,recipient_email:address,access_level:role}))
      message('Access granted. Copy the link from the itinerary.')
    })
    members.forEach(([email],i)=>bind('#revoke-'+i,async()=>{
      if(await window.summerConfirm('Remove access?', email+' will lose access to this itinerary.', 'Remove access'))access(await api('revoke',{trip,recipient_email:email}))
    }))
    bind('#gs-back',()=>view(item))
    bind('#gs-delete',async()=>{
      if(!await window.summerConfirm('Delete shared copy?', 'Everyone will lose access. Your private trip will stay.', 'Delete shared copy'))return
      await api('delete',{trip})
      await list()
    })
  }
  list.preview=preview
  list.open=async trip=>view(await api('open',{trip}))
  return list
}
