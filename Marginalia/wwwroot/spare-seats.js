// A public board. No notebook, account names, email addresses or trip data.
(()=>{
'use strict';
const cities={hyderabad:'Hyderabad',bengaluru:'Bengaluru'};
const languages=['Telugu','Hindi','English','Kannada','Tamil','Malayalam','Other'];
const formats=['2D','3D','IMAX','4DX','Dolby Cinema','Other'];
const day=86400000;
const ist=x=>new Date(+new Date(x)+19800000).toISOString().slice(0,10);
const time=(x,options)=>new Date(x).toLocaleString('en-IN',{...options,timeZone:'Asia/Kolkata'});
const clock=x=>time(x,{hour:'numeric',minute:'2-digit',hour12:true});
const when=x=>ist(x)===ist(Date.now())?'Today':ist(x)===ist(Date.now()+day)?'Tomorrow':time(x,{weekday:'short',month:'short',day:'numeric'});
const rupees=n=>'₹'+Number(n).toLocaleString('en-IN');
const price=n=>n==null?'Ask seller':n===0?'Free':rupees(n);
const ago=x=>{const m=Math.max(0,Math.floor((Date.now()-Date.parse(x))/60000));return m<1?'Just now':m<60?m+'m ago':m<1440?Math.floor(m/60)+'h ago':Math.floor(m/1440)+'d ago'};
const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const pin=icon('M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0');
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
// Two amber seats under a fan of projector light.
const cinema=`<svg class="ss-art" viewBox="0 0 332 170" aria-hidden="true">
<defs>
 <linearGradient id="ss-night" x2=".7" y2="1"><stop stop-color="#212335"/><stop offset="1" stop-color="#4c2534"/></linearGradient>
 <linearGradient id="ss-glow" x2="0" y2="1"><stop stop-color="#fff9cb"/><stop offset="1" stop-color="#f39451"/></linearGradient>
 <linearGradient id="ss-shade"><stop stop-color="#212335"/><stop offset="1" stop-color="#212335" stop-opacity="0"/></linearGradient>
 <path id="ss-seat" d="M0 24V6Q0 0 6 0H25Q31 0 31 6V24M2 24v-8h-5v8m32 0v-8h5v8" stroke="#241d2d" stroke-width="1.7"/>
</defs>
<path fill="url(#ss-night)" d="M0 0h332v170H0z"/>
<path d="M56 0h276v170H56z" fill="#592b3b"/>
${repeat(16,i=>`<path fill="${i%3?'#772f3c':'#a4413f'}" d="M${60+i*18} 0h10l-5 105h-9Z"/>`)}
<path fill="#301e2f" d="M99 13Q196 6 293 13v83H99z"/>
<path fill="url(#ss-glow)" d="M107 20Q196 14 285 20v68Q196 81 107 88Z"/>
<circle cx="209" cy="53" r="20" fill="#fff5c7"/>
<path fill="#d8774d" d="M107 74l32-30 28 23 12-8 13 10 46-36 47 36v19q-89-7-178 0Z"/>
<path fill="#81404a" d="M107 71l28-7 39 10 16-5 32 4 43-20 20 6v29q-89-7-178 0Z"/>
<path fill="#fff3bb" opacity=".16" d="M95 18 332 4V87L95 23Z"/>
<path fill="#1f1c2d" d="M0 87Q190 80 332 90v80H0z"/>
${repeat(3,row=>`<g transform="translate(${row===1?-4:14} ${90+row*25}) scale(${.9+row*.1})">${repeat(11,i=>`<use href="#ss-seat" x="${i*38}" fill="${row===1&&[5,6].includes(i)?'#ffb54b':['#ae4941','#87343c','#5b283c'][row]}"/><path d="M${4+i*38} 6q0-3 4-3h15" stroke="#ffca91" opacity=".42"/>`)}</g>`)}
<path fill="url(#ss-shade)" d="M0 0h125v170H0z"/>
<path stroke="#ffdfa0" stroke-width="2" d="M193 106l-3-5m14 3v-7m11 9 3-6"/>
</svg>`;
window.mountSeats=({main,esc,toast,api,city,listing,openPersonal})=>{
  try{if(!Object.hasOwn(cities,city))city=localStorage.getItem('gs.seatCity')}catch{}
  if(!Object.hasOwn(cities,city))city='hyderabad';
  const root=document.createElement('section');
  root.className='ss';
  main.replaceChildren(root);
  const q=s=>root.querySelector(s);
  const options=(values,current)=>values.map(v=>`<option ${v===current?'selected':''}>${esc(v)}</option>`).join('');
  root.innerHTML=`<header class="ss-hero">${cinema}<h1>Spare Seats</h1>
    <p>Plans change. Seats open.</p><button data-add>＋ List tickets</button></header>
    <div class="ss-tools"><div class="ss-city">${pin}<select aria-label="City">${Object.entries(cities).map(([k,v])=>`<option value="${k}" ${city===k?'selected':''}>${v}</option>`).join('')}</select></div>
    <button data-filter>${icon('M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z')}<span>Filters</span></button></div>
    <nav aria-label="Browse seats">${['Movies','Theatres','Tonight'].map((s,i)=>`<button aria-pressed="${!i}">${s}</button>`).join('')}</nav>
    <div class="ss-info"><span role="status"></span><button data-reload aria-label="Refresh listings">${icon('M20 11a8 8 0 1 0-2 7M20 4v7h-7')}</button></div>
    <div class="ss-list"></div>`;
  const sheet=document.createElement('dialog');
  sheet.className='tr-sheet ss-sheet';
  sheet.setAttribute('aria-labelledby','ss-heading');
  document.body.append(sheet);
  const list=q('.ss-list'),info=q('[role=status]');
  let rows=[],mode='Movies',filters={},updated,loading=false,failure='',active=true,opened;
  function modal(title,html){
    sheet.innerHTML=`<header><h2 id="ss-heading">${esc(title)}</h2><button aria-label="Close"></button></header>${html}<p role="alert"></p>`;
    sheet.querySelector('header button').onclick=()=>sheet.close();
    if(!sheet.open)sheet.showModal();
    sheet.scrollTop=0;
  }
  function paint(){
    const count=Object.values(filters).filter(Boolean).length;
    q('[data-filter] span').textContent=count?'Filters · '+count:'Filters';
    const now=Date.now();
    rows=rows.filter(r=>Date.parse(r.show)>now&&(r.source!=='Reddit'||(now-Date.parse(r.checked)<1200000&&now-Date.parse(r.posted)<4*day)));
    if(opened){
      const latest=rows.find(r=>r.id===opened.id);
      if(!latest||['price','original','qty','show','handle','movie','theatre','path'].some(k=>latest[k]!==opened[k])){
        sheet.close();toast('This listing has changed. Check the latest offers.');
      }
    }
    const available=rows.filter(r=>{
      const d=ist(r.show);
      if(mode==='Tonight'&&(d!==ist(now)||Date.parse(r.show)<Date.parse(d+'T17:00+05:30')))return false;
      const {search,date,language,format,source,qty,max,scope}=filters;
      return (!search||(r.movie+' '+r.theatre).toLowerCase().includes(search.toLowerCase()))&&
        (!date||date===d)&&(!language||language===r.language)&&(!format||format===r.format)&&
        (!source||source===r.source)&&(!qty||r.qty>=Number(qty))&&(!max||(r.price!=null&&r.price<=Number(max)))&&
        (!scope||(scope==='Free'?r.price===0:scope==='My listings'?r.mine:Date.parse(r.show)-now<=10800000));
    });
    info.textContent=failure?'Listings unavailable':!updated?'Checking listings…':
      `${available.length} offer${available.length===1?'':'s'} · Updated ${ago(updated).toLowerCase()}`;
    if(!available.length){
      const message=failure||(!updated?'Looking for tickets…':count?'No matching tickets':mode==='Tonight'?'No shows after 5 pm tonight':'No open seats in '+cities[city]+' yet');
      list.innerHTML=`<div class="ss-empty"><h2>${esc(message)}</h2>${failure?'<button data-reload>Try again</button>':!updated?'':count?'<button data-reset>Clear filters</button>':mode==='Tonight'?'<button data-all>All movies</button>':'<p>Have a spare ticket? List it for someone nearby.</p>'}</div>`;
      return;
    }
    const groups=new Map();
    for(const r of available){
      const title=mode==='Movies'?r.movie:mode==='Theatres'?r.theatre:'Tonight in '+cities[city];
      const k=title.toLowerCase();
      if(!groups.has(k))groups.set(k,{title,items:[]});
      groups.get(k).items.push(r);
    }
    list.innerHTML=[...groups.values()].map(({title,items})=>`<section><h2>${esc(title)}<small>${items.length} offer${items.length>1?'s':''}</small></h2>${items.map(r=>{
      const left=Date.parse(r.show)-now;
      const sub=mode==='Theatres'?r.movie:mode==='Movies'?r.theatre:r.movie+' · '+r.theatre;
      return `<button class="ss-ticket" data-item="${esc(r.id)}">
        <span class="ss-time">${esc(when(r.show))}<b>${esc(clock(r.show))}</b>${left<=10800000?'<em>Last call</em>':''}</span>
        <span><strong>${esc(sub)}</strong><small>${esc([r.language,r.format,r.qty+(r.qty===1?' seat':' seats')].filter(Boolean).join(' · '))}</small>
        <small>${r.mine?'Your listing':esc(r.source)} · ${ago(r.posted)}</small></span>
        <span class="ss-price">${r.price!=null&&r.original>r.price?`<s>${rupees(r.original)}</s>`:''}<b>${price(r.price)}</b>${r.price?'each':''}</span></button>`;
    }).join('')}</section>`).join('');
  }
  async function reload(){
    if(loading||!active)return;
    loading=true;
    q('[data-reload]').disabled=true;
    try{
      if(!api||!navigator.onLine)throw Error();
      const fresh=await api.call('browse',city);
      if(!Array.isArray(fresh)||!navigator.onLine)throw Error();
      rows=fresh;
      failure='';
      updated=new Date().toISOString();
    }catch{
      rows=[];
      failure=!navigator.onLine?'Go online to see live offers':!api?'This preview has no listing service':'Couldn’t refresh tickets. Try again shortly.';
    }finally{loading=false}
    if(!active)return;
    q('[data-reload]').disabled=false;
    paint();
    if(listing==='new'&&!openPersonal){
      listing=null;
      publish();
    }else if(listing&&!failure){
      const item=rows.find(r=>r.id===listing);
      listing=null;
      if(item)detail(item);
      else toast('This offer is no longer listed.');
    }
  }
  function filter(){
    const pick=(key,title,values)=>`<label>${title}<select name="${key}"><option value="">Any</option>${options(values,filters[key])}</select></label>`;
    modal('Find tickets',`<form>
      <label>Movie or theatre<input name="search" type="search" value="${esc(filters.search)}"></label>
      <div class="tr-pair"><label>Show date · IST<input name="date" type="date" min="${ist(Date.now())}" value="${esc(filters.date)}"></label>
      ${pick('scope','Show me',['Last call · next 3h','Free',...(api?.signedIn?['My listings']:[])])}</div>
      <div class="tr-pair">${pick('language','Language',languages)}${pick('format','Format',formats)}</div>
      <div class="tr-pair"><label>Minimum seats<input type="number" name="qty" min="1" max="20" value="${esc(filters.qty)}"></label>
      <label>Max ₹ per ticket<input type="number" name="max" min="0" value="${esc(filters.max)}"></label></div>
      ${pick('source','Listed on',['Community','Reddit'])}
      <button class="tr-primary">Show offers</button><button type="button" class="tr-cancel">Clear filters</button></form>`);
    sheet.querySelector('.tr-cancel').onclick=()=>{filters={};sheet.close();paint()};
    sheet.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      filters=Object.fromEntries(new FormData(e.currentTarget));
      filters.search=filters.search.trim();
      if(filters.date&&filters.date!==ist(Date.now())||filters.scope==='My listings')setMode('Movies');
      sheet.close();paint();
    };
  }
  function signIn(){
    if(api?.signedIn)return true;
    sheet.close();
    if(openPersonal)openPersonal(city,opened?.id);
    else if(api)document.querySelector('#gs-account').click();
    else toast('Publishing needs a connected account.');
    return false;
  }
  const error=message=>sheet.querySelector('[role=alert]').textContent=message;
  async function submit(action,payload,message){
    if(sheet.inert)return;
    sheet.inert=true;
    try{
      const result=await api.call(action,city,payload);
      if(!active)return;
      if(result.error)return error(result.error);
      sheet.close();
      toast(message);
      if(action==='publish'){filters={};setMode('Movies')}
      await reload();
    }catch{error('Couldn’t save. Check your connection and details, then try again.')}
    finally{sheet.inert=false}
  }
  function publish(){
    if(!signIn())return;
    modal('List tickets in '+cities[city],`<form>
      <label>Movie<input name="movie" maxlength="80" required></label>
      <label>Theatre and area<input name="theatre" maxlength="100" required></label>
      <div class="tr-pair"><label>Language<select name="language">${options(languages,city==='hyderabad'?'Telugu':'Kannada')}</select></label>
      <label>Format<select name="format">${options(formats)}</select></label></div>
      <div class="tr-pair"><label>Show date<input type="date" name="date" min="${ist(Date.now())}" max="${ist(Date.now()+31*day)}" required></label>
      <label>Time · IST<input type="time" name="time" required></label></div>
      <label>Number of seats<input type="number" min="1" max="20" value="2" name="qty" required></label>
      <div class="tr-pair"><label>Face value · ₹ each<input type="number" name="original" min="0" max="50000" required></label>
      <label>Asking · ₹ each<input type="number" name="price" min="0" max="50000" placeholder="0 for free" required></label></div>
      <label>Your public Reddit username<input name="handle" pattern="[a-zA-Z0-9_\-]{3,20}" placeholder="Without u/" required></label>
      <small>These details and your Reddit handle will be public. List only transferable tickets at face value or less. Leave out phone numbers, seat codes and payment details.</small>
      <button class="tr-primary">Publish listing</button></form>`);
    sheet.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const data=Object.fromEntries(new FormData(e.currentTarget));
      data.show=data.date+'T'+data.time;
      if(Date.parse(data.show+':00+05:30')<=Date.now())return error('Choose a future showtime.');
      if(+data.price>+data.original)return error('The asking price must be at or below face value.');
      if(!data.movie.trim()||!data.theatre.trim()||/https?[:/]|www\.|@|[0-9]{9}/i.test(data.movie+data.theatre))return error('Use just the movie and theatre names.');
      submit('publish',data,'Listed on Spare Seats');
    };
  }
  function detail(r){
    opened=r;
    const reddit=r.source==='Reddit';
    const url=reddit?'https://www.reddit.com'+r.path:'https://www.reddit.com/user/'+encodeURIComponent(r.handle)+'/';
    const channel=reddit?'r/'+r.path.split('/')[2]:'Community · unverified contact';
    const total=r.price==null?'Ask seller':price(r.price*r.qty);
    modal(r.movie,`<h3>${esc(r.theatre)}, ${cities[city]}</h3>
      <a class="gs-link" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(r.theatre+', '+cities[city])}">Theatre on Google Maps ↗</a>
      <p>${esc([when(r.show),clock(r.show)+' IST',r.language,r.format].filter(Boolean).join(' · '))}</p>
      <dl><dt>Seats</dt><dd>${r.qty}</dd>${r.original!=null?`<dt>Face value each</dt><dd>${price(r.original)}</dd>`:''}
      <dt>Asking each</dt><dd>${price(r.price)}</dd><dt>Total</dt><dd>${total}</dd>${r.price!=null&&r.original>r.price?`<dt>Below face value</dt><dd>${rupees((r.original-r.price)*r.qty)}</dd>`:''}</dl>
      <p>u/${esc(r.handle)} · ${ago(r.posted)}</p><small>${esc(channel)}</small>
      <p>Availability and seller identity are unverified. Confirm transfer rules with the cinema. Avoid advance payments.</p>
      ${r.mine?'<button class="tr-primary" data-sold>Mark as sold</button><button data-remove>Remove</button>':
         `<a class="tr-primary" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${reddit?'Open post':'View seller'} on Reddit ↗</a>`}
      <footer><button data-share>Share offer</button>${r.mine?'':'<button data-report>Report listing</button>'}</footer>`);
    sheet.querySelector('[data-share]').onclick=async()=>{
      const url=new URL('seats.html#/seats/'+city+'/'+r.id,location.href).href;
      try{
        if(navigator.share)await navigator.share({title:r.movie,url});
        else{await navigator.clipboard.writeText(url);sheet.querySelector('[data-share]').textContent='Link copied'}
      }catch(e){if(e.name!=='AbortError')error(url)}
    };
    if(r.mine){
      for(const action of ['sold','removed']){
        const button=sheet.querySelector(action==='sold'?'[data-sold]':'[data-remove]');
        button.onclick=async()=>{
          if(await window.summerConfirm(button.textContent+'?', 'This offer will leave the public board.',button.textContent))
            submit(action,{id:r.id},'Listing closed');
        };
      }
    }else{
      sheet.querySelector('[data-report]').onclick=()=>{
        if(!signIn())return;
        modal('Report listing',`<form><label>Reason<select name="reason"><option value="sold">Already sold</option><option value="misleading">Wrong details</option><option value="unsafe">Unsafe or suspicious</option></select></label><button class="tr-primary">Send report</button></form>`);
        sheet.querySelector('form').onsubmit=e=>{
          e.preventDefault();submit('report',{id:r.id,reason:e.currentTarget.elements.reason.value},'Report received');
        };
      };
    }
  }
  sheet.onclose=()=>{
    if(opened&&location.hash==='#/seats/'+city+'/'+opened.id)history.replaceState(null,'','#/seats/'+city);
    opened=null;
  };
  function setMode(next){
    mode=next;
    root.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===mode));
    if(mode==='Tonight')delete filters.date;
    paint();
  }
  q('select').onchange=e=>{
    try{localStorage.setItem('gs.seatCity',e.target.value)}catch{}
    location.hash='#/seats/'+e.target.value;
  };
  q('[data-add]').onclick=publish;
  q('[data-filter]').onclick=filter;
  root.onclick=e=>{
    const button=e.target.closest('button');
    if(!button)return;
    if(button.matches('nav button'))setMode(button.textContent);
    if(button.matches('[data-all]'))setMode('Movies');
    if(button.matches('[data-reload]'))reload();
    if(button.matches('[data-reset]')){filters={};paint()}
    if(button.dataset.item)detail(rows.find(r=>r.id===button.dataset.item));
  };
  const refresh=()=>{if(!document.hidden&&(!sheet.open||opened))reload();else paint()};
  const offline=()=>{rows=[];failure='Go online to see live offers';paint()};
  const timer=setInterval(refresh,60000);
  addEventListener('offline',offline);
  addEventListener('online',refresh);
  document.addEventListener('visibilitychange',refresh);
  paint();reload();
  return ()=>{
    active=false;
    clearInterval(timer);
    removeEventListener('offline',offline);
    removeEventListener('online',refresh);
    document.removeEventListener('visibilitychange',refresh);
    sheet.onclose=null;
    sheet.close();sheet.remove();
  };
};
})();
