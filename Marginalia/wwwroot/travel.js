// Travel and its ledger entries share the same local document.
(() => {
'use strict';
const kinds={place:'Place',hotel:'Stay',ride:'Transport',movie:'Movie',food:'Meal',activity:'Activity'};
const {covers,ideas}=window.travelArt;
const paths={
 heart:'M20.7 4.9a5.65 5.65 0 0 0-8 0l-.7.8-.7-.8a5.65 5.65 0 0 0-8 8L12 21l8.7-8.1a5.65 5.65 0 0 0 0-8Z',
 plane:'m3 12 7-3 1-6a1 1 0 0 1 2 0l1 6 7 3v2l-7-1-1 5 3 2v1l-4-1-4 1v-1l3-2-1-5-7 1Z',
 plus:'M12 5v14M5 12h14',back:'m11 5-7 7 7 7M4 12h16',next:'m9 5 7 7-7 7',close:'M6 6l12 12M6 18 18 6',
 edit:'m4 16 12-12 4 4L8 20H4zM14 6l4 4',date:'M4 5h16v15H4zM8 3v4m8-4v4M4 10h16',
 hotel:'M3 19V5m0 10h18v4M3 11h6v4m1 0V8h8q3 0 3 3v4',
 place:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 ride:'M5 16V6q0-3 3-3h8q3 0 3 3v10q0 2-2 2H7q-2 0-2-2ZM5 11h14M9 14v.5m6-.5v.5M8 18l-3 3m11-3 3 3',
 movie:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4ZM15 5v3m0 3v2m0 3v3',
 food:'M4 3v6q3 4 6 0V3M7 3v18M19 3q-5 2-5 11h5M19 3v18',
 activity:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-5-4-3 6-5 2 3-6Z',
 check:'m5 12 5 5L20 6',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
 plan:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
 days:'M7 7v10M5 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 5h7m-7 14h7m-7-7h4',
};
const icon=k=>`<svg class="tr-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const positive=n=>n>0&&Number.isSafeInteger(Math.round(n*100));
const cents=n=>Math.round((+n||0)*100);
const text=val=>String(val||'').trim();
const key=val=>text(val).toLowerCase();
const daysOf=t=>Math.min(366,Math.max(1,Math.trunc(t.days)||1));
const tripName=t=>t.place||t.name;
const tripLink=t=>'#/travel/'+encodeURIComponent(t.id);
const kindOf=p=>Object.hasOwn(kinds,p.kind)?p.kind:'activity';
const dateAt=(trip,n)=>{
  if(!trip.due||!n)return '';
  const d=new Date(trip.due+'T12:00Z');
  d.setUTCDate(d.getUTCDate()+n-1);
  return Number.isFinite(+d)?d.toISOString().slice(0,10):'';
};
const pretty=(iso,year=false,weekday=false)=>new Date(iso+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:year?'numeric':undefined,weekday:weekday?'short':undefined});
const span=t=>!t.due?'Dates open':(daysOf(t)>1?pretty(t.due)+' – ':'')+pretty(dateAt(t,daysOf(t)),true);
const duration=t=>daysOf(t)+(daysOf(t)===1?' day':' days');
const join=parts=>parts.filter(Boolean).join(' · ');
const dayName=(t,n)=>n?join(['Day '+n,t.due&&pretty(dateAt(t,n))]):'Unscheduled';
const option=(v,label,sel,esc)=>`<option value="${esc(v)}" ${String(v)===String(sel)?'selected':''}>${esc(label)}</option>`;

// Coordinates stay on-device unless the user explicitly searches or requests a route.
const pinOK=p=>Array.isArray(p)&&p.length===2&&p.every((x,i)=>Number.isFinite(x)&&Math.abs(x)<=(i?180:90));
function direct(a,b){
  const rad=Math.PI/180;
  const h=Math.sin((a[0]-b[0])*rad/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin((a[1]-b[1])*rad/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
}
const distance=n=>n===0?'0 km':n<1?Math.max(1,Math.round(n*1000))+' m':+n.toFixed(1)+' km';
let nextSearch=0;
const found=new Map();
async function lookup(q){
  if(found.has(q))return found.get(q);
  if(Date.now()<nextSearch)throw Error('Please wait a moment before searching again.');
  nextSearch=Date.now()+1200;
  const url='https://nominatim.openstreetmap.org/search?format=jsonv2&limit=4&q='+encodeURIComponent(q);
  const res=await fetch(url,{signal:AbortSignal.timeout(10000)});
  if(!res.ok)throw Error();
  const hits=(await res.json()).map(x=>({name:x.display_name,pin:[+x.lat,+x.lon]})).filter(x=>pinOK(x.pin));
  found.set(q,hits);
  return hits;
}

function events(plans){
  const points=[];
  for(const p of plans){
    if(!p.day)continue;
    const hotel=p.kind==='hotel', ride=p.kind==='ride';
    const add=(suffix,day,time,place,label,pin)=>points.push({
      id:p.id+suffix,day,time,place,label,pin,plan:p,suffix,
      sortTime:time||(suffix&&day!==p.day?'00:00':p.time||p.endTime||'24:00')
    });
    add('',p.day,p.time,p.venue||p.name,hotel?'Check-in':ride?'Depart':kinds[kindOf(p)],p.pin);
    if(p.endDay&&(ride||hotel))add(':end',p.endDay,p.endTime,ride?p.to:p.name,ride?'Arrive':'Check-out',ride?p.toPin:p.pin);
  }
  return points.sort((a,b)=>a.day-b.day||a.sortTime.localeCompare(b.sortTime));
}
// Entered distances follow the places. A road estimate also depends on the pins.
const legKey=(a,b)=>JSON.stringify([a.id,a.place,a.plan.address,b.id,b.place,b.plan.address]);
const pinKey=(a,b)=>JSON.stringify([a.pin,b.pin]);
function leg(t,a,b){
  const stored=t.legs?.[legKey(a,b)];
  if(stored)return stored;
  if(pinOK(a.pin)&&pinOK(b.pin))return {km:direct(a.pin,b.pin),source:'direct'};
}

// The weekly calendar is a projection. No shadow tasks or reminders are created.
window.travelWeek=function(db,start,end,esc){
  return db.trips.filter(t=>t.due&&t.due<end&&dateAt(t,daysOf(t))>=start).map(t=>
    `<a class="tr-week" href="${tripLink(t)}/days">${icon('days')}<b>${esc(tripName(t))}</b><span>${esc(span(t))}</span>${icon('next')}</a>`
  ).join('');
};

window.mountTravel=function(ctx,id,tab){
  const {main,db,uid,esc,cash,today,fromIso,addTxn,removeTxn,accOpts,accById,save,render,toast,spines}=ctx;
  const trip=db.trips.find(t=>encodeURIComponent(t.id)===id);
  const all=db.plans||[];
  const forTrip=t=>all.filter(p=>p.parent===t.id);
  const plans=trip?forTrip(trip):[];
  const timeline=['days','itinerary','timeline'].includes(tab);
  const points=events(plans);
  const fmt=n=>esc(cash(n));
  const currency=esc(db.settings.currency==='INR'?'₹':db.settings.currency);
  // The original Rail postcards become mountain landscapes.
  const coverOf=t=>covers.includes(t.cover)?t.cover:t.cover==='Rail'?'Peaks':'Lake';
  const print=t=>`<img class="tr-print" alt="" src="travel-${coverOf(t).toLowerCase()}.webp">`;
  const opt=(v,label,sel)=>option(v,label,sel,esc);
  const input=(title,name,value='',type='text',attrs='')=>`<label>${title}<input class="pk-native" type="${type}" name="${name}" value="${esc(value)}" ${attrs}></label>`;
  const select=(title,name,opts)=>`<label>${title}<select class="pk-native" name="${name}">${opts}</select></label>`;
  const chooseDay=(label,name,n,open)=>select(label,name,(open?opt(0,'Unscheduled',n):'')+
    Array.from({length:daysOf(trip)},(_,i)=>opt(i+1,dayName(trip,i+1),n)).join(''));
  const add=(kind,label,day='')=>`<button type="button" data-add-stop="${kind}" data-day="${day}" class="tr-add">${icon('plus')}${label}</button>`;
  const planURL=trip&&tripLink(trip)+'/plan';
  const totals=list=>({
    paid:list.reduce((s,p)=>s+(p.txId?cents(p.amount):0),0)/100,
    estimated:list.reduce((s,p)=>s+(!p.txId?cents(p.amount):0),0)/100
  });
  function home(){
    const tabs=[['all','plane','My trips'],['saved','heart','Saved'],['past','clock','Past'],['ideas','activity','Ideas']];
    const selected=tabs.some(([k])=>id===k)?id:db.trips.length?'all':'ideas';
    const ordered=[...db.trips].sort((a,b)=>Number(a.status==='Past')-Number(b.status==='Past')||
      (a.due||'9999').localeCompare(b.due||'9999'));
    const list=selected==='ideas'?ideas:ordered.filter(t=>selected==='saved'?t.favourite:selected==='past'?t.status==='Past':true);
    const rows=list.map((t,i)=>{
      const idea=selected==='ideas',items=idea?[]:forTrip(t),{paid,estimated}=totals(items);
      const subtitle=idea?t.tags:span(t);
      const note=idea?'Plan a '+t.days+'-day trip':join([duration(t),items.length+' '+(items.length===1?'plan':'plans'),paid?cash(paid)+' paid':estimated?cash(estimated)+' est.':'']);
      const caption=`<span class="tr-caption"><small>${t.favourite?icon('heart'):icon('place')}${esc(join([t.country,idea?'':t.status||'Planned']))}</small>
        <strong>${esc(tripName(t))}</strong><span>${esc(subtitle)}</span><small>${esc(note)}${idea?icon('next'):''}</small></span>
        <span class="tr-photo"><span class="tr-view">${print(t)}</span></span>`;
      return idea?`<button class="tr-ticket" type="button" data-idea="${i}">${caption}</button>`:
        `<a class="tr-ticket" href="${tripLink(t)}/plan">${caption}</a>`;
    }).join('');
    return `<div class="tr-top"><h1>Travel</h1><button class="tr-new" data-trip>${icon('plus')}Add trip</button></div>
      <nav class="tr-filters" aria-label="Browse trips">${tabs.map(([k,ic,label])=>
        `<a href="#/travel/${k}" ${k===selected?'aria-current="page"':''}>${icon(ic)}${label}</a>`).join('')}</nav>
      <div class="tr-list ${selected==='ideas'?'tr-welcome':''}">${rows||`<div class="tr-blank">
        <h2>${{saved:'No saved trips yet',past:'No past trips yet',all:'Where to next?'}[selected]}</h2>
        <p>${{saved:'Tap the heart inside a trip to save it here.',past:'Set a trip’s status to Past after you return.',all:'Add a destination or start with a trip idea.'}[selected]}</p>
        <a href="#/travel/ideas">Trip ideas ${icon('next')}</a></div>`}</div>`;
  }
  function entry(p,event){
    const k=kindOf(p),end=event?.suffix;
    const time=event?event.time:p.time;
    const title=event&&k==='ride'?event.place:p.name;
    const tag=p.tab&&!p.kind?({pack:'Packing',packing:'Packing',spend:'Cost',story:'Note'}[p.tab]||'Earlier plan'):'';
    const day=p.day?'Day '+p.day+(p.endDay>p.day?'–'+p.endDay:''):'Unscheduled';
    const when=event?event.label:join([day,[time,p.endTime].filter(Boolean).join(' – ')]);
    const route=k==='ride'&&!event?p.venue+' → '+p.to:'';
    const detail=join([when,tag,k==='ride'?(event?p.name:''):p.venue,p.seat,p.ref,p.address,p.notes]);
    return `<div class="tr-row ${p.done?'tr-done':''}">
      <button data-edit="${esc(p.id)}">${event?`<span class="tr-time-label">${time||'—'}</span>`:`<span class="tr-symbol">${icon(k)}</span>`}
      <span class="tr-info"><strong>${esc(title)}</strong><small>${esc(detail)}</small>${route?`<small>${esc(route)}</small>`:''}</span>
      ${p.amount&&!end?`<span class="tr-price">${fmt(p.amount)}<small>${p.txId?'Paid':'Est.'}</small></span>`:''}${end?icon('next'):''}</button>
      ${end?'':`<button class="tr-check" data-done="${esc(p.id)}" aria-label="Mark ${esc(p.name)} ${p.done?'planned':'done'}" aria-pressed="${!!p.done}">${icon('check')}</button>`}
    </div>`;
  }
  function panel(kind,title,button){
    const list=plans.filter(p=>kind==='place'?!['hotel','ride'].includes(p.kind):p.kind===kind)
      .sort((a,b)=>(a.day||Infinity)-(b.day||Infinity)||(a.time||'24:00').localeCompare(b.time||'24:00'));
    return `<section class="tr-section"><header><h2>${title}</h2><small>${list.length||''}</small>${add(kind,button)}</header>
      ${list.length?list.map(p=>entry(p)).join(''):`<button class="tr-empty" data-add-stop="${kind}">${icon(kind)}${{
        hotel:'Hotel, check-in and check-out',ride:'Flight, train, bus or ride',place:'Sight, meal, movie or activity'
      }[kind]}${icon('next')}</button>`}</section>`;
  }

  function jumpMenu(){
    const form=show('Jump to day',`<div class="tr-jump">${Array.from({length:daysOf(trip)},(_,i)=>{
      const stops=points.filter(pt=>pt.day===i+1).length;
      return `<button type="button" data-jump="${i+1}">${dayName(trip,i+1)}<small>${stops?stops+(stops===1?' stop':' stops'):'Open'}</small></button>`;
    }).join('')}</div>`,'Cancel');
    form.onsubmit=e=>{e.preventDefault();sheet.close()};
    form.onclick=e=>{
      const btn=e.target.closest('[data-jump]');
      if(!btn)return;
      sheet.close();
      const section=root.querySelector('#tr-day-'+btn.dataset.jump);
      section.querySelector('button').focus({preventScroll:true});
      section.scrollIntoView({block:'start'});
    };
  }
  function road(){
    let previous;
    const byDay=new Map();
    for(const [i,event] of points.entries()){
      const segment=previous&&leg(trip,previous,event);
      const connector=previous?`<button class="tr-leg" data-leg="${i}" aria-label="Distance from ${esc(previous.place)} to ${esc(event.place)}">
        ${segment?distance(segment.km)+' · '+segment.source:'+ Distance'}</button>`:'';
      byDay.set(event.day,(byDay.get(event.day)||'')+connector+`<div class="tr-marker">${entry(event.plan,event)}</div>`);
      previous=event;
    }
    const later=plans.filter(p=>!p.day);
    return `<div class="tr-road">${Array.from({length:daysOf(trip)},(_,i)=>`<section id="tr-day-${i+1}">
      <header><h2>${daysOf(trip)>1?`<button data-day-menu aria-label="Day ${i+1}, jump to day">Day ${i+1}${icon('next')}</button>`:'Day 1'}</h2><small>${trip.due?pretty(dateAt(trip,i+1),false,true):''}</small>${add('place','Add stop',i+1)}</header>
      ${byDay.get(i+1)||'<div class="tr-open">Open day</div>'}</section>`).join('')}</div>
      ${later.length?`<section class="tr-section"><header><h2>Unscheduled</h2></header>${later.map(p=>entry(p)).join('')}</section>`:''}`;
  }
  function detail(){
    const {paid,estimated}=totals(plans);
    const meta=join([duration(trip),span(trip)]);
    return `<section class="tr-banner">
        <div class="tr-landscape"><div class="tr-cut">${print(trip)}</div></div>
        <div class="tr-top"><a href="#/travel" aria-label="All trips">${icon('back')}</a>
          <button class="tr-save" aria-label="Save to favourites" aria-pressed="${!!trip.favourite}" data-favourite>${icon('heart')}</button></div>
        <div class="tr-heading"><h1>${esc(tripName(trip))}</h1>
          <button data-trip aria-label="Edit trip">${icon('edit')}Edit</button></div>
        <div class="tr-meta">${esc(join([trip.country,meta]))}</div>
      </section>
      <div class="tr-summary"><span>Paid <b>${fmt(paid)}</b></span><span>Est. <b>${fmt(estimated)}</b></span>
        ${trip.budget?`<span>Budget <b>${fmt(trip.budget)}</b></span>`:`<span>Done <b>${plans.filter(p=>p.done).length}/${plans.length}</b></span>`}</div>
      <nav class="tr-tabs" aria-label="Trip views">${['plan','days'].map(k=>`<a href="${tripLink(trip)}/${k}" ${
        (k==='days')===timeline?'aria-current="page"':''}>${icon(k)}${k==='days'?'Timeline':'Plan'}</a>`).join('')}</nav>
      ${timeline?road():`<div class="tr-sections">${panel('hotel','Stays','Add stay')}${panel('ride','Transport','Add ride')}
        ${panel('place','Places to visit','Add place')}</div>
        <div class="tr-shortcuts"><button data-add-stop="movie">${icon('movie')}Movie ticket</button>
        <button data-add-stop="food">${icon('food')}Meal</button><button data-add-stop="activity">${icon('activity')}Activity</button></div>`}`;
  }

  main.innerHTML=`<div class="tr-page ${trip?'tr-detail':'tr-home'} fade">${trip?detail():home()}<dialog class="tr-sheet" aria-labelledby="tr-title"></dialog></div>`;
  const root=main.querySelector('.tr-page'), sheet=root.querySelector('dialog');
  const $=sel=>sheet.querySelector(sel);
  function show(title,html,submit,remove){
    sheet.innerHTML=`<header><h2 id="tr-title">${title}</h2><button type="button" aria-label="Close">${icon('close')}</button></header>
      <form autocomplete="off">${html}<p role="alert" hidden></p><footer>
      ${remove?'<button class="tr-remove" type="button">Delete</button>':''}
      <button type="submit" class="tr-primary">${submit}</button></footer></form>`;
    $('header button').onclick=()=>sheet.close();
    if(remove)$('.tr-remove').onclick=remove;
    if(!sheet.open)sheet.showModal();
    sheet.scrollTop=0;
    return $('form');
  }
  function error(message){
    if(!sheet.open)return toast(message);
    const el=$('[role=alert]');
    el.hidden=false;el.textContent=message;el.scrollIntoView({block:'nearest'});
  }
  // Reverse the whole in-memory operation if localStorage rejects the write.
  function commit(change,go){
    const before={};
    for(const field of ['trips','plans','accounts','txns','visits','cinemas','watchlist']){
      before[field]=db[field];
      db[field]=[...(db[field]||[])];
    }
    db.accounts=db.accounts.map(a=>({...a}));
    try{
      change();
      if(save()===false)throw Error();
    }catch(err){
      Object.assign(db,before);
      error('Save failed. Check your storage and try again.');
      return;
    }
    sheet.close();
    if(go&&go!==location.hash)location.hash=go;
    else render();
  }

  function removePost(p){
    const tx=db.txns.find(t=>t.id===p.txId&&t.tripId===p.parent&&t.stopId===p.id);
    if(tx)removeTxn(tx);
    if(p.visitId){
      db.visits=db.visits.filter(v=>v.id!==p.visitId);
      db.watchlist=db.watchlist.map(w=>{
        if(w.booking?.vid!==p.visitId)return w;
        const copy={...w};delete copy.booking;return copy;
      });
    }
  }
  function movie(p,t){
    if(!p.visitId)return;
    const due=dateAt(t,p.day);
    let c=db.cinemas.find(c=>key(c.name)===key(p.venue));
    if(!c){c={id:uid(),name:p.venue};db.cinemas.push(c)}
    const tx=db.txns.find(x=>x.id===p.txId);
    if(tx)Object.assign(tx,{cinemaId:c.id,visitId:p.visitId});
    db.visits.push({id:p.visitId,parent:c.id,name:p.name,due,seat:p.seat,time:p.time,amount:p.amount,tx:p.txId});
    if(!due)return;
    const booking={vid:p.visitId,cid:c.id,cinema:c.name,at:due,time:p.time,seats:p.seat,price:p.amount};
    const index=db.watchlist.findIndex(w=>w.kind==='movie'&&!w.rewatch&&key(w.title)===key(p.name)&&!w.booking);
    if(index>=0)db.watchlist[index]={...db.watchlist[index],booking};
    else db.watchlist.push({id:uid(),kind:'movie',title:p.name,added:Date.now(),booking});
  }
  function clearStaleLegs(t){
    const seq=events(db.plans.filter(p=>p.parent===t.id));
    const legs={};
    for(let i=1;i<seq.length;i++){
      const k=legKey(seq[i-1],seq[i]);
      const saved=t.legs?.[k];
      if(saved&&(saved.source==='manual'||saved.pins===pinKey(seq[i-1],seq[i])))legs[k]=saved;
    }
    db.trips=db.trips.map(x=>x.id===t.id?{...t,legs}:x);
  }
  function confirmDelete(p){
    const items=p?[p]:plans;
    const paid=totals(items).paid;
    const form=show(p?'Delete entry?':'Delete trip?',`<p>${esc(p?p.name:tripName(trip))}${p?'':' and all its plans'} will be removed.
      ${paid?'This reverses '+fmt(paid)+' in Money and the linked accounts.':''} Linked cinema bookings will also be removed.</p>
      <button class="tr-cancel" type="button">Cancel</button>`,'Confirm delete');
    $('.tr-cancel').onclick=()=>sheet.close();
    form.onsubmit=e=>{
      e.preventDefault();
      commit(()=>{
        items.forEach(removePost);
        db.plans=db.plans.filter(x=>!items.includes(x));
        if(p)clearStaleLegs(trip);
        else db.trips=db.trips.filter(x=>x!==trip);
      },p?null:'#/travel');
    };
  }
  function tripEditor(idea){
    const t=trip||(idea?{place:idea.place,country:idea.country,days:idea.days,cover:idea.cover}:
      {days:1,cover:covers.find(c=>!db.trips.some(t=>coverOf(t)===c))||covers[db.trips.length%3]});
    const form=show(trip?'Edit trip':'New trip',`
      ${input('Destination','name',tripName(t),'text','required maxlength="100" placeholder="City or place" autofocus')}
      <div class="tr-pair">${input('Start date · optional','due',t.due,'date','min="1000-01-01" max="9998-12-31"')}
      ${input('Days','days',daysOf(t),'number','min="1" max="366" required inputmode="numeric"')}</div>
      <fieldset class="tr-covers"><legend>Cover photo</legend>${covers.map(c=>`<label><input type="radio" name="cover" value="${c}" ${coverOf(t)===c?'checked':''}>${print({cover:c})}<span>${c}</span></label>`).join('')}</fieldset>
      <div class="tr-pair">${input('Country · optional','country',t.country)}
      ${input('Budget '+currency+' · optional','budget',t.budget||'','number','min="0" step="0.01" inputmode="decimal"')}</div>
      ${trip?select('Status','status',['Planned','Ongoing','Past'].map(x=>opt(x,x,t.status)).join('')):''}`,trip?'Save trip':'Create trip',trip?()=>confirmDelete():null);
    form.onsubmit=e=>{
      e.preventDefault();
      const d=Object.fromEntries(new FormData(form));
      if(!d.name.trim())return error('Enter a destination.');
      if(plans.some(p=>p.day>+d.days||p.endDay>+d.days))return error('Move later stops inside the new dates first.');
      if(!Number.isSafeInteger(cents(d.budget)))return error('Enter a valid budget.');
      const next={...t,...d,name:d.name.trim(),place:d.name.trim(),id:t.id||uid(),days:+d.days,
        cover:d.cover||coverOf(t),status:d.status||'Planned',budget:+d.budget};
      commit(()=>{
        if(!trip)db.trips.push(next);
        else{
          db.trips[db.trips.indexOf(trip)]=next;
          // Rescheduling a trip moves show dates but never changes payment dates.
          if(t.due!==next.due)for(const p of plans.filter(p=>p.visitId)){
            db.visits=db.visits.filter(v=>v.id!==p.visitId);
            db.watchlist=db.watchlist.map(w=>w.booking?.vid===p.visitId?{...w,booking:null}:w);
            movie(p,next);
          }
        }
      },trip?null:tripLink(next)+'/plan');
    };
  }
  const credit='<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';
  function readPin(value){
    const v=text(value).split(',').map(s=>s.trim()?Number(s):NaN);
    return pinOK(v)?v:undefined;
  }
  function bindFind(button,box,getQuery,choose){
    button.onclick=async()=>{
      const q=getQuery();
      if(!q){box.textContent='Enter a place first.';return}
      button.disabled=true;box.textContent='Searching…';
      try{
        const hits=await lookup(q);
        if(getQuery()!==q)return;
        box.textContent=hits.length?'':'No results. Try a nearby landmark.';
        for(const hit of hits){
          const choice=document.createElement('button');
          choice.type='button';choice.textContent=hit.name;
          choice.onclick=()=>{choose(hit);box.replaceChildren()};
          box.append(choice);
        }
      }catch(err){box.textContent=err.message.startsWith('Please wait')?err.message:'Search unavailable. Enter the distance manually.'}
      finally{button.disabled=false}
    };
  }
  function pinField(name,pin){
    return `<div class="tr-find">
      <label><span class="tr-${name}"></span><input name="${name}" placeholder="Latitude, longitude" value="${pinOK(pin)?pin.join(', '):''}"></label>
      <button type="button" data-locate="${name}">Find</button></div>
      <div class="tr-hits" aria-live="polite"></div>`;
  }
  function stopEditor(old,kind,n){
    const p=old||{kind,day:n||1};
    const type=kindOf(p);
    const payment=p.payment||(p.amount&&!p.txId?'estimate':'paid');
    const prior=p.txId&&db.txns.find(t=>t.id===p.txId);
    const fields=(k)=>`data-types="${k}"`;
    const form=show(old?'Edit plan':'Add to trip',`
      <div class="tr-pair">${select('Type','kind',Object.entries(kinds).map(([k,v])=>opt(k,v,type)).join(''))}
      ${chooseDay('Day','day',p.day||0,true)}</div>
      <div class="tr-fields">
      ${input('<span class="tr-name"></span>','name',p.name,'text','required maxlength="140" autofocus')}
      <div ${fields('movie ride')}>${input('<span class="tr-venue"></span>','venue',p.venue,'text','list="tr-cinemas" maxlength="160"')}
      <datalist id="tr-cinemas">${db.cinemas.map(c=>`<option value="${esc(c.name)}"></option>`).join('')}</datalist></div>
      <div ${fields('ride')}>${input('To','to',p.to)}</div>
      ${input('<span class="tr-time"></span>','time',p.time,'time')}
      <div ${fields('movie ride hotel')}>${input('<span class="tr-seat"></span>','seat',p.seat)}</div>
      <div class="tr-pair" data-end ${fields('hotel ride')}>
        ${chooseDay('<span class="tr-end"></span>','endDay',p.endDay||p.day||1,false)}
        ${input('Time','endTime',p.endTime,'time')}
      </div>
      <div class="tr-ref" ${fields('movie ride hotel')}>${input('Booking reference','ref',p.ref)}</div>
      </div>
      <div class="tr-pair">
        ${input('Amount '+currency,'amount',p.amount||'','number','min="0" step="0.01" inputmode="decimal" placeholder="Optional"')}
        ${select('Payment','payment',opt('paid','Paid',payment)+opt('estimate','Estimate',payment))}
      </div>
      <div class="tr-payment">
        <div class="tr-pair">
        ${select('Pay from','accountId',accOpts(prior?.accountId||'',a=>['bank','cash','savings','card'].includes(a.type)||a.id===prior?.accountId,'Select account')+
          '<option value="new">+ New bank account</option>')}
        ${input('Payment date','paidOn',p.paidOn||today(),'date')}</div>
        <div class="tr-pair tr-bank">${input('New account name','bank')+input('Balance before payment '+currency,'opening','','number','inputmode="decimal" step="0.01"')}</div>
        <small class="tr-effect"></small>
      </div>
      ${prior?`<small class="tr-reverse" hidden>Saving reverses ${fmt(prior.amount)} in Money.</small>`:''}
      <details ${p.notes||p.address?'open':''}><summary>Location & notes</summary>
        ${input('Address or landmark','address',p.address)}
        ${pinField('pin',p.pin)}
        <div ${fields('ride')}>${pinField('toPin',p.toPin)}</div>
        <small>Find sends the address or place name and trip destination to ${credit}. Two pinned stops show their direct distance.</small>
        <label>Notes<textarea name="notes" rows="2">${esc(p.notes)}</textarea></label>
      </details>
      ${prior?`<a class="tr-money" href="#/money/${esc(p.paidOn.slice(0,7))}">View month in Money ${icon('next')}</a>`:''}
      `,old?'Save changes':'Add plan',old?()=>confirmDelete(p):null);
    const f=form.elements;
    for(const button of sheet.querySelectorAll('[data-locate]')){
      const name=button.dataset.locate;
      const query=()=>{
        const place=name==='toPin'?f.to.value:text(f.address.value)||(f.venue.disabled?f.name.value:f.venue.value);
        return text(place)?text(place)+', '+tripName(trip):'';
      };
      bindFind(button,button.parentElement.nextElementSibling,query,hit=>{f[name].value=hit.pin.join(', ')});
    }
    function showGroup(el,on){
      el.hidden=!on;
      for(const field of el.querySelectorAll('input,select'))field.disabled=!on;
    }
    function update(){
      const k=f.kind.value,ride=k==='ride',hotel=k==='hotel',ticket=k==='movie';
      $('.tr-fields').dataset.kind=k;
      $('.tr-name').textContent={ride:'Service or route',hotel:'Hotel or stay',place:'Place',movie:'Movie title',food:'Restaurant',activity:'Activity'}[k];
      $('.tr-pin').textContent=ride?'Departure pin':'Map pin';
      $('.tr-toPin').textContent='Arrival pin';
      $('.tr-venue').textContent=ride?'From':'Theatre';
      if(ride)f.venue.removeAttribute('list');else f.venue.setAttribute('list','tr-cinemas');
      f.venue.required=ride||ticket;f.to.required=ride;
      $('.tr-seat').textContent=hotel?'Room':ticket?'Screen & seat':'Seat / coach';
      $('.tr-time').textContent=ride?'Departure':hotel?'Check-in':ticket?'Show time':'Time';
      $('.tr-end').textContent=ride?'Arrival day':'Check-out day';
      if(!+f.day.value&&(hotel||ride))f.day.value='1';
      f.day.options[0].disabled=hotel||ride;
      for(const el of sheet.querySelectorAll('[data-types]'))showGroup(el,el.dataset.types.split(' ').includes(k));
      f.time.disabled=!+f.day.value;
      const paid=+f.amount.value>0&&f.payment.value==='paid';
      showGroup($('.tr-payment'),paid);
      showGroup($('.tr-bank'),paid&&f.accountId.value==='new');
      f.paidOn.required=f.accountId.required=f.bank.required=f.opening.required=true;
      const a=accById(f.accountId.value);
      const before=(a?.balance||0)+(a?.id===prior?.accountId&&prior?(a.type==='card'?-1:1)*prior.amount:0);
      $('.tr-effect').textContent=a?(a.type==='card'?'Outstanding':'Balance')+' after payment · '+cash(cents(before+(a.type==='card'?1:-1)*+f.amount.value)/100):'Records one expense in Money when saved.';
      if(ticket&&!+f.day.value)f.time.disabled=false;
      const warning=$('.tr-reverse');
      if(warning)warning.hidden=paid;
    }
    form.oninput=e=>{
      if([f.kind,f.venue,f.address,f.to,f.name].includes(e.target)){
        if(e.target===f.to)f.toPin.value='';
        else if(e.target!==f.name||f.venue.disabled)f.pin.value='';
        for(const box of form.querySelectorAll('.tr-hits'))box.replaceChildren();
      }
      if(![f.day,f.kind,f.amount,f.payment,f.accountId].includes(e.target))return;
      if(e.target===f.day||e.target===f.kind){
        if(!old||+f.day.value>+f.endDay.value||p.endDay===p.day)f.endDay.value=String(Math.min(daysOf(trip),Math.max(1,+f.day.value)+(f.kind.value==='hotel'?1:0)));
      }
      update();
    };
    if(!old&&type==='hotel')f.endDay.value=String(Math.min(daysOf(trip),p.day+1));
    update();
    form.onsubmit=e=>{
      e.preventDefault();
      const d=Object.fromEntries(new FormData(form));
      for(const k of Object.keys(d))d[k]=text(d[k]);
      const {kind,name,time,venue,to,seat,ref,notes,address}=d;
      const day=+d.day,endDay=+d.endDay||0,amount=cents(d.amount)/100;
      if(!name||kind==='movie'&&!venue||kind==='ride'&&(!venue||!to))return error('Complete the name and locations.');
      if(endDay&&(endDay<day||endDay===day&&time&&d.endTime&&d.endTime<time))return error('The end must follow the start.');
      if(+d.amount&&!positive(amount))return error('Enter a valid amount.');
      const paid=amount>0&&d.payment==='paid';
      const bank=paid&&d.accountId==='new';
      if(bank&&!d.bank)return error('Give the account a name.');
      if(bank&&!Number.isSafeInteger(cents(d.opening)))return error('Enter a valid opening balance.');
      if(paid&&!bank&&!accById(d.accountId))return error('Choose an account.');
      const next={...p,id:p.id||uid(),parent:trip.id,kind,name,day,time,endDay,endTime:d.endTime,
        venue,to,seat,ref,notes,address,amount,payment:d.payment,paidOn:paid?d.paidOn:undefined,
        txId:paid?(p.txId||uid()):undefined,visitId:kind==='movie'&&d.payment==='paid'?(p.visitId||uid()):undefined};
      next.pin=readPin(d.pin);
      next.toPin=readPin(d.toPin);
      if((d.pin&&!next.pin)||(d.toPin&&!next.toPin))return error('Use latitude, longitude or clear the map pin.');
      if(!+d.day&&kind==='movie'&&next.visitId)return error('Choose a day for this ticket.');
      commit(()=>{
        if(old){removePost(p);db.plans[db.plans.indexOf(p)]=next}
        else db.plans.push(next);
        if(paid){
          const accountId=bank?uid():d.accountId;
          if(bank){
            const balance=+d.opening,created=Date.now();
            db.accounts.push({id:accountId,name:d.bank,type:'bank',balance,principal:balance,spine:db.accounts.length%spines,
              history:[{at:created,balance}],created});
          }
          const cat={movie:'Entertainment',food:'Food',hotel:'Travel',ride:'Transport'}[kind]||'Travel';
          addTxn({id:next.txId,type:'out',accountId,amount,at:fromIso(d.paidOn),cat,note:name,tripId:trip.id,stopId:next.id,created:prior?.created});
        }
        movie(next,trip);
        clearStaleLegs(trip);
      });
    };
  }

  function distanceEditor(i){
    const a=points[i-1],b=points[i];
    const sameStay=a.plan===b.plan&&a.plan.kind==='hotel';
    const pins=[a.pin,b.pin],stored=trip.legs?.[legKey(a,b)];
    const form=show('Between stops',`<div class="tr-dist">
      ${[a,b].map((pt,j)=>`<fieldset><legend>${j?'To':'From'} · ${esc(pt.place)}</legend>
        <div class="tr-find"><input name="q${j}" aria-label="Find ${esc(pt.place)}" value="${esc([pt.place,tripName(trip)].join(', '))}">
        <button type="button" data-find="${j}">Find</button></div>
        <div class="tr-hits" aria-live="polite"></div>
        <input name="pin${j}" aria-label="Coordinates for ${esc(pt.place)}" placeholder="Latitude, longitude" value="${pinOK(pt.pin)?pt.pin.join(', '):''}">
      </fieldset>`).join('')}
      <small>Find sends the search text to ${credit}. You can also paste coordinates or enter kilometres below.</small>
      <output></output><div class="tr-find">${input('Distance in km','km',stored?.km??'','number','min="0" step="any" inputmode="decimal" placeholder="Manual"')}
      <button class="tr-drive" type="button">Driving km</button></div>
      <small>Driving km sends both pins to OSRM for a road estimate.</small>
      </div>`,'Save distance');
    const f=form.elements;
    let source=stored?.source||'manual',revision=0;
    function preview(changed){
      if(changed!==undefined){
        if(sameStay)f['pin'+(1-changed)].value=f['pin'+changed].value;
        revision++;
        if(source==='driving')f.km.value='';
        source='manual';
      }
      for(let j=0;j<2;j++)pins[j]=readPin(f['pin'+j].value);
      const ready=pins.every(pinOK);
      $('.tr-drive').disabled=!ready;
      $('output').textContent=ready?distance(direct(...pins))+' direct · straight line':'Choose two pins for a direct distance.';
    }
    preview();
    f.km.oninput=()=>{source='manual';revision++};
    for(const button of sheet.querySelectorAll('[data-find]')){
      const j=+button.dataset.find,box=button.parentElement.nextElementSibling;
      const field=f['pin'+j],query=f['q'+j];
      field.oninput=()=>preview(j);
      query.oninput=()=>box.replaceChildren();
      bindFind(button,box,()=>text(query.value),hit=>{
        field.value=hit.pin.join(', ');query.value=hit.name;preview(j);
      });
    }
    $('.tr-drive').onclick=async e=>{
      const button=e.currentTarget,token=++revision;
      button.disabled=true;button.textContent='Finding…';
      try{
        const url='https://router.project-osrm.org/route/v1/driving/'+pins.map(([lat,lon])=>lon+','+lat).join(';')+'?overview=false';
        const r=await fetch(url,{signal:AbortSignal.timeout(12000)});
        const metres=(await r.json()).routes?.[0]?.distance;
        if(!Number.isFinite(metres))throw Error();
        if(token!==revision||!form.isConnected)return;
        f.km.value=metres/1000;source='driving';
        $('[role=alert]').hidden=true;
      }catch{if(token===revision&&form.isConnected)error('Route unavailable. Use the direct distance or enter kilometres.')}
      finally{button.textContent='Driving km';button.disabled=!pins.every(pinOK)}
    };
    form.onsubmit=e=>{
      e.preventDefault();
      if(pins.some((pin,j)=>!pin&&text(f['pin'+j].value)))return error('Use latitude, longitude or clear the coordinates.');
      if(f.km.value===''&&!pins.every(pinOK)&&!stored&&!pins.some(pinOK))return error('Enter kilometres or choose locations.');
      if(f.km.value!==''&&!Number.isFinite(+f.km.value))return error('Enter valid kilometres.');
      commit(()=>{
        for(const [j,pt] of [a,b].entries()){
          const field=pt.suffix&&pt.plan.kind==='ride'?'toPin':'pin';
          db.plans=db.plans.map(p=>p.id===pt.plan.id?{...p,[field]:pins[j]||undefined}:p);
        }
        const updated=events(db.plans.filter(p=>p.parent===trip.id));
        const legs={...trip.legs};
        delete legs[legKey(a,b)];
        if(f.km.value!=='')legs[legKey(a,b)]={km:+f.km.value,source,pins:source==='driving'?pinKey(updated[i-1],updated[i]):undefined};
        clearStaleLegs({...trip,legs});
      });
    };
  }
  root.onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn||sheet.contains(btn))return;
    const d=btn.dataset;
    if('idea' in d)return tripEditor(ideas[+d.idea]);
    if('favourite' in d)return commit(()=>{
      db.trips[db.trips.indexOf(trip)]={...trip,favourite:!trip.favourite};
    });
    if('trip' in d)return tripEditor();
    if('dayMenu' in d)return jumpMenu();
    if('addStop' in d)return stopEditor(null,d.addStop,+d.day);
    if('leg' in d)return distanceEditor(+d.leg);
    const item=plans.find(p=>p.id===(d.edit||d.done));
    if(!item)return;
    if('edit' in d)stopEditor(item);
    if('done' in d)commit(()=>{db.plans[db.plans.indexOf(item)]={...item,done:!item.done}});
  };
  const target=location.hash.split('/')[4];
  if(trip&&target){
    const item=plans.find(p=>encodeURIComponent(p.id)===target);
    history.replaceState(null,'',planURL);
    if(item)stopEditor(item);
  }
};
})();
