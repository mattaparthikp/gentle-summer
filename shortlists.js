// The two private shortlists share filing, search and priority. No catalogue requests on open.
window.shortlists=(()=>{
'use strict';
const key=s=>String(s??'').trim().replace(/\s+/g,' ').toLowerCase();
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const cat=`<path fill="#192f32" d="M169 165q-7-9 1-22l4-8-2-6 1-11 7 7q4-1 7 0l7-6-1 13-4 6q15 16 6 28Z"/>
 <path d="M193 163q27 7 20-9t5-19" fill="none" stroke="#192f32" stroke-width="5"/>
 <path d="M173 138l8 2m-9 2-3 9" stroke="#ffe6ac" fill="none"/>`;
const screen=`<svg viewBox="0 0 240 180" class="sl-art" aria-hidden="true">
 <defs>
  <linearGradient id="sl-dusk" x2="0" y2="1"><stop stop-color="#485d80"/><stop offset=".6" stop-color="#df8883"/><stop offset="1" stop-color="#ffc776"/></linearGradient>
  <clipPath id="sl-screen"><path d="M60 84Q62 77 106 77T150 84Q154 105 150 125Q149 132 106 132T60 125Q56 105 60 84"/></clipPath>
 </defs>
 <path fill="#243d49" d="M233 150V0H129Q89 30 102 150"/>
 <path fill="url(#sl-dusk)" d="M218 0v142H109V55Q109 1 165 0"/>
 <circle cx="182" cy="49" r="22" fill="#ffda91"/>
 <path d="M114 54h34m-20-4h26m10 10h52m-29 4h18" stroke="#ffd49d" stroke-width="2"/>
 <path d="M118 89l19-16 15 2 18-11 13 8 20-17 15 5v70H118" fill="#946570"/>
 <path d="M131 135V91h22V78h14V68h11V91h16V70h11v-8h13v77" fill="#394352"/>
 <path d="M204 69V40m-10 6 17-5m-10 12 9-3" stroke="#394352" stroke-width="2"/>
 <path d="M171 75v4m29-1v3m10-4v4m-8 8v6m-29-5v4" stroke="#ffd486" stroke-width="4"/>
 <g fill="#ffebc1">${[[40,40],[57,20],[99,33],[128,34],[154,15],[194,20],[211,11],[21,106],[37,78],[145,46]].map(([x,y],i)=>`<path transform="translate(${x} ${y}) scale(${i%3?.44:1})" d="M0-5Q1 0 4 0Q1 0 0 5Q-1 0-4 0Q-1 0 0-5"/>`).join('')}</g>
 <path d="M215 0q-21 59 2 102l-18 49h41V0" fill="#336564"/>
 <path d="M224 0q-19 70 0 102l-15 52h18l2-52q-10-39 4-102" fill="#244a4e"/>
 <path d="M213 98l27-4" stroke="#eda759" stroke-width="5"/>
 <path d="M0 150h240v30H0" fill="#bf7149"/><path d="M0 157h240v23H0" fill="#713f34"/>
 <path d="M0 162h240m-185 2v16m130-16v16" stroke="#382f32" stroke-width="1.8"/>
 <ellipse cx="119" cy="152" rx="112" ry="5" fill="#412f31" opacity=".65"/>
 <path d="M107 74 79 26m28 48 38-51" stroke="#ffdb9d" stroke-width="2"/>
 <circle fill="#ffc688" cx="79" cy="26" r="3"/><circle fill="#ffc688" cx="145" cy="23" r="3"/>
 <path fill="#213439" d="M66 138h13l-6 14h-9Zm88 0h-13l6 14h9Z"/>
 <rect x="50" y="66" width="141" height="79" rx="11" fill="#9f4c35" stroke="#1b3030" stroke-width="2"/>
 <rect x="45" y="66" width="139" height="79" rx="10" fill="#eb8853" stroke="#1b3030" stroke-width="2"/>
 <rect x="52" y="72" width="106" height="66" rx="11" fill="#233d3e"/>
 <g clip-path="url(#sl-screen)">
  <path fill="#fbe3a9" d="M50 76h106v60H50z"/>
  <circle cx="119" cy="99" r="14" fill="#ee8251"/>
  <path d="M50 106h112v30H50" fill="#7db2a2"/>
  <path d="M109 107h19m-16 4h23m-23 4h11m-5 4h11m-18 5h6m-42-28h16m-12-4h19" stroke="#ffefc7" stroke-width="2"/>
  <path d="M57 101q15-11 25-2t18 7H57Zm77 6 20-13v14Z" fill="#44726b"/>
  <path fill="#215050" d="M83 115h24l-5 4H88Zm11-23v21H83Z"/><path fill="#fff9dc" d="M96 99v14h10Z"/>
  <path d="M54 128q22-11 48 0t53-8v14H54" fill="#335c59"/>
  <path d="M130 91q4-4 7 0 2-6 7-5" stroke="#244443" fill="none"/>
 </g>
 <g stroke="#253635" stroke-width="2"><circle cx="171" cy="84" r="7" fill="#ffdfa0"/><circle cx="171" cy="103" r="7" fill="#ffdfa0"/><path d="m169 87 4-6m-5 20 6 4M165 117h11m-11 4h11m-11 4h11m-11 4h11"/></g>
 <path d="M19 150l-4-23h25l-3 23" fill="#eeb56f" stroke="#223638" stroke-width="2"/>
 <path d="M27 127q-1-23-17-24 0 17 17 24-7-24 7-33 7 12-7 33 1-17 16-16-2 12-16 16" fill="#83ac8b"/>
 <path d="M13 132h29" stroke="#fff0bd" stroke-width="3"/>
 <g transform="translate(2 6)">${cat}</g>
 </svg>`;
const cafe=`<svg class="sl-art" viewBox="0 0 240 180" aria-hidden="true">
 <circle cx="66" cy="66" r="41" fill="#ffc979"/>
 <path d="M4 76h55m-37-6h47M16 103h72" stroke="#fff1cc" stroke-width="3"/>
 <path d="M24 31q8-2 13 6 4-10 14-9M60 22q5 0 8 5 3-7 10-7" fill="none" stroke="#314f46" stroke-width="2"/>
 <path fill="#bdc7a1" d="M0 153v-32h24V91h10V79h22v16h21v-9h22v67"/>
 <path fill="#81a189" d="M16 153v-42h13v-7h18v20h14V99h32v54"/>
 <path fill="#eda670" d="M72 0h168v158H72Z"/>
 <path fill="#ffd59c" d="M86 0h154v158H86Z"/>
 <path fill="#b56f4b" d="M83 48h157v33L86 55Z"/>
 <path fill="#314f46" d="M94 151V88a22 22 0 0 1 44 0v63Zm57-16V65h89v70Z"/>
 <path fill="#f9c581" d="M99 90a17 17 0 0 1 34 0v27H99Zm57-20h84v59h-84Z"/>
 <path d="M158 71h82v51h-82z" fill="#c37e54"/>
 <path d="M158 71h34l-34 38zm29 50 47-51h-21l-47 51z" fill="#eba968"/>
 <g stroke="#354d45" stroke-width="3"><path d="M99 92h35m-18-21v46m63-52v64m33-64v64M105 126h22v17h-22Z" fill="none"/></g>
 <path d="M146 131h94M70 150h77" stroke="#91593b" stroke-width="6"/>
 <path d="M113 69v16m82-15v14m32-14v14" stroke="#674f36"/>
 ${[195,227].map(x=>`<circle fill="#fff6bf" cx="${x}" cy="88" r="6"/><path fill="#304d42" d="M${x-10} 87q10-20 20 0Z"/>`).join('')}
 <path fill="#844b35" d="M83 11H240v44H60Z"/>
 ${times(10,i=>`<path fill="${i%2?'#fff0cb':'#da5934'}" d="M${84+i*16} 14h16l${-21+i*3} 28h-19Z"/><path fill="${i%2?'#edca98':'#ad4228'}" d="M${60+i*19} 42h19v6a9.5 9 0 0 1-19 0Z"/>`)}
 <path d="M82 12h158" stroke="#204439" stroke-width="5"/>
 <path fill="#d39968" d="M0 154h240v26H0Z"/><path d="M7 163h87m21 10h51m33-13h41" stroke="#eebe85" stroke-width="3"/>
 <path d="M85 24H49v21m9-17L80 47" stroke="#25493f" stroke-width="3"/>
 <path d="M34 40h30v35H34z" stroke="#25493f" fill="#fff3d4" stroke-width="2"/>
 <path d="M40 56q9-14 18 0M39 59h20m-10-10v-2" stroke="#c6552a" stroke-width="2" fill="none"/>
 <ellipse cx="160" cy="171" rx="79" ry="5" fill="#834c37" opacity=".45"/>
 <g stroke="#22483c" stroke-width="3" fill="none"><path d="m130 170 5-48q1-8-9-8h-14q-8 0-6 10l7 46m-3-26h36l4 26m-42-49h26m-25 7h24M184 170l-5-48q-1-8 9-8h14q8 0 6 10l-7 46m3-26h-36l-4 26m42-49h-26m25 7h-24"/></g>
 <path d="M158 130v39m-13 2h26" stroke="#25433c" stroke-width="5"/>
 <path d="M125 131h64l-3 16-9-1-8 4-16-3-16 4-14-5Z" fill="#fff2d2"/>
 <path d="M125 143h60m-53-12v16m12-15v16m13-16v14m12-15v16m12-15v13" stroke="#de7852" opacity=".8" stroke-width="3"/>
 <path d="M122 130h70" stroke="#794c37" stroke-width="4"/>
 <path d="M162 127q1-16-4-22m4 14 5-10" fill="none" stroke="#385541" stroke-width="2"/>
 <circle cx="156" cy="104" r="4" fill="#f36b43"/><circle cx="168" cy="108" r="4" fill="#fff7bf"/>
 <path fill="#2c6052" d="M156 116h12l-2 12h-8Z"/>
 <path d="M136 121h11l-2 7h-7Z" fill="#fff8d6"/>
 <path fill="#284f42" d="M47 156Q5 123 34 115q5-16 17-7 15-4 11 17 18-3 8 16t-23 15"/>
 <path fill="#51846b" d="M45 142q-8-25-23-22-1 22 23 22 19-16 9-28-13 8-9 28"/>
 <path d="M30 140h38l-6 27H36Z" fill="#c96238"/><path d="M28 141h42" stroke="#f69257" stroke-width="7"/>
</svg>`;

const series=x=>['anime','tv','series'].includes(x.kind);
const anime=x=>['anime','animovie'].includes(x.kind);
const title=x=>x.title||x.name||'Untitled';
const rank=x=>[1,2,3].includes(x.priority)?x.priority:x.aud===1?1:x.aud===-1?3:2;
const join=parts=>parts.filter(Boolean).join(' · ');
const languages=['English','Hindi','Telugu','Tamil','Malayalam','Kannada','Japanese','Korean','Bengali','Marathi','Spanish','French','Mandarin'];
const providers=['Netflix','Prime Video','JioHotstar','Sony LIV','ZEE5','Aha','Crunchyroll','Apple TV','YouTube','MUBI'];
function validate(data){
  const ids=new Set();
  for(const x of data.placesToEat){
    if(typeof x?.id!=='string'||!x.id||ids.has(x.id)||![x.title,x.city].every(v=>typeof v==='string'&&v.trim())||
      [x.area,x.dish,x.cuisine,x.source,x.memo].some(v=>v!=null&&typeof v!=='string'))throw Error('Invalid saved restaurant');
    ids.add(x.id);
  }
  for(const x of [...data.watchlist,...data.watched]){
    if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Invalid watch entry');
  }
}
const artTiles=[
 ['#173d46','#487a71','#ffc079','M0 35 9 28 17 32 27 21 52 39V66H0Z','M0 39q22 0 52 12v15H0Z'],
 ['#c35c43','#f1aa71','#ffe3a2','M0 39Q16 20 29 31T52 33V66H0Z','M0 56Q29 48 52 34V66H0Z'],
 ['#373149','#7e7195','#ebb192','M0 45V20h8v12h7v-5h10v9h5V22h7v-6h5v22h10v28H0Z','M0 35h8v7h13v7h8v-5h10v-8h13v30H0Z'],
 ['#619d98','#b6c9a6','#ffe7aa','M0 24 15 36 24 31 35 40 52 27V66H0Z','M0 29 18 45 29 40 37 47 52 35V66H0Z']
];
function tile(x,food){
  let h=0;
  for(const c of title(x))h=(Math.imul(h,31)+c.codePointAt(0))>>>0;
  const [sky,far,sun,a,b]=artTiles[h%4];
  return `<svg viewBox="0 0 52 66" class="sl-tile" aria-hidden="true">
    <rect width="52" height="66" fill="${sky}"/>
    ${food?`<path fill="${far}" d="M0 41h52v25H0Z"/>
    <g fill="none" stroke="${sun}" stroke-width="1.6">
    <path d="M9 33a17 16 0 0 0 34 0Zm10 18h14M7 33h38"/>
    <path d="M14 39h24m-20 4h16m-15-15q-4-4 0-8t0-8m7 16q-4-4 0-8t0-8m7 16q-4-4 0-8t0-8"/>
    </g>`:`<circle cx="${14+h%24}" cy="20" r="10" fill="${sun}"/>
    <path d="${a}" fill="${far}"/><path d="${b}" fill="#193942"/>
    <path d="M8 11h6m23 3h8M13 54h26m-18 4h10" stroke="#fff3d2" opacity=".8" stroke-width="1.3"/>`}</svg>`;
}
function mount({db,main,esc,uid,save,toast,today},food,initial){
  const root=document.createElement('section');
  root.className='sl fade'+(food?' sl-food':'');
  main.replaceChildren(root);
  const q=s=>root.querySelector(s);
  const priorities=['',food?'Must try':'Must see','Soon','Someday'];
  const views=food?['To try','Tried']:['To watch','Watching','Watched'];
  const formats=['All','Movies','Series','Anime'];
  const groupNames=food?{city:'City',cuisine:'Cuisine',priority:'Priority'}:{language:'Language',priority:'Priority',ott:'OTT'};
  const base=food?'city':'language';
  const first=food?'placesToEat':'watchlist';
  let current=initial==='watched'?2:0,format=({movie:1,tv:2,anime:3,animovie:3})[initial]||0;
  let group=base,filter='',matches=[],shown=18;
  const queue=()=>food?db.placesToEat:db.watchlist;
  const visits=new Map(db.txns.filter(t=>t.meal?.placeId).map(t=>[t.meal.placeId,t]));
  const state=x=>food?Number(!!x.tried||visits.has(x.id)):x.started||x.episode>0?1:0;
  const source=()=>!food&&current===2?'watched':first;
  const groupOf=(x,g=group)=>String(g==='priority'?priorities[rank(x)]:x[g]||({language:'Language unknown',ott:'Where to watch?',cuisine:'Other cuisines'})[g]||'Other');
  const languageOrCity=x=>food?x.city:x.language;
  const details=x=>food?join([x.area,group!=='city'&&x.city,x.cuisine]):
    join([anime(x)?series(x)?'Anime series':'Anime film':series(x)?'Series':'Movie',group!=='language'&&x.language,x.year,group!=='ott'&&x.ott]);
  const action=(id,label,style='')=>`<button type="button" data-sl="${id}" class="${style}">${label}</button>`;
  const opts=(values,chosen)=>values.map(([v,label])=>`<option value="${esc(v)}" ${chosen===v?'selected':''}>${esc(label)}</option>`).join('');
  const hero=food?'Places to eat':'Watchlist';
  root.innerHTML=`<header class="sl-hero">${food?cafe:screen}
    <div><h1>${hero}</h1><p></p>${action('new',food?'＋ Add place':'＋ Add title')}</div></header>
    <nav aria-label="${hero} progress"></nav>
    <section class="sl-tools">
      <div class="sl-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>
      <input type="search" aria-label="Search ${hero}" placeholder="${food?'Name, area or dish':'Title, OTT or friend'}"></div>
      <select aria-label="Filter by ${base}" data-filter></select>
    </section>
    <div class="sl-browse"><div>${food?'':formats.map((name,i)=>action('format'+i,name)).join('')}</div>
    ${action('pick','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3"/></svg>Pick one')}</div>
    <div class="sl-order"><small aria-live="polite"></small><label>Group by<select aria-label="Group by" data-group>${opts(Object.entries(groupNames),group)}</select></label></div>
    <div class="sl-results"></div>
    <dialog class="tr-sheet sl-sheet" aria-labelledby="sl-title"></dialog>`;
  const dialog=q('dialog'),search=q('[type=search]'),by=q('[data-group]'),facet=q('[data-filter]');
  function render(){
    const count=queue().filter(x=>!state(x)).length;
    const cities=new Set(queue().filter(x=>!state(x)).map(x=>key(x.city))).size;
    q('.sl-hero p').textContent=count?food?count+' to try in '+cities+(cities===1?' city':' cities'):count+' on your list':food?'Save a tip for later.':'For your next night in.';
    q('nav').innerHTML=views.map((v,i)=>action('view'+i,v+' <span>'+ (food?queue().filter(x=>state(x)===i).length:i===2?db.watched.length:queue().filter(x=>state(x)===i).length)+'</span>')).join('');
    q('[data-sl=view'+current+']').setAttribute('aria-current','page');
    const list=food?queue():[...queue(),...db.watched];
    const facets=new Map(list.filter(languageOrCity).map(x=>[key(languageOrCity(x)),languageOrCity(x)]));
    if(!facets.has(filter))filter='';
    facet.innerHTML=opts([['',food?'All cities':'All languages'],...[...facets].sort((a,b)=>a[0].localeCompare(b[0]))],filter);
    q('.sl-tools').hidden=!list.length;
    q('.sl-browse').hidden=!list.length;
    results();
  }
  function results(){
    const query=key(search.value);
    const list=db[source()].filter(x=>current===2||state(x)===current);
    const done=current===views.length-1;
    const found=list.filter(x=>(!filter||filter===key(languageOrCity(x)))&&
      (!format||[false,!series(x),series(x),anime(x)][format])&&
      key(join([title(x),x.year,x.ott,x.memo,x.language,x.source,x.city,x.area,x.dish,x.cuisine,x.booking?.cinema])).includes(query));
    found.sort((a,b)=>(done?0:rank(a)-rank(b))||(b.watchedAt||b.added||0)-(a.watchedAt||a.added||0));
    const groups=new Map();
    for(const x of found){
      const g=key(groupOf(x));
      if(!groups.has(g))groups.set(g,[]);
      groups.get(g).push(x);
    }
    const ordered=[...groups.values()];
    if(group!=='priority')ordered.sort((a,b)=>groupOf(a[0]).localeCompare(groupOf(b[0])));
    else ordered.sort((a,b)=>rank(a[0])-rank(b[0]));
    matches=ordered.flat();
    q('.sl-order').hidden=!matches.length;
    q('.sl-order small').textContent=matches.length+(food?(matches.length===1?' place':' places'):(matches.length===1?' title':' titles'));
    q('[data-sl=pick]').hidden=done||!matches.length;
    for(const b of root.querySelectorAll('[data-sl^=format]'))b.setAttribute('aria-pressed',b.dataset.sl==='format'+format);
    let offset=0;
    q('.sl-results').innerHTML=ordered.map(entries=>{
      if(offset>=shown)return '';
      return `<section><h2>${esc(groupOf(entries[0]))}<small>${entries.length}</small></h2>
        <div class="sl-group">${entries.slice(0,shown-offset).map(x=>row(x,offset++,done)).join('')}</div></section>`;
    }).join('')+(matches.length>shown?action('more','Show more ↓','sl-more'):'')+
      (matches.length?'':`<div class="sl-empty">${query||filter||format?
      'No matches here.'+action('clear','Clear filters'):done?food?'Your visits will appear here.':'Finish a title to keep it here.':
      current?'Start a title to keep your place here.':food?'Save a restaurant and its city. Add the dish you heard about so you know what to order.':'Add a title with just its name. You can fill in the language and streaming service later.'}</div>`);
  }
  function row(x,i,done){
    const progress=series(x)&&x.episode>0?'S'+(x.season||1)+' · E'+x.episode:'';
    const hint=food?x.dish||x.source:join([progress,x.booking?.cinema||x.source]);
    return `<article data-index="${i}">
      <button class="sl-entry" data-sl="edit">${tile(x,food)}<span><b>${esc(title(x))}</b>
        <small>${esc(details(x))}</small>${hint?`<small>${esc(hint)}</small>`:''}</span></button>
      <div class="sl-side">${done?'':action('priority',priorities[rank(x)],'sl-rank rank-'+rank(x))}
      ${food?summerMaps.link([title(x),x.area,x.city].filter(Boolean).join(', '),'Map'):''}
      ${food?(visits.has(x.id)?`<a href="${window.dining.href(visits.get(x.id))}">Receipt ↗</a>`:
        `<a href="#/restaurants/try/${encodeURIComponent(x.id)}">Log meal →</a>`):
        action(done?'restore':current?'finish':'start',done?'Restore':current?'Finished ✓':'Start →')}</div>
    </article>`;
  }
  function reset(){filter='';search.value='';format=0;shown=18}
  search.oninput=()=>{shown=18;results()};
  facet.onchange=()=>{filter=facet.value;shown=18;results()};
  by.onchange=()=>{group=by.value;shown=18;results()};
  function open(name,body){
    dialog.innerHTML=`<header><h2 id="sl-title">${esc(name)}</h2><button aria-label="Close" data-sl="close"></button></header>${body}<p role="alert" hidden></p>`;
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  function error(message){
    if(!dialog.open)return toast(message);
    const el=dialog.querySelector('[role=alert]');
    el.hidden=false;el.textContent=message;el.scrollIntoView({block:'nearest'});
  }
  function write(changes,nextView,message,clear=false){
    const old={};
    for(const k of Object.keys(changes)){old[k]=db[k];db[k]=changes[k]}
    let ok=false;
    try{ok=save()!==false}catch{ok=false}finally{if(!ok)Object.assign(db,old)}
    if(!ok)return error('Could not save. Check device storage and try again.');
    dialog.close();
    if(clear)reset();
    current=nextView;
    render();
    if(message)toast(message);
  }
  const replace=(list,x,y)=>list.map(t=>t===x?y:t);
  function move(x,to,edited=x){
    if(food){
      write({placesToEat:replace(queue(),x,{...edited,tried:to?today():''})},current,to?'Moved to Tried':'Back on your list');
      return;
    }
    const from=source(),dest=to===2?'watched':'watchlist';
    if(dest!==from&&db[dest].some(t=>t.id&&t.id===x.id))return error('This title is already on that list.');
    const next={...edited,started:to===1};
    if(to===2)next.watchedAt=Date.now();
    else delete next.watchedAt;
    if(to===0){next.episode=0;next.season=1}
    const changes=from===dest?{[dest]:replace(db[from],x,next)}:
      {[from]:db[from].filter(t=>t!==x),[dest]:[...db[dest],next]};
    write(changes,current,to===2?'Moved to Watched':to?'Moved to Watching':'Back on your watchlist');
  }

  function editor(x){
    const item=x||{},done=current===views.length-1;
    const input=(name,label,hint='',value=item[name],required=false,max=100)=>`<label>${label}<input name="${name}" value="${esc(value)}" placeholder="${esc(hint)}" maxlength="${max}" ${required?'required':''}></label>`;
    const number=(k,label,min,max,value=item[k])=>`<label>${label}<input name="${k}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${esc(value)}"></label>`;
    const choice=(name,label,preset,value=item[name])=>{
      const known=[...new Set([...preset,...db[source()].map(t=>t[name]).filter(Boolean)])];
      return `<label>${label}<select name="${name}">${opts([['','Not sure yet'],...known.map(k=>[k,k]),['__new','Other…']],value)}</select></label>`;
    };
    const actions=x?food?(visits.has(x.id)?'':action('tried',done?'Move to To try':'Mark as tried')):done?action('restore','Back to watchlist'):
      (current?action('restore','Back to queue'):action('start','Start watching'))+action('finish','Mark watched'):'';
    open(x?'Edit '+(food?'place':'title'):food?'Save a place':'Add to watchlist',`<form autocomplete="off">
      ${input('title',food?'Restaurant':'Title',food?'Name of the place':'Movie or series',x?title(x):'',true,160)}
      ${food?`<div class="tr-pair">${input('city','City','Delhi',item.city||facet.selectedOptions[0]?.value&&facet.selectedOptions[0].label||'',true,55)}
        ${input('area','Neighbourhood','Optional',item.area,false,55)}</div>
        <div data-map></div><div class="tr-pair">${input('cuisine','Cuisine','North Indian')}${input('dish','What to order','A favourite dish')}</div>`:
      `<div class="tr-pair"><label>Format<select name="kind">${opts([['movie','Movie'],['tv','Series / show'],['animovie','Anime film'],['anime','Anime series']],item.kind==='series'?'tv':item.kind||(['movie','movie','tv','anime'][format]))}</select></label>
      ${number('year','Release year',1880,2200)}</div>
      <div class="tr-pair">${choice('language','Language',languages,item.language||(filter?facet.selectedOptions[0].label:''))}${choice('ott','Where to watch · OTT',providers)}</div>
      <div hidden data-extra="language">${input('newLanguage','Other language')}</div>
      <div hidden data-extra="ott">${input('newOtt','Other service')}</div>
      <div class="tr-pair" data-episodes hidden>${number('season','Season',1,999,item.season||1)}${number('episode','Last episode seen',0,99999,item.episode||'')}</div>`}
      <fieldset class="sl-priorities"><legend>Priority</legend><div>${priorities.slice(1).map((name,i)=>`<label><input type="radio" name="priority" value="${i+1}" ${rank(item)===i+1?'checked':''}><span>${name}</span></label>`).join('')}</div></fieldset>
      ${input('source','Recommended by','Friend, reel, article…')}
      <label>Notes<textarea name="memo" rows="2" maxlength="800" placeholder="${food?'When to go, reservations…':'What caught your eye?'}">${esc(item.memo)}</textarea></label>
      ${item.booking?.cinema?`<small>Booked · ${esc(join([item.booking.cinema,item.booking.at,item.booking.time]))}</small>`:''}
      <footer><button class="tr-primary">${x?'Save changes':food?'Save place':'Add to watchlist'}</button></footer>
      </form>${x?`<div class="sl-actions">${actions}${action('delete','Remove')}</div>`:''}`);
    const form=dialog.querySelector('form'),f=form.elements;
    if(food){
      const where=()=>[f.title.value,f.area.value,f.city.value].filter(Boolean).join(', ');
      summerMaps.finder(q('[data-map]'),where,hit=>{
        f.title.value=hit.name.slice(0,160);
        if(hit.city)f.city.value=hit.city.slice(0,55);
        f.area.value=(hit.district||'').slice(0,55);
      },'Find restaurant');
    }else{
      function sync(){
        for(const el of form.querySelectorAll('[data-extra]')){
          el.hidden=f[el.dataset.extra].value!=='__new';
          el.querySelector('input').required=!el.hidden;
        }
        q('[data-episodes]').hidden=f.episode.disabled=f.season.disabled=!series({kind:f.kind.value});
      }
      form.onchange=sync;sync();
    }
    // Status actions in the editor save the fields and the move together.
    const target=cmd=>cmd==='finish'?2:cmd==='start'||cmd==='tried'&&!current?1:0;
    for(const b of dialog.querySelectorAll('.sl-actions [data-sl]:not([data-sl="delete"])')){
      b.onclick=e=>{
        e.stopPropagation();
        if(form.reportValidity())submitEdit(target(b.dataset.sl));
      };
    }
    form.onsubmit=e=>{e.preventDefault();submitEdit()};
    function submitEdit(to){
      const d=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
      if(!d.title||food&&!d.city)return error(food?'Enter a restaurant and a city.':'Enter a title.');
      const next={...item,id:item.id||uid(),added:item.added||Date.now(),title:d.title,priority:+d.priority,source:d.source,memo:d.memo};
      if(food)Object.assign(next,{city:d.city,area:d.area,dish:d.dish,cuisine:d.cuisine});
      else{
        const language=d.language==='__new'?d.newLanguage:d.language,ott=d.ott==='__new'?d.newOtt:d.ott;
        if(d.language==='__new'&&!language||d.ott==='__new'&&!ott)return error('Fill in the custom choice or choose Not sure yet.');
        Object.assign(next,{language,ott,kind:d.kind,year:+d.year||'',season:+d.season||1,episode:+d.episode||0,
          started:!!(+d.episode||x&&current===1)});
      }
      const dest=x?source():first;
      const duplicate=db[dest].some(t=>t!==x&&key(title(t))===key(next.title)&&(food?
        key(t.city)===key(next.city)&&key(t.area)===key(next.area):
        series(t)===series(next)&&(!t.year||!next.year||+t.year===next.year)&&(!t.language||!next.language||key(t.language)===key(next.language))));
      if(duplicate&&(!x||key(title(x))!==key(next.title)||food&&(key(x.city)!==key(next.city)||key(x.area)!==key(next.area))))return error(food?'This branch is already saved.':'Already saved. For another version, add its year or language.');
      if(to!==undefined)return move(x,to,next);
      const view=!food&&dest==='watchlist'?Number(next.started):x?current:0;
      write({[dest]:x?replace(db[dest],x,next):[next,...db[dest]]},view,x?'Changes saved':food?'Saved in '+next.city:view?'Added to Watching':'Added to Watchlist',!x);
    }
  }
  let selected;
  root.onclick=e=>{
    const el=e.target.closest('[data-sl]');
    if(!el)return;
    const cmd=el.dataset.sl;
    const row=el.closest('[data-index]');
    if(row)selected=matches[+row.dataset.index];
    const x=selected;
    if(cmd==='new'){selected=null;editor();return}
    if(cmd==='edit')return editor(x);
    if(cmd==='close')return dialog.close();
    if(cmd==='pick'){
      const best=matches.reduce((n,t)=>Math.min(n,rank(t)),3);
      const pool=matches.filter(t=>rank(t)===best);
      selected=pool[Math.floor(Math.random()*pool.length)];
      const t=selected;
      return open(food?'Try this place':'Tonight’s pick',`<div class="sl-choice">${tile(t,food)}<div><h2>${esc(title(t))}</h2><p>${esc(join([languageOrCity(t),food?t.dish:t.ott]))}</p>
      <small>${esc(t.memo||t.source)}</small></div></div><div class="sl-actions">${action('edit','Details')}
        ${food?summerMaps.link([title(t),t.area,t.city].filter(Boolean).join(', '),'Map'):action(current?'finish':'start',current?'Mark watched':'Start watching')}</div>`);
    }
    if(cmd==='priority'){
      return open(title(x),`<div class="sl-priority-list">${priorities.slice(1).map((name,i)=>action('rank'+(i+1),name+(rank(x)===i+1?' ✓':''))).join('')}</div>`);
    }
    if(cmd.startsWith('rank'))return write({[source()]:replace(db[source()],x,{...x,priority:+cmd.slice(4)})},current,'Priority updated');
    if(cmd==='delete')return open('Remove from list?',`<p>${esc(title(x))} will leave this list. Your receipts and bookings stay in place.</p><div class="sl-actions">${action('close','Cancel')}${action('confirm','Remove')}</div>`);
    if(cmd==='confirm')return write({[source()]:db[source()].filter(t=>t!==x)},current,'Removed');
    if(cmd==='start'||cmd==='finish'||cmd==='restore'||cmd==='tried')return move(x,cmd==='finish'?2:cmd==='start'?1:cmd==='tried'&&!current?1:0);
    if(cmd.startsWith('view')){current=+cmd.slice(4);shown=18;render();return}
    if(cmd.startsWith('format')){format=+cmd.slice(6);shown=18}
    if(cmd==='more')shown+=18;
    if(cmd==='clear'){reset();render();return}
    results();
  };
  render();
  return ()=>dialog.close();
}
return {mount,validate};
})();
