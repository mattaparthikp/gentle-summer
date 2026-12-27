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
const scene=`<svg class="dn-scene" aria-hidden="true" viewBox="0 0 370 184">
  <defs>
   <linearGradient id="dn-sky" x2="0" y2="1"><stop stop-color="#f2955b"/><stop offset="1" stop-color="#ffe6a2"/></linearGradient>
   <pattern id="dn-cloth" width="14" height="14" patternUnits="userSpaceOnUse"><path fill="#ffebc8" d="M0 0h14v14H0z"/><path stroke="#d75738" opacity=".36" stroke-width="7" d="M4 0v14M0 4h14"/></pattern>
  </defs>
  <path fill="#19483c" d="M0 0h370v184H0z"/>
  <path fill="#11392f" d="M0 0h210v184H0z"/>
  <path fill="url(#dn-sky)" d="M192 0h178v141H192z"/>
  <circle fill="#fff3ba" cx="286" cy="76" r="29"/>
  <path fill="#e98250" d="M192 106l24-14 12 3 36-9 21 9 29-14 56-8v56H192z"/>
  <path fill="#bb603e" d="M193 86h23v13h17V78h3v21h9V88h20v24h34V95h18V62h24v32h29v35H193z"/>
  <path fill="#784338" d="M192 101h22V90h14v14h28V97h11v10h22V96h9v7h41V82h31v47H192z"/>
  ${repeat(11,i=>`<path fill="#ffcb76" d="M${205+i*15} 110h4v6h-4z"/>`)}
  <path stroke="#16382e" stroke-width="6" d="M195 0v144M240 0v128M315 0v126M187 123h183"/>
  <path fill="#0c2a23" d="M184 36h186v12H184z" opacity=".26"/>
  ${repeat(9,i=>`<path fill="${i%2?'#fff1cc':'#e25839'}" d="M${182+i*22} 0h22l-7 33q-11 14-22 0z"/><path fill="#5b2e1e" opacity=".18" d="M${175+i*22} 29h22v4q-11 14-22 0z"/>`)}
  <path stroke="#20372e" stroke-width="1.7" d="M223 0v54"/><circle cx="223" cy="64" r="7" fill="#fff2ad"/>
  <path fill="#23483c" d="M206 62q16-29 34 0Z"/><path d="M206 62h34" stroke="#fbb05e" stroke-width="2"/>
  <path fill="#1d5344" d="M370 39q-29 4-25 37-26-8-22 22-20 1-15 32h62z"/>
  ${repeat(12,i=>`<ellipse cx="${323+i*4}" cy="${116-i*6}" transform="rotate(${i%2?45:-45} ${323+i*4} ${116-i*6})" rx="6" ry="16" fill="${['#618555','#367059','#123a33'][i%3]}"/>`)}
  <path fill="#0c2a25" d="M178 122h192v62H178z"/>
  <ellipse fill="url(#dn-cloth)" cx="295" cy="181" rx="119" ry="44"/>
  <ellipse fill="#7a3f33" opacity=".35" cx="278" cy="163" rx="62" ry="10"/>
  <ellipse fill="#fff3cc" cx="276" cy="157" rx="55" ry="11"/>
  <ellipse fill="#be5230" cx="276" cy="134" rx="46" ry="11"/>
  <path fill="#ffbf51" d="M235 135q3-9 13-8 7-9 17-5 9-11 19-1 15-4 20 7 9-3 13 7z"/>
  ${repeat(16,i=>`<ellipse cx="${248+(i*17)%58}" cy="${126+(i*7)%11}" rx="3.4" ry="1.7" fill="${['#fff4c2','#549451','#cc572f'][i%3]}"/>`)}
  <path fill="#d56434" d="M230 134q46 12 92 0-9 29-46 29t-46-29"/>
  <path fill="#a83820" d="M230 134q8 28 46 29 12 0 20-4-45 0-46-21Z"/>
  <path d="M233 139q44 11 86 0" stroke="#ffda89" stroke-width="2"/>
  <g class="dn-steam" stroke="#fff7cb" stroke-width="2.6" fill="none"><path d="M264 112c8-8-7-10 0-19m13 15c9-10-9-12 0-25m12 28c7-7-5-10 1-17"/></g>
  <path fill="#fff0c3" d="M332 121h22l-2 29q-9 5-18 0z"/><path fill="#ef883c" d="M334 126h18l-2 22h-14z"/>
  <path stroke="#fffcde" stroke-width="3" d="M343 136l6-27 9-3"/><circle cx="335" cy="119" r="7" fill="#e3e780" stroke="#88ad65" stroke-width="2"/>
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
 root.innerHTML=`<header class="xp-hero dn-hero">${scene}<div><h1>Table diary</h1><p>Where to go. What to order.</p><button data-log>＋ Log a meal</button></div></header>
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
