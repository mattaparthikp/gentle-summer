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
  const custom=t=>t.coverPhoto&&t.journal?.some(n=>n.photos.includes(t.coverPhoto));
  const print=t=>`<img class="tr-print" alt="" ${custom(t)?'data-photo="'+esc(t.coverPhoto)+'"':''} src="travel-${coverOf(t).toLowerCase()}.webp">`;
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
  const photos=window.travelPhotos;
  const journal=id==='journal';
  const memories=t=>t.journal||[];
  const thumbnail=src=>`<img alt="Travel photo" loading="lazy" data-photo="${esc(src)}">`;
  const people=t=>[...new Set(text(t.companions).split(',').map(text).filter(Boolean))];
  const allTrips=[...db.trips].sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
  const finished=t=>t.status==='Past'||(t.due&&dateAt(t,daysOf(t))<today());
  const upcoming=allTrips.filter(t=>!finished(t));
  const create=`<button data-trip class="action">${icon('plus')} New trip</button>`;
  const heading=(line,title)=>`<h1><span>${esc(line)}</span>${esc(title)}</h1>`;
  const spread=(url,title,stat)=>`<header class="spread"><img src="travel-${url}.webp" alt=""><h1>${title}</h1><strong>${stat}</strong></header>`;
  const portraitOf=name=>db.travelPortraits.find(p=>p.name===name)?.id;
  const face=name=>`<i>${portraitOf(name)?thumbnail(portraitOf(name)):esc([...name][0].toUpperCase())}</i>`;
  function portraitEditor(name){
    const old=portraitOf(name);
    const form=show('Friend photo',`<strong>${esc(name)}</strong>
      <div class="portrait-preview">${old?thumbnail(old):''}</div>
      <label class="dr-upload">${icon('plus')}Choose photo<input type="file" accept="image/*" required></label>
      <small>This photo appears on your trips with ${esc(name)}.</small>`,'Save photo',old?()=>{
        if(commit(()=>db.travelPortraits=db.travelPortraits.filter(p=>p.name!==name)))photos.remove([old]);
      }:null);
    photos.display(form);
    const picker=form.querySelector('input'),submit=form.querySelector('button[type=submit]');
    let data;
    submit.disabled=true;
    picker.onchange=async()=>{
      const file=picker.files[0];
      if(!file)return;
      submit.disabled=true;picker.disabled=true;
      try{
        data=await photos.resize(file,240);
        const img=new Image();
        img.src=data;
        form.querySelector('.portrait-preview').replaceChildren(img);
        submit.disabled=false;
      }catch{if(form.isConnected)error('Choose a JPEG or PNG.')}
      finally{picker.disabled=false}
    };
    form.onsubmit=async e=>{
      e.preventDefault();
      if(!data||submit.disabled)return;
      const id=uid();
      for(const el of form.elements)el.disabled=true;
      try{await photos.save(new Map([[id,data]]))}
      catch{
        for(const el of form.elements)el.disabled=false;
        if(form.isConnected)error('Photo storage is unavailable.');
        return;
      }
      if(!form.isConnected||!sheet.open||!commit(()=>{
        db.travelPortraits=[...db.travelPortraits.filter(p=>p.name!==name),{name,id}];
      })){
        photos.remove([id]);
        for(const el of form.elements)el.disabled=false;
      }else if(old)photos.remove([old]);
    };
  }
  function card(t){
    const friends=people(t);
    const names=friends.slice(0,3).map(face).join('');
    return `<a class="tr-ticket" href="${tripLink(t)}/plan">
      ${print(t)}
      <span class="portraits" aria-label="${esc(friends.join(', '))}">${names}</span>
      <span class="location">${esc(t.country||tripName(t))}<small>${esc(t.country?tripName(t):duration(t))}</small></span>
      <span class="caption">${esc(t.title||tripName(t))}<small>${esc(span(t))}</small></span>
      <span class="view">View</span></a>`;
  }
  function home(){
    if(id==='all'){
      const count=upcoming.length;
      const title=upcoming.some(t=>t.status==='Ongoing'||t.due&&t.due<=today())?'active':'upcoming';
      return heading('You have '+count,title+(count===1?' trip':' trips'))+`<div class="postcards">
        ${count?upcoming.map(card).join(''):`<button data-trip class="tr-ticket">${print({cover:'Fuji'})}
        <span class="caption">Plan your next trip<small>Choose a destination</small></span><span class="view">Create</span></button>`}
        </div>`;
    }
    if(id==='friends')return friendsPage();
    const result=id==='saved'?allTrips.filter(t=>t.favourite):id==='past'?allTrips.filter(finished).reverse():allTrips;
    const tabs=[['trips','All'],['saved','Saved'],['past','Past'],['ideas','Ideas']];
    const items=id==='ideas'?ideas:result;
    return `<div class="topline"><h1>Trips</h1><button data-settings aria-label="Settings">Settings</button></div>
      <div class="tools">${create}<nav class="tr-filters" aria-label="Browse trips">${tabs.map(([path,label])=>
        `<a href="#/travel/${path}" ${path===id?'aria-current="page"':''}>${label}</a>`).join('')}</nav></div>
      <div class="catalogue">${items.map((t,i)=>{
        const inner=`${print(t)}<span>${esc(tripName(t))}<small>${esc(join([t.country,id==='ideas'?duration(t):span(t)]))}</small></span>${icon('next')}`;
        return id==='ideas'?`<button data-idea="${i}">${inner}</button>`:`<a href="${tripLink(t)}/plan">${inner}</a>`;
      }).join('')||`<p>${id==='saved'?'Tap the heart in a trip to save it here.':id==='past'?'Your completed trips will appear here.':'Add your first destination or pick a trip from Ideas.'}</p>`}</div>`;
  }
  function friendsPage(){
    const names=[...new Set(allTrips.flatMap(people))];
    return spread('coast','Travel<br>companions',names.length)+`<div class="stories">
      ${names.map(name=>{
        const shared=allTrips.filter(t=>people(t).includes(name));
        return `<article><h2><button class="friend" data-portrait="${esc(name)}" aria-label="Choose photo for ${esc(name)}">${face(name)}${esc(name)}</button></h2><p>${esc(shared.map(tripName).join(' · '))}</p>
          <div class="prints">${shared.map(t=>`<a class="print" aria-label="${esc(tripName(t))}" href="${tripLink(t)}/plan">${print(t)}</a>`).join('')}</div></article>`;
      }).join('')||`<article><h2>Friends</h2><p>Add the people travelling with you to see your shared trips here.</p></article>`}
      ${allTrips.length?`<button class="action" data-companions>${icon('plus')} Add friends</button>`:create}</div>`;
  }
  function friendEditor(){
    const form=show('Travel companions',select('Trip','destination',allTrips.map(t=>opt(t.id,join([tripName(t),span(t)]),'')).join(''))+
      input('Names, separated by commas','companions','','text','maxlength="240" placeholder="Maya, Leo"'),'Save friends');
    const current=()=>allTrips.find(t=>t.id===form.elements.destination.value);
    form.elements.destination.onchange=()=>form.elements.companions.value=current().companions||'';
    form.elements.destination.onchange();
    form.onsubmit=e=>{
      e.preventDefault();
      const t=current();
      commit(()=>db.trips=db.trips.map(x=>x===t?{...x,companions:form.elements.companions.value.trim()}:x));
    };
  }
  function diary(){
    const year=today().slice(0,4);
    const count=allTrips.filter(t=>finished(t)&&dateAt(t,daysOf(t)).startsWith(year)).length;
    const entries=allTrips.flatMap(t=>memories(t).map(n=>({t,n}))).sort((a,b)=>b.n.created-a.n.created);
    const note=`<button data-post class="action">${icon('edit')} Write a memo</button>`;
    return spread('santorini','Trips completed<br>this year',count)+`<div class="stories">
      ${entries.map(({t,n})=>`<article>
        <button class="story" data-post="${esc(n.id)}" aria-label="Edit memory for ${esc(tripName(t))}, day ${n.day}">
          <span>${esc(tripName(t))}</span><p>${esc(n.text||dayName(t,n.day))}</p>
        </button>
        ${n.photos.length?`<div class="prints">${n.photos.map((src,i)=>`<button class="print" data-view-photo="${esc(n.id)}" data-index="${i}" aria-label="View photo ${i+1}">${thumbnail(src)}</button>`).join('')}</div>`:''}</article>`).join('')||
        `<article><h2>Your first memo</h2><p>${allTrips.length?'Add a story or a photo from a day on your trip.':'Create a trip to start collecting stories and photos.'}</p></article>`}
      ${allTrips.length?note:create}</div>`;
  }
  function daily(day){
    return `<button class="dr-write" data-post data-day="${day}">${icon('edit')}Write a memo</button>`+
      memories(trip).filter(n=>n.day===day).map(n=>`<button class="dr-note" data-post="${esc(n.id)}">
      ${n.photos.length?thumbnail(n.photos[0]):icon('edit')}<span>${esc(n.text||'Photo memory')}</span>${icon('next')}</button>`).join('');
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
      <button data-edit="${esc(p.id)}">${event?`<span class="tr-time-label">${time||'—'}</span>`:''}
      <span class="tr-info"><strong>${esc(title)}</strong><small>${esc(detail)}</small>${route?`<small>${esc(route)}</small>`:''}</span>
      ${p.amount&&!end?`<span class="tr-price">${fmt(p.amount)}<small>${p.txId?'Paid':'Est.'}</small></span>`:''}${end?icon('next'):''}</button>
      ${end?'':`<button class="tr-check" data-done="${esc(p.id)}" aria-label="Mark ${esc(p.name)} ${p.done?'planned':'done'}" aria-pressed="${!!p.done}">${icon('check')}</button>`}
    </div>`;
  }
  function panel(kind,title,button){
    const list=plans.filter(p=>kind==='place'?!['hotel','ride'].includes(p.kind):p.kind===kind)
      .sort((a,b)=>(a.day||Infinity)-(b.day||Infinity)||(a.time||'24:00').localeCompare(b.time||'24:00'));
    return `<section class="tr-section"><header><h2>${title}</h2>${add(kind,button)}</header>
      ${list.length?list.map(p=>entry(p)).join(''):`<button class="tr-empty" data-add-stop="${kind}">${{
        hotel:'Hotel, check-in and check-out',ride:'Flight, train, bus or ride',place:'Sight, meal, movie or activity'
      }[kind]}</button>`}</section>`;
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
      ${byDay.get(i+1)||'<div class="tr-open">Open day</div>'}${daily(i+1)}</section>`).join('')}</div>
      ${later.length?`<section class="tr-section"><header><h2>Unscheduled</h2></header>${later.map(p=>entry(p)).join('')}</section>`:''}`;
  }
  function detail(){
    const {paid,estimated}=totals(plans);
    const meta=join([duration(trip),span(trip)]);
    const heart=`<button data-favourite="${esc(trip.id)}" aria-pressed="${!!trip.favourite}" aria-label="Save to favourites">${icon('heart')}</button>`;
    return `<div class="tr-top"><a href="#/travel/trips">${icon('back')} Trips</a>${heart}<button data-trip>Edit</button></div>
      <section class="tr-banner spread">${print(trip)}
        <p>${esc(trip.country||duration(trip))}<br>${esc(trip.country?meta:span(trip))}</p>
        <h1>${esc(tripName(trip))}</h1>
      </section>
      <nav class="tr-tabs" aria-label="Trip views">${['plan','days'].map(k=>`<a href="${tripLink(trip)}/${k}" ${
        (k==='days')===timeline?'aria-current="page"':''}>${k==='days'?'Timeline':'Plan'}</a>`).join('')}</nav>
      ${timeline?road():`<div class="tr-sections">${panel('hotel','Stays','Add stay')}${panel('ride','Transport','Add ride')}
        ${panel('place','Places to visit','Add place')}</div>
        <div class="tr-shortcuts"><button data-add-stop="movie">${icon('movie')}Movie ticket</button>
        <button data-add-stop="food">${icon('food')}Meal</button><button data-add-stop="activity">${icon('activity')}Activity</button></div>`}
      <footer class="tr-summary"><span>Paid <b>${fmt(paid)}</b></span><span>Estimated <b>${fmt(estimated)}</b></span>
        ${trip.budget?`<span>Budget <b>${fmt(trip.budget)}</b></span>`:''}</footer>`;
  }

  main.innerHTML=`<div class="tr-page ${trip?'tr-detail':journal?'dr-journal':id==='all'?'tr-home':'tr-browse'}">${trip?detail():journal?diary():home()}<dialog class="tr-sheet" aria-labelledby="tr-title"></dialog></div>`;
  const root=main.querySelector('.tr-page'), sheet=root.querySelector('dialog');
  photos.display(root);
  function findMemory(id){
    return db.trips.flatMap(t=>memories(t)).find(n=>n.id===id);
  }
  function lightbox(n,i){
    const src=n.photos[i];
    const owner=db.trips.find(t=>memories(t).includes(n));
    sheet.innerHTML=`<header><h2 id="tr-title">${i+1} of ${n.photos.length}</h2><button aria-label="Close">${icon('close')}</button></header>
      <div class="dr-full">${thumbnail(src)}</div><footer>
      <button data-step="-1" ${n.photos.length<2?'hidden':''}>Previous</button>
      <button data-cover class="tr-primary">${src===owner.coverPhoto?'Reset trip cover':'Use as trip cover'}</button>
      <button data-step="1" ${n.photos.length<2?'hidden':''}>Next</button>
      </footer><p role="alert" hidden></p>`;
    $('[data-cover]').onclick=()=>commit(()=>{
      db.trips=db.trips.map(t=>t===owner?{...t,coverPhoto:t.coverPhoto===src?undefined:src}:t);
    });
    photos.display(sheet);
    $('header button').onclick=()=>sheet.close();
    sheet.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>lightbox(n,(i+Number(b.dataset.step)+n.photos.length)%n.photos.length));
    if(!sheet.open)sheet.showModal();
  }
  function writeMemory(entry,day){
    const parent=entry?db.trips.find(t=>memories(t).includes(entry)):trip;
    const fresh=new Map(),ids=[...(entry?.photos||[])];
    const remove=()=>{
      const confirm=show('Delete memory?','<p>This removes the entry and its photos from this device.</p>','Delete memory');
      confirm.onsubmit=e=>{
        e.preventDefault();
        if(commit(()=>db.trips=db.trips.map(t=>t===parent?{...t,journal:memories(t).filter(n=>n!==entry)}:t)))
          photos.remove(entry.photos);
      };
    };
    const form=show(entry?'Edit memory':'New memory',`
      ${parent?`<strong>${esc(tripName(parent))}</strong>`:select('Trip','destination',db.trips.map(t=>opt(t.id,join([tripName(t),span(t)]),'')).join(''))}
      ${select('Day','day','')}
      <label>Journal<textarea name="story" rows="4" maxlength="10000" placeholder="What happened today?">${esc(entry?.text||'')}</textarea></label>
      <div class="dr-previews"></div>
      <label class="dr-upload">${icon('plus')}Add photos<input type="file" accept="image/*" multiple></label>
      <small>Photos are saved on this device. Export JSON in More to keep a backup.</small>`,'Save memory',entry?remove:null);
    const f=form.elements,files=$('input[type=file]'),previews=$('.dr-previews');
    const current=()=>parent||db.trips.find(t=>t.id===f.destination.value);
    function days(){
      const t=current();
      f.day.innerHTML=Array.from({length:daysOf(t)},(_,i)=>opt(i+1,dayName(t,i+1),entry?.day||day||1)).join('');
    }
    days();
    if(!parent)f.destination.onchange=days;
    function preview(){
      previews.innerHTML=ids.map((id,i)=>`<button type="button" aria-label="Remove photo ${i+1}" data-position="${i}">
        ${fresh.has(id)?`<img alt="" src="${fresh.get(id)}">`:thumbnail(id)}${icon('close')}</button>`).join('');
      photos.display(previews);
    }
    previews.onclick=e=>{
      const b=e.target.closest('button');
      if(b){fresh.delete(ids.splice(+b.dataset.position,1)[0]);preview()}
    };
    preview();
    function busy(state){
      for(const el of form.elements)el.disabled=state;
    }
    files.onchange=async()=>{
      const selected=[...files.files];
      files.value='';
      if(selected.length+ids.length>12)return error('Choose up to 12 photos per memory.');
      busy(true);
      try{
        for(const file of selected){
          const data=await photos.resize(file);
          const id=uid();
          ids.push(id);fresh.set(id,data);
        }
      }catch{if(form.isConnected)error('Could not read a photo. Try a JPEG or PNG.')}
      finally{busy(false);preview()}
    };
    form.onsubmit=async e=>{
      e.preventDefault();
      const t=current(),story=f.story.value.trim();
      if(!story&&!ids.length)return error('Write a memory or add a photo first.');
      const next={id:entry?.id||uid(),created:entry?.created||Date.now(),day:+f.day.value,text:story,photos:ids};
      busy(true);
      try{await photos.save(fresh)}
      catch{busy(false);if(form.isConnected)error('Could not store the photos. Check free space or try fewer photos.');return}
      busy(false);
      if(!sheet.open||!form.isConnected||!commit(()=>{
        const journal=entry?memories(t).map(n=>n===entry?next:n):[next,...memories(t)];
        db.trips=db.trips.map(x=>x===t?{...t,journal}:x);
      }))photos.remove([...fresh.keys()]);
      else if(entry)photos.remove(entry.photos.filter(id=>!ids.includes(id)));
    };
  }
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
    for(const field of ['trips','travelPortraits','plans','accounts','txns','visits','cinemas','watchlist']){
      before[field]=db[field];
      db[field]=[...(db[field]||[])];
    }
    db.accounts=db.accounts.map(a=>({...a}));
    try{
      change();
      const current=new Set(db.trips.flatMap(people));
      const unused=db.travelPortraits.filter(p=>!current.has(p.name));
      db.travelPortraits=db.travelPortraits.filter(p=>current.has(p.name));
      if(save()===false)throw Error();
      if(unused.length)photos.remove(unused.map(p=>p.id));
    }catch(err){
      Object.assign(db,before);
      error('Save failed. Check your storage and try again.');
      return;
    }
    sheet.close();
    if(go&&go!==location.hash)location.hash=go;
    else render();
    return true;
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
    const form=show(p?'Delete entry?':'Delete trip?',`<p>${esc(p?p.name:tripName(trip))}${p?'':' and all its plans, journal entries and photos'} will be removed.
      ${paid?'This reverses '+fmt(paid)+' in Money and the linked accounts.':''} Linked cinema bookings will also be removed.</p>
      <button class="tr-cancel" type="button">Cancel</button>`,'Confirm delete');
    $('.tr-cancel').onclick=()=>sheet.close();
    form.onsubmit=e=>{
      e.preventDefault();
      const deleted=commit(()=>{
        items.forEach(removePost);
        db.plans=db.plans.filter(x=>!items.includes(x));
        if(p)clearStaleLegs(trip);
        else db.trips=db.trips.filter(x=>x!==trip);
      },p?null:'#/travel/trips');
      if(deleted&&!p)photos.discard([trip]);
    };
  }
  function tripEditor(idea){
    const t=trip||(idea?{place:idea.place,country:idea.country,days:idea.days,cover:idea.cover}:
      {days:1,cover:!db.trips.length?'Fuji':covers.find(c=>!db.trips.some(t=>coverOf(t)===c))||covers[db.trips.length%3]});
    const form=show(trip?'Edit trip':'New trip',`
      ${input('Destination','name',tripName(t),'text','required maxlength="100" placeholder="City or place" autofocus')}
      <div class="tr-pair">${input('Start date · optional','due',t.due,'date','min="1000-01-01" max="9998-12-31"')}
      ${input('Days','days',daysOf(t),'number','min="1" max="366" required inputmode="numeric"')}</div>
      <fieldset class="tr-covers"><legend>Cover photo</legend>${custom(t)?`<label><input type="radio" name="cover" value="journal" checked>${print(t)}<span>Journal</span></label>`:''}${covers.map(c=>`<label><input type="radio" name="cover" value="${c}" ${!custom(t)&&coverOf(t)===c?'checked':''}>${print({cover:c})}<span>${c}</span></label>`).join('')}</fieldset>
      <div class="tr-pair">${input('Country · optional','country',t.country)}
      ${input('Budget '+currency+' · optional','budget',t.budget||'','number','min="0" step="0.01" inputmode="decimal"')}</div>
      <details><summary>Trip name & friends</summary>
      ${input('Trip name','title',t.title,'text','maxlength="80" placeholder="Optional"')}
      ${input('Friends, separated by commas','companions',t.companions,'text','maxlength="240" placeholder="Maya, Leo"')}</details>
      ${trip?select('Status','status',['Planned','Ongoing','Past'].map(x=>opt(x,x,t.status)).join('')):''}`,trip?'Save trip':'Create trip',trip?()=>confirmDelete():null);
    photos.display(form);
    const coversRow=$('.tr-covers');
    const checked=coversRow.querySelector(':checked')?.parentElement;
    if(checked)coversRow.scrollLeft=checked.offsetLeft-coversRow.offsetLeft-12;
    form.onsubmit=e=>{
      e.preventDefault();
      const d=Object.fromEntries(new FormData(form));
      if(!d.name.trim())return error('Enter a destination.');
      if(memories(t).some(n=>n.day>+d.days))return error('Move later memories inside the new dates first.');
      if(plans.some(p=>p.day>+d.days||p.endDay>+d.days))return error('Move later stops inside the new dates first.');
      if(!Number.isSafeInteger(cents(d.budget)))return error('Enter a valid budget.');
      const next={...t,...d,name:d.name.trim(),place:d.name.trim(),id:t.id||uid(),days:+d.days,
        coverPhoto:d.cover==='journal'?t.coverPhoto:undefined,
        cover:d.cover==='journal'?coverOf(t):d.cover||coverOf(t),status:d.status||'Planned',budget:+d.budget};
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
    if('portrait' in d)return portraitEditor(d.portrait);
    if('companions' in d)return friendEditor();
    if('post' in d)return writeMemory(d.post?findMemory(d.post):null,+d.day);
    if('viewPhoto' in d)return lightbox(findMemory(d.viewPhoto),+d.index);
    if('idea' in d)return tripEditor(ideas[+d.idea]);
    if('favourite' in d)return commit(()=>{
      db.trips=db.trips.map(t=>t.id===d.favourite?{...t,favourite:!t.favourite}:t);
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
