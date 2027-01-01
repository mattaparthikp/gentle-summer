// A private cinema diary. Keep a snapshot so removing a ticket never erases a review.
(()=>{
'use strict';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const star='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 2 3 6.6 7 .9-5.2 5 1.4 7-6.2-3.4-6.2 3.4 1.4-7-5.2-5 7-.9Z"/></svg>';
const lights=(x,y,n,step)=>repeat(n,i=>`<circle cx="${x+i*step}" cy="${y}" r="1.15" fill="#fff8bc"/>`);
const theatre=`<svg class="xp-cinema" viewBox="0 0 400 184" aria-hidden="true" stroke="none">
<defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#142638"/><stop offset=".42" stop-color="#995164"/><stop offset=".68" stop-color="#ef8054"/><stop offset="1" stop-color="#fac579"/></linearGradient>
 <linearGradient id="fade"><stop stop-color="#102331"/><stop offset=".3" stop-color="#102331" stop-opacity=".86"/><stop offset=".62" stop-color="#102331" stop-opacity="0"/></linearGradient>
 <linearGradient id="lit" x2="0" y2="1"><stop stop-color="#ffe7a5"/><stop offset="1" stop-color="#eb7a46"/></linearGradient>
 <linearGradient id="street" x2="0" y2="1"><stop stop-color="#ed7042" stop-opacity=".6"/><stop offset="1" stop-color="#e89242" stop-opacity="0"/></linearGradient>
</defs>
<path fill="url(#sky)" d="M0 0H400V184H0z"/>
${repeat(62,i=>`<circle cx="${i*113%400}" cy="${3+i*i*13%73}" r="${i%3===0?.85:.45}" fill="#ffe9b7"/>`)}
<circle cx="222" cy="99" r="34" fill="#ffe1a0"/>
<path fill="#ffba8a" opacity=".7" d="m158 87 122 3-107 1zm42 13 61-1-58-2zm131-44 80-6v5z"/>
<path fill="#663746" d="M98 117 172 88 202 112 231 103 258 112 365 87 400 108V155H90Z"/>
<path fill="#202333" d="M110 152V99h55v26h21v-13h13v-9h6v9h9v15h18v-11h135V87h15V70h18v90H90Z"/>
<path fill="#161c26" d="M0 150H400V184H0z"/>
<path fill="#392637" d="M229 80 308 53 398 83V154H229Z"/>
<path fill="#af4841" d="m232 82 76-25 88 28v7l-88-27-76 24Z"/>
<path fill="#b65048" d="M258 56H365V147H258Z"/>
<path fill="#552937" d="M262 51H361V145H262Z"/>
<path fill="#252135" d="M279 43H344V143H279Z"/>
<path stroke="#ff9a54" stroke-width="1.6" d="M269 82V57M274 82V57M349 82V57M354 82V57M286 80V49H337V80"/>
<path fill="#ea6444" d="M288 70V38H335V70Z"/>
<path fill="#2e2531" d="M292 70V35H331V70Z"/>
<circle cx="311.5" cy="49" r="8" fill="#ffbd62"/>
<path d="M299 56q6-5 12 0t13-1m-23 5q5-4 10 0" stroke="#ffd679" stroke-width="1.5"/>
<rect x="251" y="65" width="121" height="26" rx="3" fill="#251e30" stroke="#fe784c" stroke-width="2"/>
<text x="313" y="84" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="19" font-weight="700" letter-spacing="4" fill="#ffca80">CINEMA</text>
<path fill="#401e2b" d="M230 104H395V155H230Z"/>
${repeat(8,i=>`<path transform="translate(${238+i*19},0)" fill="url(#lit)" d="M0 115h15v34H0Z M0 126v2h15v-2Z" fill-rule="evenodd"/>`)}
<path fill="#242130" d="M218 90H400V116L390 124H232L218 116Z"/>
<path fill="#ffc278" d="M219 94H400V114H219Z"/>
<path fill="#ffe7a0" d="M226 96h167v16H226Z"/>
<path stroke="#cd6850" d="M232 101h51m-51 5h51m54-5h51m-51 5h51"/>
<path fill="#ad4340" d="m310 97 2 5 6 .5-4.5 4 1.5 5-5-3-5 3 1.5-5-4.5-4 6-.5Z"/>
<g class="xp-bulbs">${lights(222,92,36,5)}${lights(226,117,35,5)}${lights(236,121,31,5)}</g>
<path fill="#221f2c" d="M291 131H332V156H291Z"/>
<path fill="#d9533d" d="M294 132H329V156H294Z"/>
<path fill="#ffcb70" d="M296 134H327V144H296Z"/>
<path fill="#1c2030" d="M289 129H334V133H289Z M221 153H400V158H221Z"/>
<path stroke="#f09059" d="M222 154H399M227 157H396"/>
<path fill="url(#street)" d="M238 157h42l-26 27h-50zm62 0h25l5 27h-40zm42 0h38l20 27h-44z"/>
<path stroke="#252031" stroke-width="2" d="M213 154V94q0-5 8-5m-7 76h160m-127 7h160m-136 6h77"/>
<circle cx="221" cy="90" r="3.4" fill="#ffe9a2"/>
${[185,381,267,355].map((x,i)=>`<g fill="#131d27" transform="translate(${x} 154) scale(${i<2?1.1:.72})"><circle cy="-22" r="3"/><path d="M-3-17q4-4 7 0L6-7H3L2 1H0L-1-6-3 0H-5Z"/></g>`).join('')}
<path fill="url(#fade)" d="M0 0H400V184H0z"/>
</svg>`;
function poster(title,venue=false){
  const code=Array.from(title).reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
  const colors=[['#ffd994','#e68b51','#ab4336','#602e31'],['#f7ce97','#78a6a4','#385c62','#1c3344'],['#f4b89f','#b48298','#6d526f','#2f2c46'],['#ffe099','#c19a5e','#566859','#243e3a']][code%4];
  const [sky,hill,land,base]=colors;
  const backdrop=`<rect width="60" height="80" fill="${sky}"/><circle cx="${16+code%28}" cy="27" r="13" fill="#fff0bf"/>`;
  const scenes=[
    `<path fill="${hill}" d="M0 34Q29 55 60 29V80H0Z"/>
    <path fill="${land}" d="M0 56Q42 31 60 42V80H0Z"/>
    <path fill="${base}" d="M0 51Q38 64 60 50V80H0Z"/>
    <circle cx="27" cy="46" r="2" fill="${base}"/><path fill="${base}" d="m25 48 4-1 2 12H11l10-5Z"/>
    <path d="M30 60 54 76" stroke="${land}" stroke-width="1.2"/>`,
    `<path fill="${hill}" d="M0 38Q10 32 24 39T60 37V80H0Z"/>
    <path fill="${land}" d="M0 47Q10 41 30 47T60 44V80H0Z"/>
    <path fill="#fff5d2" d="M32 45V20L17 44ZM34 45V29L44 45Z"/>
    <path fill="${base}" d="M13 47H46L40 52H19ZM0 65Q16 53 37 62T60 54V80H0Z"/>
    <path d="M6 54h14m17 3h17M10 69h27" stroke="${sky}" stroke-width=".8"/>`,
    `<path fill="${hill}" d="M0 23h12v13h6v-8h14v16h12V21h16v59H0Z"/>
    <path fill="${land}" d="M0 30h10v12h12v-8h8v14h18V27h12v53H0Z"/>
    <path fill="${base}" d="M0 58h20V42h7V31h2v11h7v20h6V51h18v29H0Z"/>
    <path d="M3 39h3m7 10h4m6-3h9m-9 5h7m19 5h7m-5-20h5M8 68h15" stroke="${sky}" stroke-width="2"/>`
  ];
  const cinema=`<path fill="${base}" d="M0 34h11V19h38v15h11v46H0Z"/>
    <path stroke="${hill}" d="M15 31V22h30v9M4 55h52"/>
    <path fill="#ffdc91" d="M4 35h52v13H4ZM8 58h11v16H8Zm16 0h12v16H24Zm17 0h11v16H41Z"/>
    <path stroke="${land}" d="M9 40h41M9 43h41"/>
    ${lights(5,51,11,5)}`;
  const scene=venue?cinema:scenes[code%4];
  const start=`<svg class="xp-print" viewBox="0 0 60 80" aria-hidden="true" stroke="none">${backdrop}`;
  if(scene)return start+scene+'</svg>';
  return start+`
    <path d="M0 43 18 30 32 42 48 27 60 39V80H0Z" fill="${hill}"/>
    <path d="M0 36Q26 54 60 40V80H0Z" fill="${land}"/>
    <path d="M0 61Q27 63 60 45V80H0Z" fill="${base}"/>
    <path d="M35 47q-15 3-4 8t-8 25H9q29-15 19-23t7-10" fill="${sky}"/>
    <path d="M8 12q3-1 5 2 2-4 5-4m1 7q2-1 4 1 2-3 4-3" stroke="${base}" fill="none" stroke-width=".9"/></svg>`;
}
const key=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
const theatreTypes={single:'Single screen',multiplex:'Multiplex'};
function screenName(value){
  const name=value.trim().replace(/\s+/g,' ');
  const number=name.match(/^(?:screen\s*)?#?\s*0*(\d+[a-z]?)$/i);
  return number?'Screen '+number[1].toUpperCase():name;
}
const date=v=>new Date(v+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const tabs={diary:'Diary',films:'Films',theatres:'Theatres'};
window.mountExperiences=({main,db,uid,esc,today,save,render,toast},route)=>{
  const tab=Object.hasOwn(tabs,route)?route:'diary';
  const cinemas=new Map(db.cinemas.map(c=>[c.id,c.name]));
  const visits=new Map(db.visits.filter(v=>v.id&&v.name&&cinemas.has(v.parent)).map(v=>[v.id,{
    film:v.name,theatre:cinemas.get(v.parent),day:v.due||'',visitId:v.id,seat:v.seat
  }]));
  const logged=new Set(db.experiences.map(x=>x.visitId));
  const now=today();
  const upcoming=db.visits.filter(v=>v.due>now&&v.name&&cinemas.has(v.parent)).sort((a,b)=>a.due.localeCompare(b.due));
  const pending=[...visits.values()].filter(v=>!logged.has(v.visitId)&&v.day<=now).sort((a,b)=>b.day.localeCompare(a.day));
  const reviews=db.experiences.map(x=>{
    const v=visits.get(x.visitId);
    if(!v)return x;
    const review={...x,...v,day:v.day||x.day};
    // A booking can move to a different cinema. Its old room no longer applies.
    if(key(x.theatre)!==key(v.theatre)){
      delete review.theatreType;delete review.screen;delete review.screenRating;
    }
    return review;
  }).sort((a,b)=>b.day.localeCompare(a.day));
  function groups(field,items=reviews){
    const map=new Map();
    for(const item of items){
      const title=field==='screen'?screenName(item.screen):item[field];
      const id=key(title);
      if(!map.has(id))map.set(id,{title,items:[],total:0});
      const group=map.get(id);
      group.items.push(item);
      group.total+=item[field+'Rating'];
    }
    return [...map.values()].map(g=>({...g,score:g.total/g.items.length})).sort((a,b)=>b.score-a.score);
  }
  const films=groups('film'),theatres=groups('theatre');
  const count=(n,name)=>n+' '+name+(n===1?'':'s');
  const rating=n=>`<b class="xp-score">${star}${esc(n)}</b>`;
  const isMulti=x=>x.theatreType==='multiplex';
  const typeOf=items=>items.find(x=>x.theatreType)?.theatreType;
  const ticket=x=>`<button class="xp-ticket" data-review="${esc(x.id)}" data-screen="${isMulti(x)?esc(key(screenName(x.screen))):''}">
    ${poster(x.film)}<span class="xp-meta"><small>${date(x.day)}</small>
    <strong>${esc(x.film)}</strong><span>${esc(x.theatre)}${isMulti(x)?' · '+esc(screenName(x.screen)):x.theatreType==='single'?' · Single screen':''}</span></span>
    <span class="xp-stub"><small>Film ${rating(x.filmRating)}</small><small>Venue ${rating(x.theatreRating)}</small>${isMulti(x)?`<small>Screen ${rating(x.screenRating)}</small>`:''}</span>
    ${x.note?`<span class="xp-note">${esc(x.note)}</span>`:''}</button>`;
  function screenList(g){
    const screens=groups('screen',g.items.filter(isMulti));
    return `<div class="xp-rooms">
      <div><b>${screens.length?'Screen ratings':'Visits'}</b><button data-log="${esc(g.title)}">+ Log a visit</button></div>
      ${screens.length?`<div class="xp-halls">${screens.map(room=>`<button data-hall="${esc(key(room.title))}" aria-pressed="false" aria-label="Filter by ${esc(room.title)}, ${room.score.toFixed(1)} stars, ${count(room.items.length,'visit')}">
        <b>${esc(room.title)}</b>${rating(room.score.toFixed(1))}
        <small>${count(room.items.length,'visit')}</small></button>`).join('')}</div>`:''}
    </div>`;
  }
  const ranks=tab==='films'?films:theatres;
  const list=tab==='diary'?reviews.map(ticket).join(''):ranks.map(g=>{
    const type=tab==='theatres'&&theatreTypes[typeOf(g.items)];
    const meta=[type,count(g.items.length,'visit'),!type&&date(g.items[0].day)].filter(Boolean).join(' · ');
    return `<details class="xp-rank"><summary>
      ${poster(g.title,tab==='theatres')}<span><strong>${esc(g.title)}</strong><small>${meta}</small></span>
      ${rating(g.score.toFixed(1))}</summary>${tab==='theatres'?screenList(g):''}${g.items.map(ticket).join('')}</details>`;
  }).join('');
  main.innerHTML=`<section class="xp">
    <div class="xp-hero">${theatre}<div><h1>Cinema diary</h1>
      <p>${count(films.length,'film')} · ${count(theatres.length,'theatre')}</p>
      <button data-log>+ Log a visit</button></div></div>
    ${window.voucherWallet.link({db,today},'movies')}
    ${upcoming.length?`<section class="xp-pending"><h2>Coming up</h2>
      ${upcoming.map(v=>`<div class="gs-show">${poster(v.name)}<span><strong>${esc(v.name)}</strong>
        <small>${esc([cinemas.get(v.parent),date(v.due),v.time,v.seat].filter(Boolean).join(' · '))}</small></span></div>`).join('')}</section>`:''}
    ${pending.length?`<section class="xp-pending"><h2>From your tickets</h2>
      ${pending.map((v,i)=>`<button data-rate="${i}">${poster(v.film)}<span><strong>${esc(v.film)}</strong>
        <small>${esc(v.theatre)}${v.day?' · '+date(v.day):''}</small></span><b>Rate →</b></button>`).join('')}</section>`:''}
    <nav aria-label="Cinema diary">${Object.entries(tabs).map(([id,label])=>`<a href="#/experiences/${id}" ${tab===id?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
    <div class="xp-list">${list||`<button data-log class="xp-empty">
       <span class="xp-stack">${['Dunes','Sun','Moon'].map(poster).join('')}</span>
       <strong>${tab==='diary'?'What did you watch?':tab==='films'?'Your favourite films':'Your favourite theatres'}</strong>
       <span>${tab==='diary'?'Give the film and the theatre their own stars.':'Log a visit to start ranking your '+tabs[tab].toLowerCase()+'.'}</span>
       <b>Log your first visit →</b></button>`}</div>
  </section>`;
  const root=main.querySelector('.xp');
  root.onclick=e=>{
    const btn=e.target.closest('[data-rate],[data-log],[data-review],[data-hall]');
    if(!btn)return;
    if(btn.hasAttribute('data-hall')){
      const rank=btn.closest('.xp-rank');
      const filter=btn.getAttribute('aria-pressed')==='true'?'':btn.dataset.hall;
      for(const hall of rank.querySelectorAll('[data-hall]'))hall.setAttribute('aria-pressed',String(hall.dataset.hall===filter));
      for(const row of rank.querySelectorAll('.xp-ticket'))row.hidden=!!filter&&row.dataset.screen!==filter;
    }
    else if(btn.hasAttribute('data-log'))editor({theatre:btn.dataset.log});
    else if(btn.hasAttribute('data-rate'))editor(pending[+btn.dataset.rate]);
    else editor(reviews.find(x=>x.id===btn.dataset.review)||{});
  };
  function editor(item){
    const dialog=document.createElement('dialog');
    dialog.className='tr-sheet xp-edit';
    dialog.setAttribute('aria-labelledby','xp-title');
    const linked=visits.has(item.visitId);
    const stars=(name,title)=>`<fieldset class="xp-stars"><legend>${title}</legend><div>
      ${repeat(5,i=>`<label><input type="radio" name="${name}" value="${i+1}" aria-label="${count(i+1,'star')}" ${item[name]===i+1?'checked':''}>${star}</label>`)}
      <output></output></div></fieldset>`;
    const field=(name,label,hint)=>`<label>${label}<input name="${name}" required maxlength="160" autocomplete="off" value="${esc(item[name])}" placeholder="${hint}"></label><div class="xp-suggest" data-hints="${name}"></div>`;
    dialog.innerHTML=`<header><h2 id="xp-title">${item.id?'Edit visit':linked?'Rate your visit':'Log a visit'}</h2>
        <button aria-label="Close"></button></header>
      <form>
        ${linked?`<div class="xp-source">${poster(item.film)}<div><strong>${esc(item.film)}</strong><small>${esc(item.theatre)}${item.day?' · '+date(item.day):''}</small>${item.seat?`<small>On ticket · ${esc(item.seat)}</small>`:''}</div></div>`:
        field('film','Film','Movie title')+field('theatre','Theatre','Cinema and location')}
        <div data-theatre-map></div>
        ${!linked||!item.day?`<label>Date watched<input name="day" type="date" required value="${esc(item.day||today())}" max="${today()}"></label>`:''}
        <fieldset class="xp-kind"><legend>Theatre type · optional</legend>
          <div>${Object.entries(theatreTypes).map(([type,label])=>`<button type="button" data-kind="${type}" aria-pressed="false">
            <svg aria-hidden="true" viewBox="0 0 24 20">${type==='single'?'<path d="M2 4Q12 1 22 4V15Q12 12 2 15Z M8 18h8"/>':'<rect x="2" y="2" width="20" height="9" rx="1"/><path d="M2 14h8v4H2zM14 14h8v4h-8z"/>'}</svg>${label}</button>`).join('')}</div>
        </fieldset>
        <label hidden class="xp-room">Screen number or name<input name="screen" maxlength="40" autocomplete="off" list="xp-previous" placeholder="3, IMAX or PXL" value="${esc(item.screen)}"><datalist id="xp-previous"></datalist></label>
        <div class="xp-ratings">${stars('filmRating','Film')}${stars('theatreRating','Theatre')}${stars('screenRating','Screen')}</div>
        <label>Notes · optional<textarea name="note" rows="2" maxlength="1200" placeholder="A favourite scene, the sound, your seats…">${esc(item.note)}</textarea></label>
        <p hidden role="alert"></p>
        <footer>${item.id?'<button type="button" class="tr-remove">Delete</button>':''}
          <button class="tr-primary">Save ratings</button></footer>
      </form>`;
    root.append(dialog);
    const form=dialog.querySelector('form'),f=form.elements;
    const locator=form.querySelector('[data-theatre-map]');
    if(linked)locator.innerHTML=summerMaps.link(item.theatre,'Find on Google Maps');
    else summerMaps.finder(locator,()=>f.theatre.value,hit=>{
      f.theatre.value=[hit.name,hit.area].filter(Boolean).join(', ').slice(0,160);
      f.theatre.dispatchEvent(new Event('input',{bubbles:true}));
    },'Find theatre');
    dialog.onclose=()=>dialog.remove();
    dialog.querySelector('header button').onclick=()=>dialog.close();
    for(const box of form.querySelectorAll('[data-hints]')){
      const name=box.dataset.hints;
      const names=new Set(reviews.map(x=>x[name]));
      for(const v of visits.values())names.add(v[name]);
      const input=f[name];
      input.oninput=input.onfocus=()=>{
        box.replaceChildren();
        for(const value of names){
          if(!key(value).includes(key(input.value))||key(value)===key(input.value))continue;
          const b=document.createElement('button');
          b.type='button';b.textContent=value;
          b.onclick=()=>{input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));box.replaceChildren()};
          box.append(b);
          if(box.children.length===3)break;
        }
      };
    }
    const room=form.querySelector('.xp-room'),screenStars=form.querySelector('[name=screenRating]').closest('fieldset');
    const kinds=form.querySelectorAll('[data-kind]');
    let venue,kind;
    function selectKind(next){
      kind=next;
      for(const btn of kinds)btn.setAttribute('aria-pressed',String(kind===btn.dataset.kind));
      room.hidden=f.screen.disabled=kind!=='multiplex';
      screenStars.hidden=screenStars.disabled=room.hidden;
      form.querySelector('[role=alert]').hidden=true;
    }
    function setupVenue(){
      venue=key(linked?item.theatre:f.theatre.value);
      const previous=reviews.filter(x=>key(x.theatre)===venue);
      const screens=groups('screen',previous.filter(isMulti));
      room.querySelector('datalist').replaceChildren(...screens.map(x=>new Option(x.title,x.title)));
      selectKind(item.id&&venue===key(item.theatre)?item.theatreType:typeOf(previous));
    }
    setupVenue();
    for(const btn of kinds)btn.onclick=()=>selectKind(kind===btn.dataset.kind?undefined:btn.dataset.kind);
    const update=()=>{
      if(!linked&&venue!==key(f.theatre.value)){
        f.screen.value='';
        for(const radio of f.screenRating)radio.checked=false;
        setupVenue();
      }
      for(const group of form.querySelectorAll('.xp-stars')){
        const score=group.querySelector(':checked')?.value;
        group.querySelector('output').textContent=score?score+' / 5':'—';
      }
      form.querySelector('[role=alert]').hidden=true;
    };
    form.oninput=update;
    update();
    const error=message=>{
      const alert=form.querySelector('[role=alert]');
      alert.textContent=message;alert.hidden=false;alert.scrollIntoView({block:'nearest'});
    };
    const commit=(next,message)=>{
      if(!root.isConnected)return;
      const prev=db.experiences;
      db.experiences=next;
      if(!save()){db.experiences=prev;return error('Could not save. Check available space and try again.')}
      dialog.close();render();toast(message);
      if(tab==='theatres'){
        for(const rank of main.querySelectorAll('.xp-rank')){
          if(key(rank.querySelector('summary strong').textContent)===venue)rank.open=true;
        }
      }
    };
    if(item.id)form.querySelector('.tr-remove').onclick=()=>{
      const footer=form.querySelector('footer');
      const confirmation=document.createElement('div');
      confirmation.className='xp-confirm';
      confirmation.innerHTML='<p>Delete this review? Tickets and payments will stay unchanged.</p><button type="button">Cancel</button><button type="button" class="tr-remove">Delete review</button>';
      footer.before(confirmation);
      footer.hidden=true;
      const [cancel,remove]=confirmation.querySelectorAll('button');
      cancel.onclick=()=>{confirmation.remove();footer.hidden=false;footer.querySelector('button').focus()};
      remove.onclick=()=>commit(db.experiences.filter(x=>x.id!==item.id),'Review deleted');
      cancel.focus();
    };
    form.onsubmit=e=>{
      e.preventDefault();
      if(form.querySelector('.xp-confirm'))return;
      const film=linked?item.film:f.film.value.trim(),theatre=linked?item.theatre:f.theatre.value.trim();
      if(!film||!theatre)return error('Enter the film and theatre.');
      if(!f.filmRating.value||!f.theatreRating.value)return error('Give both the film and the theatre a star rating.');
      const review={id:item.id||uid(),visitId:item.visitId,film,theatre,day:f.day?.value||item.day,
        filmRating:+f.filmRating.value,theatreRating:+f.theatreRating.value,note:f.note.value.trim()};
      if(kind)review.theatreType=kind;
      if(kind==='multiplex'){
        if(!f.screen.value.trim()){f.screen.focus();return error('Enter the screen number or name.')}
        if(!f.screenRating.value){f.screenRating[0].focus();return error('Give this screen a star rating.')}
        review.screen=f.screen.value.trim();
        review.screenRating=+f.screenRating.value;
      }
      commit([review,...db.experiences.filter(x=>x.id!==review.id)],'Ratings saved');
    };
    dialog.showModal();
  }
};
})();
