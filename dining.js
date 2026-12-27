// Each reviewed meal lives on its own expense. Discounts use the ledger's comparison.
window.dining=(()=>{
'use strict';
const cents=n=>Math.round(Number(n)*100);
const key=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
const route=view=>['restaurants','plate','dining'].includes(view);
const href=t=>'#/restaurants/visit/'+encodeURIComponent(t.id);
const eligible=t=>t.type==='out'&&t.id&&!t.ticket&&!t.visitId&&!t.cinemaId&&
  (!t.deal||t.deal.scope==='ledger')&&/^(food|dining|restaurants?|eating out|meals?)$/i.test((t.cat||t.category||'').trim());
const day=t=>{
  const value=t.at??t.due;
  if(typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value))return value;
  const d=new Date(value);
  return isNaN(d)?'':new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
};
const name=t=>t.note||t.name||'Meal';
const bill=t=>cents(t.deal?.usual??t.amount);
const saving=t=>bill(t)-cents(t.amount);
const rank=n=>Number.isInteger(n)&&n>=0&&n<=5;
function validate(t){
  const m=t.meal;
  if(!eligible(t)||typeof t.id!=='string'||!day(t)||!Number.isSafeInteger(bill(t))||bill(t)<=0||
     !Number.isSafeInteger(cents(t.amount))||t.amount<0||saving(t)<0||!rank(m.rating)||
     ![t.note,m.area,m.review].every(s=>typeof s==='string')||!t.note.trim()||
     !Array.isArray(m.dishes)||m.dishes.some(d=>!d||typeof d.name!=='string'||!d.name.trim()||
       !rank(d.rating)||!Number.isSafeInteger(d.price)||d.price<0))throw Error('Invalid dining entry');
}
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const star=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 6.5 7 1-5 5 1.3 7L12 18l-6.3 3.5 1.3-7-5-5 7-1Z"/></svg>`;
const score=n=>n?`<b class="dn-star">${star}${+n.toFixed(1)}</b>`:'';
// Breakfast from above. All artwork stays in the offline shell.
const scene=`<svg class="dn-scene" aria-hidden="true" viewBox="0 0 240 200">
 <defs>
  <linearGradient id="dn-steel" x2=".76" y2=".64">
   <stop stop-color="#696963"/><stop offset=".16" stop-color="#fffce7"/><stop offset=".34" stop-color="#a0b4a8"/>
   <stop offset=".51" stop-color="#516561"/><stop offset=".69" stop-color="#ebdfbd"/><stop offset=".84" stop-color="#fffce7"/><stop offset="1" stop-color="#878781"/>
  </linearGradient>
  <linearGradient id="dn-crisp" x2="0" y2="1">
   <stop stop-color="#f3a03c"/><stop offset=".14" stop-color="#ffe39b"/><stop offset=".32" stop-color="#ffc14b"/>
   <stop offset=".58" stop-color="#ea8425"/><stop offset=".83" stop-color="#b84b19"/><stop offset="1" stop-color="#853618"/>
  </linearGradient>
  <pattern id="dn-toast" width="45" height="23" patternUnits="userSpaceOnUse">
   <path fill="#a23b12" opacity=".27" d="m4 5 4-3 14 1-4 3-8-1-1 2Zm19 8 11-2 8 3-2 2-12-2-5 2ZM0 18l7-4 7 2-6 2Z"/>
   ${repeat(34,i=>`<ellipse cx="${(i*23+i*i*3)%45}" cy="${(i*11+i*i)%23}" rx="${.45+i%5*.28}" ry=".65" fill="${i%3?'#903416':'#ffe9a5'}" opacity=".52"/>`)}
  </pattern>
  <pattern id="dn-weave" width="16" height="16" patternUnits="userSpaceOnUse">
   <rect width="16" height="16" fill="#bc4730"/>
   <path d="M4 0v16M0 4h16" stroke="#ff9a65" opacity=".6" stroke-width="7"/>
   <path d="M10 0v16M0 10h16" stroke="#ffe2b2" opacity=".62" stroke-width=".8"/>
  </pattern>
  <g id="dn-leaf">
   <path fill="#205739" d="M0 0Q2-8 16-5 12 5 0 0"/>
   <path fill="#689339" d="M0 0Q2-8 16-5Z"/>
  </g>
  <g id="dn-sprig">
   <path d="M0 0q28-15 65-4" stroke="#5e7437" stroke-width="1.6" fill="none"/>
   ${repeat(4,i=>`<g transform="translate(${i*12+12} ${[-5,-7,-9,-8][i]}) rotate(${i*10-10})"><use href="#dn-leaf" transform="rotate(-42) scale(1.5)"/><use href="#dn-leaf" transform="rotate(62) scale(1.35)"/></g>`)}
   <use href="#dn-leaf" transform="translate(59 -6) rotate(26) scale(1.4)"/>
  </g>
  <clipPath id="dn-thali"><circle r="78"/></clipPath>
  <path id="dn-roll" d="M-96-16Q-59-17-28-14L23-15 57-13 95-15Q105-8 102 14L98 26 91 30 72 29 57 31 31 29-11 31-96 31Z"/>
 </defs>
 <g transform="rotate(19 175 90)">
  <path fill="url(#dn-weave)" d="M115-80h106v360H115z"/>
  <path fill="none" stroke="#ffdea4" stroke-width="3" d="M122-80v360M212-80v360"/>
  <path stroke="#ffe7c4" d="M127-80v360M207-80v360"/>
 </g>
 <use href="#dn-sprig" transform="translate(91 -6) rotate(146) scale(.85)"/>
 <use href="#dn-sprig" transform="translate(88 183) rotate(157) scale(.79)"/>
 <circle cx="130" cy="112" r="89" fill="#63190b" opacity=".22"/>
 <circle cx="124" cy="104" r="88" fill="#52311f" opacity=".46"/>
 <g transform="translate(121 99) rotate(-32)">
  <circle r="88" fill="url(#dn-steel)" stroke="#fffce6" stroke-width="1.4"/>
  <circle r="83" stroke="#535b49" fill="none" stroke-width="1.1"/>
  <circle r="81" fill="url(#dn-steel)" transform="rotate(180)"/>
  <g clip-path="url(#dn-thali)" transform="rotate(47)">
   <path d="M-78-78H78V78H-78Z" fill="#407940"/>
   <path fill="#2d6136" d="M-78 0H78V78H-78Z"/>
   ${repeat(19,i=>`<path transform="translate(${i*12-119} 0)" fill="${i%2?'#bed450':'#122d22'}" opacity=".21" d="M0 0q39-45 49-88L7-2Q30 18 60 83Q38 24 0 0"/>`)}
   <path fill="#b1c95d" d="M-78-3Q-29 0 78 2Q-44 1-78 3Z"/>
  </g>
  <!-- The three chutney bowls -->
  ${['#efead0','#d54422','#ec8a22'].map((colour,i)=>`<g transform="translate(${[-47,-6,38][i]} ${[-34,-53,-43][i]})">
   <circle cx="-2" cy="6" r="22" fill="#07261d" opacity=".5"/>
   <circle r="21" fill="url(#dn-steel)" stroke="#fffbe1"/>
   <circle r="17.8" fill="${colour}" stroke="#68432c"/>
   <path fill="#78341c" opacity=".28" d="M-17 3a17.4 17.4 0 0 1 34-7Q6-20-10-9Z"/>
   <path d="M-13 9q11 12 24 2" stroke="#fff5bc" stroke-width="2" opacity=".57" fill="none"/>
   <g transform="rotate(${i*55})">
    <path fill="#812813" d="M-9-7Q-8 6 10 5Q-14 9-9-7"/>
    <use href="#dn-leaf" transform="translate(-4 -2) rotate(9) scale(.82)"/>
    <use href="#dn-leaf" transform="translate(-4 -2) rotate(-44) scale(.59)"/>
    ${repeat(13,j=>`<circle r="${j%3?.9:1.25}" cx="${(j*13)%20-10}" cy="${(j*j*7)%21-8}" fill="${j%4?'#4c2719':'#ffbe54'}"/>`)}
   </g>
  </g>`).join('')}
  <!-- Rolled dosa with a crisp, uneven hem and a little potato filling -->
  <use href="#dn-roll" fill="#311816" transform="translate(-2 7)" opacity=".5"/>
  <use href="#dn-roll" fill="url(#dn-crisp)"/>
  <use href="#dn-roll" fill="url(#dn-toast)"/>
  <path d="M-95-13Q-63-16-27-12L41-13 94-13M-87-9q46 3 78 1" stroke="#ffedba" stroke-width="2.5" fill="none"/>
  <path d="m-92 24 10-1 6 2 46-1 3 1 69-2 6 1 43-4 5-2" stroke="#ffbd45" stroke-width="2" fill="none"/>
  <path d="M80-14q14 12 2 39M-68-13q10 7 4 32" stroke="#ffe29c" opacity=".42" stroke-width="2" fill="none"/>
  <ellipse cx="-95" cy="8" rx="12" ry="23" fill="#702c15" stroke="#ffd275" stroke-width="3"/>
  <path fill="#e67b1e" d="M-104 8q6-10 17-11l2 15-4 13-7 4-5-4z"/>
  <path fill="#ffcd48" d="m-105 6 8-5 7 6-4 6 7 4-3 7-9-1-7-8z"/>
  <use href="#dn-leaf" transform="translate(-103 12) rotate(44) scale(.75)"/>
  <path d="M-101 6h.5m8 14h.5m-6-12h.5" stroke="#6c4317" stroke-width="2.6" stroke-linecap="round"/>
  <g transform="translate(0 53)">
   <path d="M-29 2Q-3-22 29-3Q17 16-13 11Z" fill="#2f3c1a" opacity=".6"/>
   <path fill="#f2a544" d="m-30-3 10-6 17-5 12 3 7-1 11 6-6 7-19 6-12-3-9 3Z"/>
   <ellipse rx="22" ry="8" cy="-3" fill="#bf4516"/><ellipse rx="16" ry="5" cy="-3" fill="#f18c19"/>
   <ellipse rx="24" ry="9" cy="-3" fill="url(#dn-toast)"/>
   <use href="#dn-leaf" transform="translate(-2 -3) rotate(32)"/><use href="#dn-leaf" transform="translate(-2 -3) rotate(-18)"/>
  </g>
 </g>
 <!-- Filter coffee in a brass dabara -->
 <g transform="translate(207 163) scale(.94)">
  <circle cx="5" cy="7" r="32" fill="#481b12" opacity=".36"/>
  <circle r="32" fill="#bd6b28" stroke="#ffedb2" stroke-width="2"/>
  <circle r="29" fill="#ffd988"/><circle r="26" fill="#bd7137"/>
  <circle cx="2" cy="3" r="23" fill="#783c18"/>
  <circle r="22" fill="url(#dn-steel)"/>
  <circle r="19" fill="#7c351b" stroke="#fff3c9"/>
  <path fill="#d88947" d="M-18-1a18 18 0 1 1 35 6Q7 21-6 12C12 13 12-12-4-4Q-14 2-18-1"/>
  <path fill="#ffce85" d="M-16-2q6-22 26-12 6 4 6 13-6-12-17-7Z"/>
  ${repeat(23,i=>`<circle cx="${Math.round(13*Math.cos(i*.29))}" cy="${Math.round(13*Math.sin(i*.29))}" r="${.55+i%4*.45}" fill="${i%3?'#ffda92':'#813617'}"/>`)}
 </g>
</svg>`;
function stamp(seed){
 const mug=/coffee|tea\b|latte|chai|café|cafe/i.test(seed);
 const noodle=/noodle|ramen|wonton|momo/i.test(seed);
 const dosa=/dosa|madras|idli/i.test(seed);
 const hue=[...seed].reduce((a,c)=>a+c.charCodeAt(0),0)%3;
 const bg=['#f9d09b','#c7ddbd','#fac7ae'][hue];
 const ink=['#be4527','#356354','#984233'][hue];
 return `<svg viewBox="0 0 54 54" aria-hidden="true" class="dn-print"><rect width="54" height="54" rx="9" fill="${bg}"/>
 <ellipse fill="${ink}" opacity=".23" cx="27" cy="39" rx="19" ry="4"/>
 ${noodle?`<path stroke="#793826" stroke-width="2" d="M24 20 43 5M28 22 47 10"/>
 <path stroke="#fff2bc" stroke-width="2" d="M17 26q0-14 9-14t4 14m-10 0q-1-11 6-11t1 11m-4 0q0-9 3-7"/>
 <path fill="#a03726" d="M8 24h38q-3 17-19 17T8 24"/><path stroke="#fff2bc" d="M10 28h34M13 32h28"/>`:
 dosa?`<path fill="#518053" d="M6 12 43 9q10 14 4 32L8 44Z"/><g transform="rotate(-14 26 26)"><rect x="9" y="16" width="35" height="14" rx="3" fill="#ffce79"/><path fill="#de8937" d="M9 24h32v6H9z"/><ellipse cx="41" cy="23" rx="3" ry="7" fill="#a54824"/></g><circle cx="23" cy="37" r="5" fill="#fff4d2"/><circle cx="36" cy="35" r="5" fill="#e86b33"/>`:
 mug?`<circle cx="39" cy="27" r="6" stroke="${ink}" stroke-width="3"/><path fill="${ink}" d="M11 21h27q0 18-13 18T11 21"/><ellipse cx="24.5" cy="21" rx="13.5" ry="4" fill="#fff0ce"/><ellipse cx="24.5" cy="22" rx="11" ry="2.8" fill="#633c2d"/><path stroke="${ink}" d="M21 14q4-3 0-6m7 6q4-3 0-6"/>`:
 `<circle cx="27" cy="26" r="20" fill="#fff9df"/><circle cx="27" cy="26" r="15.5" stroke="${ink}"/><circle cx="27" cy="26" r="13" fill="#ef9b3d"/>
 ${repeat(13,i=>`<ellipse fill="${[ink,'#54874a','#ffecae'][i%3]}" cx="${27+Math.sin(i*2.4)*Math.sqrt(i)*3}" cy="${26+Math.cos(i*2.4)*Math.sqrt(i)*3}" rx="2.6" ry="1.9"/>`)}`}</svg>`;
}
function mount(ctx,action,token){
 const {db,esc,cash,main,today,accOpts,accById,uid,applyTxn,addTxn,removeTxn,toast,save}=ctx;
 const fmt=n=>esc(cash(n/100));
 const pretty=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:d.slice(0,4)===today().slice(0,4)?undefined:'numeric'});
 const total=(list,fn)=>list.reduce((sum,t)=>sum+fn(t),0);
 const avg=nums=>nums.reduce((a,b)=>a+b,0)/(nums.length||1);
 const root=document.createElement('section');
 root.className='xp dn';
 main.replaceChildren(root);
 root.innerHTML=`<header class="xp-hero dn-hero">${scene}<div><h1>Savour</h1><p>Plates worth repeating.</p><button data-log>＋ Log a meal</button></div></header>
  <div class="dn-stats"></div>
  <nav aria-label="Dining views">${['Visits','Places','Dishes','Savings'].map(v=>`<button data-tab="${v}">${v}</button>`).join('')}</nav>
  <div class="dn-tools"><input type="search" placeholder="Restaurant, dish or app" aria-label="Search meals"><select aria-label="Period"><option value="">All time</option></select></div>
  <div class="dn-body"></div>
  <dialog class="tr-sheet dn-sheet" aria-labelledby="dn-title"></dialog>`;
 const $=s=>root.querySelector(s), sheet=$('dialog'), q=s=>sheet.querySelector(s);
 const period=$('.dn-tools select'),search=$('[type=search]');
 let view='Visits',all,pending,filtered;
 function reload(){
   const list=db.txns.filter(eligible).sort((a,b)=>day(b).localeCompare(day(a))||b.created-a.created);
   all=list.filter(t=>t.meal);
   pending=list.filter(t=>!t.meal&&bill(t)>0&&day(t)&&day(t)<=today());
   const months=[...new Set(all.map(t=>day(t).slice(0,7)))],current=period.value;
   period.options.length=1;
   for(const m of months)period.add(new Option(new Date(m+'-01T12:00').toLocaleDateString('en-GB',{month:'short',year:'numeric'}),m));
   period.value=months.includes(current)?current:'';
   draw();
 }
 const id=t=>db.txns.indexOf(t);
 const count=(n,s)=>n+' '+s+(n===1?'':'s');
 const place=t=>key(name(t))+'\n'+key(t.meal.area);
 const group=(list,get)=>{
   const groups=new Map();
   for(const row of list){
     const k=get(row);
     if(!groups.has(k))groups.set(k,[]);
     groups.get(k).push(row);
   }
   return [...groups.values()];
 };
 function ticket(t){
   const m=t.meal;
   return `<button class="dn-visit" data-open="${id(t)}">${stamp(name(t)+' '+(m.dishes[0]?.name||''))}
    <span><small>${pretty(day(t))}${t.tripId?' · Travel':''}${m.area?' · '+esc(m.area):''}</small>
    <strong>${esc(name(t))} ${score(m.rating)}</strong>
    <span class="dn-items">${m.dishes.map(d=>esc(d.name)).join(' · ')||esc(m.review)||'View receipt'}</span></span>
    <span class="dn-cost">${fmt(cents(t.amount))}${saving(t)?`<small>${fmt(saving(t))} off</small><small>${esc(t.deal.method)}</small>`:''}</span></button>`;
 }
 function ranks(){
   const dishes=view==='Dishes';
   const rows=dishes?filtered.flatMap(t=>t.meal.dishes.map(d=>({t,d}))):filtered.map(t=>({t,d:t.meal}));
   const groups=group(rows,({t,d})=>place(t)+(dishes?'\n'+key(d.name):'')).map(items=>{
     const {t,d}=items[0],ratings=items.map(x=>x.d.rating).filter(Boolean);
     return {t,d,items,mean:avg(ratings)};
   }).sort((a,b)=>b.mean-a.mean||b.items.length-a.items.length);
   return groups.map(({t,d,items,mean})=>{
     const visits=[...new Set(items.map(i=>i.t))];
     const fav=visits.flatMap(x=>x.meal.dishes).filter(x=>x.rating>=4).sort((a,b)=>b.rating-a.rating)[0];
     const meta=dishes?[name(t),t.meal.area,count(items.length,'order'),d.price?'Last '+cash(d.price/100):'']:
       [t.meal.area,count(visits.length,'visit'),cash(total(visits,x=>cents(x.amount))/100)+' paid'];
     return `<details class="dn-group"><summary>${stamp(dishes?d.name:name(t))}<span><strong>${esc(dishes?d.name:name(t))}</strong><small>${esc(meta.filter(Boolean).join(' · '))}</small>
       ${!dishes&&fav?`<span class="dn-again">Order again · ${esc(fav.name)}</span>`:''}</span>${score(mean)||'<small>Unrated</small>'}</summary>
       <button class="dn-text" data-repeat="${id(t)}">＋ Another visit to ${esc(name(t))}</button>${visits.map(ticket).join('')}</details>`;
   }).join('')||'<p class="dn-center">No dishes recorded for these meals yet.</p>';
 }
 function savings(){
   const wins=filtered.filter(saving);
   if(!wins.length)return '<p class="dn-center">No discounts on these meals yet.</p>';
   const groups=group(wins,t=>key(t.deal.method||'Other')).sort((a,b)=>total(b,saving)-total(a,saving));
   const sum=total(filtered,saving);
   return `<section class="dn-paper"><div class="dn-line"><strong>Off the menu price</strong><strong>${fmt(sum)}</strong></div>
    <p>${Math.round(sum/total(filtered,bill)*1000)/10}% off across ${count(filtered.length,'meal')}. Discounts count toward your wishlist, never as cash deposits.</p></section>`+
   groups.map(items=>{
    const saved=total(items,saving);
    return `<details class="dn-group"><summary><span><strong>${esc(items[0].deal.method||'Other')}</strong><small>${count(items.length,'meal')} · ${Math.round(100*saved/total(items,bill))}% off on average</small>
     <i><i style="width:${100*saved/sum}%"></i></i></span><strong>${fmt(saved)}</strong></summary>${items.map(ticket).join('')}</details>`;
   }).join('')+'<a class="dn-text" href="#/money/reserve">Go to Savings →</a>';
 }
 function draw(){
   const term=key(search.value);
   filtered=all.filter(t=>day(t).startsWith(period.value)&&key([name(t),t.meal.area,t.deal?.method,t.meal.review,...t.meal.dishes.map(d=>d.name)].join(' ')).includes(term));
   $('.dn-tools').hidden=!all.length;
   $('.dn-stats').hidden=!all.length;
   $('.dn-stats').innerHTML=`<div>Visits<b>${filtered.length}</b></div><div>Paid<b>${fmt(total(filtered,t=>cents(t.amount)))}</b></div><div>Saved<b>${fmt(total(filtered,saving))}</b></div>`;
   root.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===view));
   const imports=pending.filter(t=>day(t).startsWith(period.value)&&key(name(t)).includes(term));
   $('.dn-body').innerHTML=`${view==='Visits'&&imports.length?`<details class="dn-import"><summary>Already in Finance · ${imports.length} <b>Add reviews</b></summary>
      <small>These expenses are already paid. Reviewing one won’t create a second charge.</small>
      ${imports.map(t=>`<button data-open="${id(t)}"><span>${esc(name(t))}<small>${pretty(day(t))} · ${t.tripId?'Travel':'Food'}</small></span>${fmt(cents(t.amount))}</button>`).join('')}</details>`:''}
    <div class="dn-list">${!filtered.length?all.length?'<button class="dn-text" data-clear>No meals found · Clear filters</button>':
     `<button class="dn-empty" data-log>${stamp('cafe')}<strong>Where did you eat?</strong><span>Keep the dish you loved, the bill and the deal together.</span><b>Log your first meal →</b></button>`:
     view==='Visits'?filtered.map(ticket).join(''):view==='Savings'?savings():ranks()}</div>
    ${window.voucherWallet.link(ctx,'food')||'<a class="dn-text" href="#/vouchers/food">Food vouchers →</a>'}`;
 }

 function pop(title,html){
   sheet.innerHTML=`<header><h2 id="dn-title">${title}</h2><button type="button" aria-label="Close"></button></header>${html}`;
   q('header button').onclick=()=>sheet.close();
   if(!sheet.open)sheet.showModal();
   sheet.scrollTop=0;
 }
 function error(message){
   const el=q('[role=alert]');
   el.textContent=message;
   el.scrollIntoView({block:'nearest'});
   return false;
 }
 function commit(old,next){
   if(!root.isConnected||!sheet.open)return false;
   if(old&&!db.txns.includes(old))return error('This expense changed. Reopen it to try again.');
   const previous={txns:db.txns,accounts:db.accounts};
   db.txns=[...db.txns];
   db.accounts=db.accounts.map(a=>({...a}));
   try{
     if(next?.meal)validate(next);
     if(!old)addTxn(next);
     else if(!next)removeTxn(old);
     else{
       if(old.amount!==next.amount||old.accountId!==next.accountId){
         applyTxn(old,-1);applyTxn(next);
       }
       db.txns[db.txns.indexOf(old)]=next;
     }
     if(save()!==false)return true;
   }catch{}
   Object.assign(db,previous);
   return error('Couldn’t save this visit. Check storage and try again.');
 }
 const line=(a,b)=>`<div class="dn-line"><span>${a}</span><b>${b}</b></div>`;
 const ledger=t=>t.tripId?'#/travel/'+encodeURIComponent(t.tripId)+'/plan/'+encodeURIComponent(t.stopId):'#/money/'+day(t).slice(0,7);
 function receipt(t){
   const m=t.meal;
   if(!m)return editor(t);
   const extra=bill(t)-total(m.dishes,d=>d.price);
   pop('Meal receipt',`<article class="dn-receipt">
     ${stamp(name(t)+' '+(m.dishes[0]?.name||''))}<h3>${esc(name(t))} ${score(m.rating)}</h3>
     <small>${esc([m.area,pretty(day(t)),t.tripId?'Travel':''].filter(Boolean).join(' · '))}</small>
     ${m.review?`<p>${esc(m.review)}</p>`:''}
     <div class="dn-lines">${m.dishes.map(d=>line(esc(d.name)+' '+score(d.rating),d.price?fmt(d.price):'')).join('')}
     ${extra>0&&extra<bill(t)?line('Rest of bill',fmt(extra)):''}</div>
     ${line('Original bill',fmt(bill(t)))}${saving(t)?line(esc(t.deal.method||'Discount'),'−'+fmt(saving(t))):''}
     <div class="dn-total">${line('Paid',fmt(cents(t.amount)))}</div>
     <small>Food · ${esc(accById(t.accountId)?.name||'No linked account')}</small>
     <div data-docs></div>
     <a href="${ledger(t)}" class="dn-text">${t.tripId?'Edit payment in Travel':'View month in Ledger'} →</a></article>
     <div role="alert"></div>
     <footer><button class="dn-text" data-edit>Edit visit</button><button class="tr-primary" data-repeat="${id(t)}">＋ Eat here again</button></footer>`);
   if(localDocs.ids(t).length)localDocs.bind(q('[data-docs]'),t,{readOnly:true});
   q('[data-edit]').onclick=()=>editor(t);
 }
 const number=(n,value='',ph='0',extra='')=>`<input name="${n}" type="number" inputmode="decimal" step=".01" min="0" max="999999999" placeholder="${ph}" value="${esc(value)}" ${extra}>`;
 const stars=(n,rating)=>`<div class="dn-stars" role="group" aria-label="${n} rating">
   ${repeat(5,i=>`<button type="button" aria-label="${i+1} stars" data-stars="${i+1}" aria-pressed="${i+1===rating}" class="${i<rating?'lit':''}">${star}</button>`)}
   <small>${rating?rating+' / 5':'Rate'}</small></div>`;
 const dish=(d={})=>`<div class="dn-dish">
    <input aria-label="Dish" name="dish" placeholder="Dish name" maxlength="100" value="${esc(d.name)}">
    ${number('price',d.price?d.price/100:'','₹ price','aria-label="Dish price"')}
    <button type="button" data-drop aria-label="Remove dish">×</button>
    ${stars('Dish',d.rating)}</div>`;
 function editor(old,repeatVisit){
   const prev=old||repeatVisit,m=prev?.meal,travel=!!old?.tripId;
   const places=group(all,place).slice(0,6).map(g=>g[0]);
   const source=old?old.accountId:repeatVisit?.accountId??db.settings.lastAcc;
   const value=old?bill(old):0;
   const dishes=old&&m?.dishes.length?m.dishes:[{}];
   const offers=db.offerWallet.filter(v=>v.tags.includes('food')&&!v.used&&(!v.expiry||v.expiry>=today())&&['flat','percent'].includes(v.type));
   const methods=['District','Swiggy Dineout','EazyDiner','Zomato'];
   pop(old?.meal?'Edit visit':old?'Review a meal':'Log a meal',`<form autocomplete="off">
     ${old&&!m?'<small>Already in Finance · This updates the original expense.</small>':''}
     <label>Restaurant<input name="restaurant" required maxlength="160" placeholder="Where did you eat?" value="${prev?esc(name(prev)):''}" ${travel?'readonly':''}></label>
     ${!old&&places.length?`<div class="dn-chips">${places.map(t=>`<button type="button" data-place="${id(t)}">${esc([name(t),t.meal.area].filter(Boolean).join(' · '))}</button>`).join('')}</div>`:''}
     <div class="tr-pair"><label>Area or city<input name="area" maxlength="90" placeholder="Optional" value="${esc(m?.area)}"></label>
       <label>Visit date<input name="day" type="date" value="${old?day(old):today()}" max="${today()}" required ${travel?'disabled':''}></label></div>
     <div class="dn-line"><b>Restaurant</b>${stars('Restaurant',old?.meal?.rating)}</div>
     <div class="dn-line dn-heading"><b>On the table</b><button type="button" class="dn-text" data-more>＋ Dish</button></div>
     <div class="dn-favourites" hidden></div>
     <div class="dn-dishes">${dishes.map(dish).join('')}</div>
     <label>Notes<input name="review" maxlength="500" placeholder="What would you come back for?" value="${esc(old?.meal?.review)}"></label>
     ${travel?`<div class="dn-paper">${line('Trip payment',fmt(cents(old.amount)))}<a href="${ledger(old)}" class="dn-text">Edit payment in Travel →</a></div>`:`
     <div class="dn-line dn-heading"><b>The bill</b><small>Includes tax &amp; tip</small></div>
     <div class="tr-pair"><label>Before discount (₹)${number('bill',value?value/100:'','Dish total')}</label>
       <label>Pay from<select name="account">${accOpts(source,()=>true,'No account')}</select></label></div>
     <div class="tr-pair"><label>Discount type<select name="mode"><option value="off">₹ off</option><option value="percent">% off</option><option value="paid">Amount paid</option></select></label>
       <label><span data-amount>Saved (₹)</span>${number('off',old&&saving(old)?saving(old)/100:'')}</label></div>
     <div class="dn-chips">${methods.map(x=>`<button type="button" data-app="${x}">${x}</button>`).join('')}</div>
     <label>Offer from<input name="app" maxlength="100" value="${esc(old?.deal?.method)}" placeholder="App, restaurant or other offer"></label>
     ${offers.length?`<div class="dn-chips">${offers.map((v,i)=>`<button type="button" data-offer="${i}">${esc(v.app)} · ${v.type==='flat'?esc(cash(v.value)):v.value+'%'} off${v.limit?' up to '+esc(cash(v.limit)):''}</button>`).join('')}</div>`:''}
     <div data-wallet class="vw-assist"></div><div data-docs></div>`}
     <div role="alert"></div>
     <footer><div aria-live="polite" class="dn-due"></div><button class="tr-primary" type="submit">${old?'Save changes':'Save meal'}</button></footer>
     ${old?.meal?`<div class="dn-delete"><button type="button" data-unlink>Remove review only</button>${travel?'':'<button type="button" class="tr-remove" data-remove>Delete meal &amp; expense</button>'}</div>`:''}
   </form>`);
   const form=q('form'),f=form.elements;
   const saveDocs=travel?null:localDocs.bind(q('[data-docs]'),old);
   if(!travel)window.voucherWallet.assist(q('[data-wallet]'),ctx,'food');
   const rating=el=>Number(el.querySelector('[aria-pressed=true]')?.dataset.stars)||0;
   const read=()=>[...form.querySelectorAll('.dn-dish')].map(el=>({
     name:el.querySelector('[name=dish]').value.trim(),price:cents(el.querySelector('[name=price]').value),rating:rating(el)
   })).filter(d=>d.name||d.price||d.rating);
   // Suggest only dishes from this branch, with the latest price as a hint.
   let suggestions=[],lastMatch,applied;
   function suggest(){
     const branch=key(f.restaurant.value)+'\n'+key(f.area.value);
     const ordered=new Set(read().map(d=>key(d.name)));
     const match=JSON.stringify([branch,...ordered]);
     if(match===lastMatch)return;
     lastMatch=match;
     const past=all.filter(t=>t!==old&&place(t)===branch);
     suggestions=group(past.flatMap(t=>t.meal.dishes),d=>key(d.name)).map(items=>({
       name:items[0].name,price:items[0].price,mean:avg(items.map(item=>item.rating).filter(Boolean))
     })).filter(d=>d.mean>=4&&!ordered.has(key(d.name))).sort((a,b)=>b.mean-a.mean).slice(0,5);
     const box=q('.dn-favourites');
     box.hidden=!suggestions.length;
     box.innerHTML=`<small>You liked these here</small><div class="dn-chips">${suggestions.map((d,i)=>
       `<button type="button" data-fav="${i}">＋ ${esc(d.name)} ${score(d.mean)} ${d.price?' · Last '+fmt(d.price):''}</button>`).join('')}</div>`;
   }
   const calculate=()=>{
     const sum=total(read(),d=>d.price);
     if(travel)return {full:value,paid:cents(old.amount),off:saving(old),sum};
     f.bill.placeholder=sum?(sum/100).toString():'Dish total';
     q('[data-amount]').textContent={percent:'Saved (%)',off:'Saved (₹)',paid:'Paid (₹)'}[f.mode.value];
     const full=f.bill.value?cents(f.bill.value):sum;
     if(applied){
       const v=applied;
       const amount=v.type==='flat'?cents(v.value):Math.min(Math.round(full*v.value/100),v.limit?cents(v.limit):full);
       f.off.value=full<cents(v.minimum)?'':Math.min(amount,full)/100;
     }
     const off=f.mode.value==='percent'?Math.round(full*cents(f.off.value)/10000):
       f.mode.value==='paid'?full-cents(f.off.value):cents(f.off.value);
     return {full,paid:full-off,off,sum};
   };
   function update(e){
     if(applied&&[f.off,f.mode,f.app].includes(e?.target))applied=null;
     suggest();
     const {paid,off}=calculate();
     q('.dn-due').innerHTML=paid<0||off<0?'Check amounts':`<strong>${fmt(paid)} paid</strong><small>${off?fmt(off)+' saved':'Food · Ledger'}</small>`;
     for(const b of form.querySelectorAll('[data-app]'))b.setAttribute('aria-pressed',key(b.dataset.app)===key(f.app.value));
     q('[role=alert]').textContent=applied&&!f.off.value?'Minimum bill '+cash(applied.minimum):'';
   }
   form.oninput=form.onchange=update;
   form.onclick=async e=>{
     const b=e.target.closest('button');
     if(!b||b.type!=='button')return;
     const data=b.dataset;
     if(data.stars){
       const group=b.parentNode,val=rating(group)===+data.stars?0:+data.stars;
       for(const child of group.querySelectorAll('button')){
         child.classList.toggle('lit',+child.dataset.stars<=val);
         child.setAttribute('aria-pressed',+child.dataset.stars===val);
       }
       group.querySelector('small').textContent=val?val+' / 5':'Rate';
     }else if(data.fav){
       const item=suggestions[data.fav];
       const empty=[...form.querySelectorAll('.dn-dish')].find(row=>
         !row.querySelector('[name=dish]').value&&!row.querySelector('[name=price]').value&&!rating(row));
       if(empty)empty.querySelector('[name=dish]').value=item.name;
       else q('.dn-dishes').insertAdjacentHTML('beforeend',dish({name:item.name}));
     }else if('more' in data){
       q('.dn-dishes').insertAdjacentHTML('beforeend',dish());
       q('.dn-dish:last-child input').focus();
     }else if('drop' in data)b.closest('.dn-dish').remove();
     else if(data.place){
       const t=db.txns[data.place];
       f.restaurant.value=name(t);f.area.value=t.meal.area;
     }else if(data.app){applied=null;f.app.value=data.app}
     else if(data.offer){
       const v=offers[data.offer],{full}=calculate();
       if(!full||full<cents(v.minimum))return error(v.minimum?'Minimum bill '+cash(v.minimum):'Enter the bill first.');
       applied=v;f.mode.value='off';f.app.value=v.app;
     }else if('remove' in data||'unlink' in data){
       const del='remove' in data;
       if(!await window.summerConfirm(del?'Delete meal and expense?':'Remove review?',
         del?'This reverses the payment and removes its discount, ratings and any attached receipts.':'The expense, receipts and discount will stay in Finance.',del?'Delete both':'Remove review'))return;
       const next={...old};delete next.meal;
       if(commit(old,del?null:next)){
         if(del&&localDocs.ids(old).length)localDocs.remove(localDocs.ids(old)).catch(()=>{});
         sheet.close();reload();toast(del?'Meal and expense deleted':'Review removed');
       }
       return;
     }else return;
     update();
   };
   let posting=false;
   form.onsubmit=async e=>{
     e.preventDefault();
     if(posting)return;
     const {sum,full,paid,off}=calculate(),dishes=read();
     if(!f.restaurant.value.trim())return error('Enter a restaurant.');
     if(dishes.some(d=>!d.name))return error('Name each dish with a price or rating.');
     if(!travel){
       if(applied&&full<cents(applied.minimum))return error('Minimum bill '+cash(applied.minimum));
       if(!full||sum>full)return error('Enter a bill at least as large as the dish total.');
       if(f.mode.value==='paid'&&!f.off.value)return error('Enter how much you paid.');
       if(off<0||paid<0||f.mode.value==='percent'&&+f.off.value>100)return error('The discount or payment cannot exceed the bill.');
       if(!off&&f.app.value.trim())return error('Add the discount or clear the offer name.');
     }
     const meal={area:f.area.value.trim(),rating:rating(q('.dn-stars')),dishes,review:f.review.value.trim()};
     const next=travel?{...old,meal,note:name(old)}:{...old,id:old?.id||uid(),type:'out',cat:'Food',meal,
       note:f.restaurant.value.trim(),amount:paid/100,accountId:f.account.value,
       at:old&&day(old)===f.day.value&&old.at!=null?old.at:new Date(f.day.value+'T00:00').getTime()};
     if(!travel){
       delete next.deal;
       if(off)next.deal={usual:full/100,scope:'ledger',method:f.app.value.trim()||'Restaurant'};
     }
     posting=true;
     try{
       if(!(travel?commit(old,next):await saveDocs(next,()=>commit(old,next))))return;
       sheet.close();view='Visits';search.value='';period.value='';reload();
       toast(old?'Visit updated':off?'Meal logged · '+cash(off/100)+' saved':'Meal logged');
     }finally{posting=false}
   };
   update();
 }
 root.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b)return;
   const d=b.dataset;
   if(d.tab){view=d.tab;draw()}
   if('log' in d)editor();
   if('clear' in d){search.value=period.value='';draw()}
   if(d.open)receipt(db.txns[d.open]);
   if(d.repeat)editor(null,db.txns[d.repeat]);
 });
 search.oninput=period.onchange=draw;
 reload();
 if(action==='visit'){
   const t=db.txns.find(t=>eligible(t)&&encodeURIComponent(t.id)===token);
   if(t)receipt(t);
   history.replaceState(null,'','#/restaurants');
 }
}
return {mount,validate,eligible,route,href};
})();
