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
// The order split belongs to the expense, so removing a review never changes wishlist progress.
const edge=t=>t.foodOrder?.edge||0;
const offer=t=>saving(t)-edge(t);
const provider=t=>t.foodOrder?.platform||t.deal?.method||'Restaurant';
const credit=t=>t.foodOrder?edge(t):saving(t);
const rank=n=>Number.isInteger(n)&&n>=0&&n<=5;
function validate(t){
  const m=t.meal,o=t.foodOrder;
  if(o!=null){
    if(!eligible(t)||typeof o.platform!=='string'||!o.platform.trim()||o.platform.length>100||
       !Number.isSafeInteger(o.edge)||o.edge<0||!Number.isSafeInteger(saving(t))||o.edge>saving(t)||
       !(bill(t)>0)||t.amount<0)throw Error('Invalid food order');
    if(m==null)return;
  }
  if(!eligible(t)||typeof t.id!=='string'||!day(t)||!Number.isSafeInteger(bill(t))||bill(t)<=0||
     !Number.isSafeInteger(cents(t.amount))||t.amount<0||saving(t)<0||!rank(m.rating)||
     ![t.note,m.area,m.review].every(s=>typeof s==='string')||!t.note.trim()||
     !Array.isArray(m.dishes)||m.dishes.some(d=>!d||typeof d.name!=='string'||!d.name.trim()||
       !rank(d.rating)||!Number.isSafeInteger(d.price)||d.price<0||
       (d.menuPrice!=null&&(!o||!Number.isSafeInteger(d.menuPrice)||d.menuPrice<0))))throw Error('Invalid dining entry');
}
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const star=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 6.5 7 1-5 5 1.3 7L12 18l-6.3 3.5 1.3-7-5-5 7-1Z"/></svg>`;
const score=n=>n?`<b class="dn-star">${star}${+n.toFixed(1)}</b>`:'';
// A table for two on the terrace. The page palette supplies the paper and ink.
const scene=`<svg class="dn-scene" aria-hidden="true" viewBox="0 0 240 194">
 <defs>
  <g id="dn-chair" stroke-width="2.4">
   <path d="M14 71C18 54 16 35 9 16 5 5 10 0 18 1c11 1 19 14 19 33l1 8M3 74c5-15 7-29 4-42L2 12Q0 2 11 1"/>
   <path stroke-width="1.65" d="M18 38c-1-10-5-24-1-27 6-6 15 15 14 26M14 28c5 4 12 3 17 1M15 32c7 3 11 3 16 1"/>
   <path d="m56 71-5-28m-1 35c1-12-3-26-6-31M12 57q13 9 32 3M8 54l8-2m31 3 4-3"/>
   <path fill="var(--linen)" d="M9 40c11-4 29-6 41-2 8 3 5 7-4 9-15 3-34 2-37-3Z"/>
   <path stroke-width="1" d="M10 42q20 6 42-1M19 39l-2 3m7-4-2 5m6-5-2 5m6-5-2 5m7-5-2 4"/>
  </g>
  <g id="dn-glass">
   <path stroke-width="1.6" fill="var(--linen)" d="M-5-16Q0-18 5-16C7-2-6-4-5-16Z"/>
   <path stroke-width="1.4" d="M0-7v7m-4 0 8-.4"/>
   <path stroke="none" fill="var(--clay)" d="M-4-13q4 1 8 0-3 9-8 0"/>
  </g>
 </defs>
 <!-- The last light on the water -->
 <path class="dn-day" stroke="none" fill="var(--clay)" d="M54 79C47 66 56 49 72 49c17 0 24 16 18 30Z"/>
 <g class="dn-night" stroke="none" fill="#ffdda0">
  <path d="M76 36c-9 15 3 27 15 24-7 11-26 8-28-6-1-8 4-16 13-18"/>
  <path d="m44 52 1-5 1 5 4 1-4 1-1 5-1-5-4-1Zm60 6 1-3 1 3 3 1-3 1-1 3-1-3-3-1Z"/>
  <circle cx="90" cy="29" r="1.5"/><circle cx="54" cy="32" r="1.2"/><circle cx="124" cy="63" r="1.1"/>
 </g>
 <path stroke="none" fill="currentColor" opacity=".105" d="M119 79c25-2 33-15 50-14 19 1 36-23 73-23Q298 42 346 24v55Z"/>
 <path opacity=".63" stroke-width="1.15" d="M27 80q61-2 117 0m7 0 196-1M128 78c24-3 25-11 42-10s30-13 48-13q16 0 26-7t49-7 55-9M61 84l22-.3m-33 4 19-1m5 0h17m-27 4 15 .2m-10 4h6M189 85l30-1m4 0h9m-33 6 20-.3M16 92l25-1m-11 5h8"/>
 <path class="dn-day" stroke-width="1.65" d="M82 30q4-2 8 3 1-6 7-7m5 15q3-2 6 1 1-3 5-4"/>
 <!-- Olive bough -->
 <path stroke-width="2" d="M304-46Q268-8 243 4c-16 8-29 9-43 9-30 0-52 8-69 20m86-21c-13 5-16 18-36 27m-15-22-17-6"/>
 <path fill="currentColor" stroke="none" d="M224 11q-19-3-24-15 18 0 24 15M213 13c4 11 13 14 24 13-6-9-14-13-24-13m-13 1q-22-1-26-15 17 3 26 15m-15 0q-11 15-27 16 10-13 27-16m-36-3q-12-11-27-5 6 6 27 5m7 10q-15-10-29-3 9 6 29 3m-19 9q-14-5-22 5 11 3 22-5m7-3q-2 15-19 22 4-15 19-22m63-8q1 12 19 21-3-16-19-21m-9 10q-12 0-23 5 7-11 23-5m-4 3q2 11-6 22-3-12 6-22m-10 6c-13 1-16 5-21 12 9 0 15-4 21-12"/>
 <path stroke-width="5.2" d="m167 19-2 2m38 12 2 4m-51-9-2 3"/>
 <!-- Bentwood chairs and linen -->
 <path opacity=".46" stroke-width="1.2" d="M20 164l46-2m-31 6 64-3m-37 5 34-1m-1-8 49-1m-36 5 27-1m9 2 52-3m-21 5 46-2m-33 6 15-1m-162 4 13-1"/>
 <use href="#dn-chair" transform="translate(28 93) rotate(-5 26 40)"/>
 <use href="#dn-chair" transform="translate(222 96) scale(-1 1) rotate(-3 26 40)"/>
 <path stroke-width="3" d="m120 132-1 21q-1 9-18 11m25-32q-3 29 18 32m-23-10-3 15"/>
 <path fill="var(--linen)" stroke-width="2.05" d="M82 114c4-9 72-9 83-2 4 3 5 18 13 28l-9 1-3 7-10-2-6 3-9-4c-12-2-27 4-39 1l-5 5-10-5-6 1-2-6-8-2q9-10 11-25Z"/>
 <path stroke-width="1.45" d="M83 114c11 7 55 7 77 2m-68 3-5 26m10 4 1-13m59-17 4 20m2-22 6 21m-57-16-1 8m29-10 2 24m-64-7 5-9m65 16 4 1"/>
 <path stroke-width="1.7" d="M124 106c1-12-2-20-5-26m5 18c0-6 5-11 10-13"/>
 <path fill="currentColor" d="M124 96q-10 0-12-9 9 3 12 9m1 3q3-8 12-7-2 5-12 7m-6 2 9-1c-4 6 5 12-4 13-10 0-1-8-5-12"/>
 <path stroke="none" fill="var(--clay)" d="M119 84c-8-1-10-9-4-8 1-6 6-4 6-1 6-3 7 5-2 9m13 4c-3-7 1-9 3-6 5-4 7 4-3 6"/>
 <use href="#dn-glass" transform="translate(103 114) rotate(-4)"/>
 <use href="#dn-glass" transform="translate(146 113) rotate(3)"/>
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
const bag=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l2 13H3L5 8Zm3 2V6a4 4 0 0 1 8 0v4M9 14q3 5 6 0"/></svg>`;
const tray=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 17h20M4 17a8 8 0 0 1 16 0M12 9V6m-2 0h4M5 20h14"/></svg>`;
function mount(ctx,action,token,draft){
 const {db,esc,cash,main,today,accOpts,accById,uid,applyTxn,addTxn,removeTxn,toast,save}=ctx;
 const fmt=n=>esc(cash(n/100));
 const pretty=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:d.slice(0,4)===today().slice(0,4)?undefined:'numeric'});
 const total=(list,fn)=>list.reduce((sum,t)=>sum+fn(t),0);
 const avg=nums=>nums.reduce((a,b)=>a+b,0)/(nums.length||1);
 const root=document.createElement('section');
 root.className='xp dn';
 if(!draft)main.replaceChildren(root);
 root.innerHTML=`<header class="xp-hero dn-hero">${scene}<div><h1>Savour</h1><p>Plates worth repeating.</p><button data-log>＋ Log a meal</button></div></header>
  <div class="dn-offers">${window.voucherWallet.link(ctx,'food')||'<a class="dn-text" href="#/vouchers/food">Food offers →</a>'}</div>
  <div class="dn-stats"></div>
  <nav aria-label="Dining views">${['Visits','Places','Dishes','Savings'].map(v=>`<button data-tab="${v}">${v==='Visits'?'Meals':v}</button>`).join('')}</nav>
  <div class="dn-tools"><input type="search" placeholder="Restaurant, dish or app" aria-label="Search meals"><select aria-label="Period"><option value="">All time</option></select></div>
  <div class="dn-filter" role="group" aria-label="Meal type" hidden>
    <button data-kind="all">All meals</button><button data-kind="out">${tray} Dining out</button><button data-kind="in">${bag} Orders</button>
  </div>
  <div class="dn-body"></div>
  <dialog class="tr-sheet dn-sheet" aria-labelledby="dn-title"></dialog>`;
 const $=s=>root.querySelector(s), sheet=$('dialog'), q=s=>sheet.querySelector(s);
 const period=$('.dn-tools select'),search=$('[type=search]');
 let view='Visits',kind='all',all,pending,filtered;
 const batch=6;
 let limit=batch;
 function page(items,row){
   const more=Math.min(batch,items.length-limit);
   return items.slice(0,limit).map(row).join('')+(items.length<=batch?'':`<div class="dn-pages">
     <span>${Math.min(limit,items.length)} of ${items.length}</span>
     ${limit>batch?'<button data-less>Show fewer</button>':''}
     ${more>0?`<button data-next>Show ${more} more ↓</button>`:''}</div>`);
 }
 function reload(){
   const list=db.txns.filter(eligible).sort((a,b)=>day(b).localeCompare(day(a))||b.created-a.created);
   all=list.filter(t=>t.meal);
   if(draft)return;
   if(!all.some(t=>t.foodOrder))kind='all';
   $('.dn-filter').hidden=!all.some(t=>t.foodOrder);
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
    <span><small>${t.foodOrder?`<span class="dn-delivery">${bag} ${esc(provider(t))}</span> · `:''}${pretty(day(t))}${t.tripId?' · Travel':''}${m.area?' · '+esc(m.area):''}</small>
    <strong>${esc(name(t))} ${score(m.rating)}</strong>
    <span class="dn-items">${m.dishes.map(d=>esc(d.name)).join(' · ')||esc(m.review)||'View receipt'}</span></span>
    <span class="dn-cost">${fmt(cents(t.amount))}${saving(t)?`<small>${fmt(saving(t))} off</small>${t.foodOrder?'':`<small>${esc(provider(t))}</small>`}`:''}</span></button>`;
 }
 function ranks(){
   const dishes=view==='Dishes';
   const rows=dishes?filtered.flatMap(t=>t.meal.dishes.map(d=>({t,d}))):filtered.map(t=>({t,d:t.meal}));
   const groups=group(rows,({t,d})=>place(t)+(dishes?'\n'+key(d.name):'')).map(items=>{
     const {t,d}=items[0],ratings=items.map(x=>x.d.rating).filter(Boolean);
     return {t,d,items,mean:avg(ratings)};
   }).sort((a,b)=>b.mean-a.mean||b.items.length-a.items.length);
   return page(groups,({t,d,items,mean})=>{
     const visits=[...new Set(items.map(i=>i.t))];
     const fav=visits.flatMap(x=>x.meal.dishes).filter(x=>x.rating>=4).sort((a,b)=>b.rating-a.rating)[0];
     const meta=dishes?[name(t),t.meal.area,count(items.length,'order'),d.price?'Last '+cash(d.price/100):'']:
       [t.meal.area,count(visits.length,'meal'),cash(total(visits,x=>cents(x.amount))/100)+' paid'];
     return `<details class="dn-group"><summary>${stamp(dishes?d.name:name(t))}<span><strong>${esc(dishes?d.name:name(t))}</strong><small>${esc(meta.filter(Boolean).join(' · '))}</small>
       ${!dishes&&fav?`<span class="dn-again">Order again · ${esc(fav.name)}</span>`:''}</span>${score(mean)||'<small>Unrated</small>'}</summary>
       <button class="dn-text" data-repeat="${id(t)}">＋ ${t.foodOrder?'Order again from':'Another visit to'} ${esc(name(t))}</button>${visits.map(ticket).join('')}</details>`;
   })||'<p class="dn-center">No dishes recorded for these meals yet.</p>';
 }
 const wishLink='<a class="dn-text" href="#/money/reserve/wishlist">View wishlist →</a>';
 const split=(coupon,skill)=>`<div class="dn-split">
   <div><span>App offers</span><b>${fmt(coupon)}</b></div><div><span>Your edge</span><b>${fmt(skill)}</b></div>
   <i aria-hidden="true" style="--offer:${100*coupon/(coupon+skill||1)}%"></i></div>`;
 // Optional restaurant quotes are observational. Only the app price enters the bill.
 const paired=d=>d.price>0&&d.menuPrice!=null;
 const difference=n=>n===0?'Same price':fmt(Math.abs(n))+(n>0?' more':' less');
 const menuDelta=n=>`<b class="${n>0?'dn-higher':n<0?'dn-lower':''}">${difference(n)}</b>`;
 function menuComparison(orders){
   const pairs=orders.flatMap(t=>t.meal.dishes.filter(paired));
   if(!pairs.length)return '';
   const menu=total(pairs,d=>d.menuPrice),app=total(pairs,d=>d.price);
   const complete=orders.filter(t=>t.meal.dishes.length&&t.meal.dishes.every(paired));
   const net=total(complete,t=>cents(t.amount)-total(t.meal.dishes,d=>d.menuPrice));
   return `<section class="dn-paper dn-compare">
     <div class="dn-line"><strong>App vs restaurant</strong>${menuDelta(app-menu)}</div>
     <small>${pairs.length} ${pairs.length===1?'dish':'dishes'} compared · Before fees and discounts</small>
     <div class="dn-menu-bars">${[['App',app],['Menu',menu]].map(([label,n])=>
       `<span>${label}</span><i aria-hidden="true"><i style="width:${n/Math.max(app,menu)*100}%"></i></i><b>${fmt(n)}</b>`).join('')}</div>
     ${complete.length?`<div class="dn-line dn-heading"><span>Paid vs menu</span>${menuDelta(net)}</div>
       <small>After fees and discounts · ${count(complete.length,'order')} with all dishes priced</small>`:''}
   </section>`;
 }
 function savings(){
   const wins=filtered.filter(t=>saving(t)>0);

   const sum=total(filtered,saving),orders=filtered.filter(t=>t.foodOrder);
   const comparison=menuComparison(orders);
   if(!wins.length)return comparison||'<p class="dn-center">No discounts on these meals yet.</p>';
   const groups=group(wins,t=>(t.foodOrder?'in:':'out:')+key(provider(t))).sort((a,b)=>total(b,saving)-total(a,saving));
   return `<section class="dn-paper dn-breakdown"><div class="dn-line"><strong>Bill discounts</strong><strong>${fmt(sum)}</strong></div>
    <p>${Math.round(sum/total(filtered,bill)*1000)/10}% off across ${count(filtered.length,'meal')}.</p>
    ${orders.length?`<div class="dn-line dn-heading"><b>Ordered in</b><small>${count(orders.length,'order')}</small></div>
      ${split(total(orders,offer),total(orders,edge))}
      <p>Only your edge goes toward wishes on orders.${orders.length===filtered.length?'':' Dine-out discounts count in full.'}</p>`:''}
    <div class="dn-line"><strong>${fmt(total(wins,credit))} toward wishes</strong>${wishLink}</div></section>`+comparison+
   page(groups,items=>{
    const saved=total(items,saving),ordered=!!items[0].foodOrder;
    return `<details class="dn-group"><summary><span><strong>${esc(provider(items[0]))}</strong><small>${count(items.length,ordered?'order':'visit')} · ${Math.round(100*saved/total(items,bill))}% off on average</small>
     ${ordered?`<span class="dn-again">${fmt(total(items,edge))} from your edge</span>`:''}
     <i><i style="width:${100*saved/sum}%"></i></i></span><strong>${fmt(saved)}</strong></summary>${items.map(ticket).join('')}</details>`;
   });
 }
 function draw(extend=false){
   if(extend!==true)limit=batch;
   const term=key(search.value);
   const matches=t=>kind==='all'||(kind==='in')===!!t.foodOrder;
   root.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===kind));
   filtered=all.filter(t=>matches(t)&&day(t).startsWith(period.value)&&key([name(t),t.meal.area,t.foodOrder?.platform,t.deal?.method,t.meal.review,...t.meal.dishes.map(d=>d.name)].join(' ')).includes(term));
   $('.dn-tools').hidden=!all.length;
   $('.dn-stats').hidden=!all.length;
   $('.dn-stats').innerHTML=`<div>${kind==='in'?'Orders':kind==='out'?'Visits':'Meals'}<b>${filtered.length}</b></div><div>Paid<b>${fmt(total(filtered,t=>cents(t.amount)))}</b></div><div>Saved<b>${fmt(total(filtered,saving))}</b></div>`;
   root.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===view));
   const imports=pending.filter(t=>matches(t)&&day(t).startsWith(period.value)&&key(name(t)).includes(term));
   $('.dn-body').innerHTML=`${view==='Visits'&&imports.length?`<details class="dn-import"><summary>Already in Finance · ${imports.length} <b>Add reviews</b></summary>
      <small>These expenses are already paid. Reviewing one won’t create a second charge.</small>
      ${imports.map(t=>`<button data-open="${id(t)}"><span>${esc(name(t))}<small>${pretty(day(t))} · ${t.tripId?'Travel':'Food'}</small></span>${fmt(cents(t.amount))}</button>`).join('')}</details>`:''}
    <div class="dn-list">${!filtered.length?all.length?'<button class="dn-text" data-clear>No meals found · Clear filters</button>':
     `<button class="dn-empty" data-log>${stamp('cafe')}<strong>What did you have?</strong><span>Rate a night out or a favourite takeaway.</span><b>Log your first meal →</b></button>`:
     view==='Visits'?page(filtered,ticket):view==='Savings'?savings():ranks()}</div>`;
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
     if(next?.meal||next?.foodOrder)validate(next);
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
   return error('Couldn’t save this meal. Check storage and try again.');
 }
 const line=(a,b)=>`<div class="dn-line"><span>${a}</span><b>${b}</b></div>`;
 const ledger=t=>t.tripId?'#/travel/'+encodeURIComponent(t.tripId)+'/plan/'+encodeURIComponent(t.stopId):'#/money/'+day(t).slice(0,7);
 function receipt(t){
   const m=t.meal;
   if(!m)return editor(t);
   const extra=bill(t)-total(m.dishes,d=>d.price);
   pop(t.foodOrder?'Order receipt':'Meal receipt',`<article class="dn-receipt">
     ${stamp(name(t)+' '+(m.dishes[0]?.name||''))}<h3>${esc(name(t))} ${score(m.rating)}</h3>
     <small>${esc([t.foodOrder?.platform,m.area,pretty(day(t)),t.tripId?'Travel':''].filter(Boolean).join(' · '))}</small>
     ${m.review?`<p>${esc(m.review)}</p>`:''}
     <div class="dn-lines">${m.dishes.map(d=>line(esc(d.name)+' '+score(d.rating),d.price?fmt(d.price):'')+
       (d.menuPrice!=null?`<small class="dn-quote">Menu ${fmt(d.menuPrice)}${paired(d)?' · '+difference(d.price-d.menuPrice)+' in app':''}</small>`:'')).join('')}
     ${extra>0&&extra<bill(t)?line('Rest of bill',fmt(extra)):''}</div>
     ${line('Original bill',fmt(bill(t)))}${offer(t)?line(t.foodOrder?'App discount':esc(provider(t)),'−'+fmt(offer(t))):''}
     ${edge(t)?line('Your edge','−'+fmt(edge(t))):''}
     <div class="dn-total">${line('Paid',fmt(cents(t.amount)))}</div>
     <small>Food · ${esc(accById(t.accountId)?.name||'No linked account')}</small>
     ${t.foodOrder&&credit(t)?`<div class="dn-reward"><span>${fmt(credit(t))} toward wishes</span>${wishLink}</div>`:''}
     ${t.foodOrder?menuComparison([t]):''}
     <div data-docs></div>
     <div class="gs-links">${summerMaps.link([name(t),m.area].filter(Boolean).join(', '))}
     <a href="${ledger(t)}" class="dn-text">${t.tripId?'Edit payment in Travel':'View month in Ledger'} →</a></div></article>
     <div role="alert"></div>
     <footer><button class="dn-text" data-edit>Edit ${t.foodOrder?'order':'visit'}</button><button class="tr-primary" data-repeat="${id(t)}">${t.foodOrder?'＋ Order again':'＋ Eat here again'}</button></footer>`);
   if(localDocs.ids(t).length)localDocs.bind(q('[data-docs]'),t,{readOnly:true});
   q('[data-edit]').onclick=()=>editor(t);
 }
 const number=(n,value='',ph='0',extra='')=>`<input name="${n}" type="number" inputmode="decimal" step=".01" min="0" max="999999999" placeholder="${ph}" value="${esc(value)}" ${extra}>`;
 const stars=(n,rating)=>`<div class="dn-stars" role="group" aria-label="${n} rating">
   ${repeat(5,i=>`<button type="button" aria-label="${i+1} stars" data-stars="${i+1}" aria-pressed="${i+1===rating}" class="${i<rating?'lit':''}">${star}</button>`)}
   <small>${rating?rating+' / 5':'Rate'}</small></div>`;
 const dish=(d={})=>`<div class="dn-dish">
    <input aria-label="Dish" name="dish" placeholder="Dish name" maxlength="100" value="${esc(d.name)}">
    <label class="dn-app-price"><span>App price (₹)</span>${number('price',d.price?d.price/100:'','₹ price','aria-label="Dish price"')}</label>
    <button type="button" data-drop aria-label="Remove dish">×</button>
    <label class="dn-menu-price">Restaurant (₹)${number('menuPrice',d.menuPrice!=null?d.menuPrice/100:'','Optional','disabled')}</label>
    <small class="dn-delta" aria-live="polite"></small>
    ${stars('Dish',d.rating)}</div>`;
 function editor(old,repeatVisit,pick){
   const prev=old||repeatVisit||pick&&{note:pick.title,meal:{area:[pick.area,pick.city].filter(Boolean).join(', ').slice(0,90)}},m=prev?.meal,travel=!!old?.tripId;
   const places=group(all,place).map(g=>g[0]);
   const source=old?old.accountId:repeatVisit?.accountId??draft?.account??db.settings.lastAcc;
   const value=old?bill(old):cents(draft?.usual||draft?.paid||0);
   // Reorder the dishes, never the previous prices, ratings or discounts.
   const dishes=old&&m?.dishes.length?m.dishes:
     repeatVisit?.foodOrder&&m.dishes.length?m.dishes.map(({name})=>({name})):[{}];
   const offers=db.offerWallet.filter(v=>v.tags.includes('food')&&!v.used&&(!v.expiry||v.expiry>=today())&&['flat','percent'].includes(v.type));
   const methods=['District','Swiggy Dineout','EazyDiner','Zomato'];
   let order=prev?!!prev.foodOrder:kind==='in';
   const platforms=['Swiggy','Zomato','Ownly'];
   const custom=prev?.foodOrder?.platform;
   if(custom&&!platforms.includes(custom))platforms.push(custom);
   pop(old?.meal?'Edit visit':old?'Review a meal':'Log a meal',`<form autocomplete="off">
     <div class="dn-switch" role="group" aria-label="Meal type">
       <button type="button" data-channel="out">${tray} Dining out</button>
       <button type="button" data-channel="in">${bag} Ordering in</button>
     </div>
     <fieldset data-order>
       <legend>Ordered through</legend>
       <div class="dn-chips">${platforms.map(x=>`<button type="button" data-platform="${esc(x)}">${esc(x)}</button>`).join('')}
        <button type="button" data-custom>Other</button></div>
       <input name="platform" aria-label="Ordering app" maxlength="100" placeholder="App or restaurant website" value="${esc(custom)}" required>
     </fieldset>
     ${old&&!m?'<small>Already in Finance · This updates the original expense.</small>':''}
     <div class="dn-place">
       <label for="dn-place">Restaurant</label>
       ${!old&&places.length?`<label class="dn-recent">
         <select aria-label="Recent restaurants" name="recent" class="pk-native">
          <option value="" hidden>↺ Recent · ${places.length}</option>
          ${places.map((t,i)=>`<option value="${i}">${esc([name(t),t.meal.area].filter(Boolean).join(' · '))}</option>`).join('')}
         </select></label>`:''}
       <input id="dn-place" name="restaurant" required maxlength="160" placeholder="Restaurant name" value="${prev?esc(name(prev)):esc(draft?.name)}" ${travel?'readonly':''}>
     </div>
     <div data-restaurant-map></div>
     <div class="tr-pair"><label>Area or city<input name="area" maxlength="90" placeholder="Optional" value="${esc(m?.area)}"></label>
       <label><span data-date>Visit date</span><input name="day" type="date" value="${old?day(old):draft?.day||today()}" max="${today()}" required ${travel?'disabled':''}></label></div>
     <div class="dn-line"><b>Rate the restaurant</b>${stars('Restaurant',old?.meal?.rating)}</div>
     <div class="dn-line dn-heading"><b data-items>On the table</b><button type="button" class="dn-text" data-more>＋ Dish</button></div>
     <button type="button" data-compare aria-pressed="false">Compare restaurant prices</button>
     <div class="dn-favourites" hidden></div>
     ${pick?.dish?`<small>On your list · ${esc(pick.dish)}</small>`:''}
     <div class="dn-dishes">${dishes.map(dish).join('')}</div>
     <label>Notes<input name="review" maxlength="500" placeholder="What would you come back for?" value="${esc(old?.meal?.review)}"></label>
     ${travel?`<div class="dn-paper">${line('Original bill',fmt(value))}${line('Trip payment',fmt(cents(old.amount)))}<a href="${ledger(old)}" class="dn-text">Edit payment in Travel →</a></div>`:`
     <div class="dn-line dn-heading"><b>The bill</b><small>Include fees &amp; taxes</small></div>
     <div class="tr-pair"><label>Bill (₹)${number('bill',value?value/100:'','Dish total')}</label>
       <label>Pay from<select name="account">${accOpts(source,()=>true,'No account')}</select></label></div>`}
     <button class="m-compare" type="button" aria-controls="dn-discount"></button>
     <fieldset id="dn-discount" hidden disabled>
     ${travel?'':`
     <fieldset data-out>
     <div class="tr-pair"><label>Discount type<select name="mode"><option value="off">₹ off</option><option value="percent">% off</option><option value="paid">Amount paid</option></select></label>
       <label><span data-amount>Saved (₹)</span>${number('off',old&&saving(old)?saving(old)/100:'')}</label></div>
     <div class="dn-chips">${methods.map(x=>`<button type="button" data-app="${x}">${x}</button>`).join('')}</div>
     <label>Offer from<input name="app" maxlength="100" value="${esc(old?.deal?.method)}" placeholder="App, restaurant or other offer"></label>
     </fieldset>`}
     <fieldset data-order class="dn-prices">
      ${travel?'':`<div class="tr-pair">
        <label>You paid (₹)<span data-auto-paid>Auto</span>${number('paid',old?old.amount:'')}</label>
        <label>App discount (₹)<span data-auto-offer>Auto</span>${number('coupon',old?offer(old)/100:'')}</label>
      </div><small class="dn-hint">Enter either amount. Savour calculates the other.</small>`}
      <div class="dn-edge">
       <label>Your edge (₹)${number('edge',old&&edge(old)?edge(old)/100:'')}</label>
       <small>Only the extra you saved beyond the app discount goes toward your wishlist.</small>
       <div data-progress></div>
      </div>
     </fieldset>
     ${travel?'':`${offers.length?`<div class="dn-chips">${offers.map((v,i)=>`<button type="button" data-offer="${i}">${esc(v.app)} · ${v.type==='flat'?esc(cash(v.value)):v.value+'%'} off${v.limit?' up to '+esc(cash(v.limit)):''}</button>`).join('')}</div>`:''}
     <div data-wallet class="vw-assist"></div>`}
     </fieldset>
     ${travel?'':'<div data-docs></div>'}
     <div role="alert"></div>
     <footer><div aria-live="polite" class="dn-due"></div><button class="tr-primary" type="submit">${old?'Save changes':'Save meal'}</button></footer>
     ${old?.meal||old?.foodOrder?`<div class="dn-delete">${old.meal?'<button type="button" data-unlink>Remove review only</button>':''}${travel?'':'<button type="button" class="tr-remove" data-remove>Delete meal &amp; expense</button>'}</div>`:''}
   </form>`);
   const form=q('form'),f=form.elements;
   const where=()=>[f.restaurant.value,f.area.value].filter(Boolean).join(', ');
   if(travel)q('[data-restaurant-map]').innerHTML=summerMaps.link(where(),'Find on Google Maps');
   else summerMaps.finder(q('[data-restaurant-map]'),where,hit=>{
     f.restaurant.value=hit.name.slice(0,160);f.area.value=hit.area.slice(0,90);
     f.restaurant.dispatchEvent(new Event('input',{bubbles:true}));
   },'Find restaurant');
   // Keep the app independent of coupons. A full-price order still has a platform.
   let customApp=false,compare=dishes.some(d=>d.menuPrice!=null);
   function menuUI(){
     const active=order&&compare;
     q('[data-compare]').hidden=!order;
     q('[data-compare]').setAttribute('aria-pressed',active);
     q('.dn-dishes').classList.toggle('dn-comparing',active);
     for(const row of form.querySelectorAll('.dn-dish')){
       const input=row.querySelector('[name=menuPrice]');
       input.disabled=!active;
       const app=cents(row.querySelector('[name=price]').value);
       const text=active&&input.value&&app>0?difference(app-cents(input.value))+' in app':'';
       const delta=row.querySelector('.dn-delta');
       if(delta.textContent!==text)delta.textContent=text;
     }
   }
   function platformUI(){
     const selected=platforms.find(x=>key(x)===key(f.platform.value));
     f.platform.hidden=!customApp&&!!selected;
     for(const b of form.querySelectorAll('[data-platform]'))b.setAttribute('aria-pressed',!customApp&&b.dataset.platform===selected);
     q('[data-custom]').setAttribute('aria-pressed',customApp);
   }
   function channelUI(){
     for(const el of form.querySelectorAll('fieldset[data-order],fieldset[data-out]')){
       el.disabled=el.hidden=el.hasAttribute('data-order')!==order;
     }
     for(const b of form.querySelectorAll('[data-channel]'))b.setAttribute('aria-pressed',(b.dataset.channel==='in')===order);
     q('#dn-title').textContent=old?.meal?(order?'Edit order':'Edit visit'):old?'Review a meal':order?'Log an order':'Log a meal';
     q('[data-date]').textContent=order?'Order date':'Visit date';
     q('[data-items]').textContent=order?'In the bag':'On the table';
     q('footer [type=submit]').textContent=old?'Save changes':order?'Save order':'Save meal';
     platformUI();
   }
   channelUI();
   if(draft?.usual&&draft.paid){
     f.mode.value='paid';f.off.value=draft.paid;f.app.value=draft.method;
   }
   if(f.recent)f.recent.onchange=()=>{
     const t=places[f.recent.value];
     if(!t)return;
     f.restaurant.value=name(t);f.area.value=t.meal.area;
     f.recent.value='';
     update();
   };
   // Keep any receipt already picked in Finance, including on cancel.
   if(draft){
     const slot=q('[data-docs]');
     draft.attachments.replaceWith(slot);
     q('#dn-discount').after(draft.attachments);
     sheet.addEventListener('close',()=>slot.replaceWith(draft.attachments),{once:true});
   }
   const saveDocs=travel?null:draft?.saveDocs??localDocs.bind(q('[data-docs]'),old);
   if(!travel)window.voucherWallet.assist(q('[data-wallet]'),ctx,'food');
   const rating=el=>Number(el.querySelector('[aria-pressed=true]')?.dataset.stars)||0;
   const read=()=>[...form.querySelectorAll('.dn-dish')].map(el=>{
     const menu=el.querySelector('[name=menuPrice]');
     const d={name:el.querySelector('[name=dish]').value.trim(),price:cents(el.querySelector('[name=price]').value),rating:rating(el)};
     if(!menu.disabled&&menu.value)d.menuPrice=cents(menu.value);
     return d;
   }).filter(d=>d.name||d.price||d.rating||d.menuPrice!=null);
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
   // Last edited amount wins. Never turn a coupon or rounding difference into personal credit.
   const panel=q('#dn-discount');
   const discount=paidLess.disclosure(q('.m-compare'),panel,travel?old.foodOrder?.edge:(old&&saving(old))||draft?.usual);
   let fixed=old&&saving(old)?'paid':'coupon';
   function discountUI(){
     // Travel owns the payment. Savour can attribute part of an existing saving to an order.
     discount.update(!travel||order&&saving(old)>0);
     panel.disabled=panel.hidden;
     if(!travel)f.bill.previousSibling.textContent=panel.hidden?'Bill (₹)':'Before discount (₹)';
   }
   discountUI();
   const calculate=()=>{
     const sum=total(read(),d=>d.price);
     const skill=order&&discount.active?cents(f.edge.value):0;
     if(travel)return {full:value,paid:cents(old.amount),off:saving(old),sum,skill};
     f.bill.placeholder=sum?(sum/100).toString():'Dish total';
     const full=f.bill.value?cents(f.bill.value):sum;
     if(!discount.active)return {full,paid:full,off:0,sum,skill:0};
     if(applied){
       const v=applied;
       const amount=v.type==='flat'?cents(v.value):Math.min(Math.round(full*v.value/100),v.limit?cents(v.limit):full);
       (order?f.coupon:f.off).value=full<cents(v.minimum)?'':Math.min(amount,full)/100;
     }
     if(order){
       const autoPaid=fixed==='coupon';
       const paid=autoPaid?full-cents(f.coupon.value)-skill:cents(f.paid.value);
       const auto=autoPaid?paid:full-paid-skill;
       const input=autoPaid?f.paid:f.coupon;
       input.value=full&&auto>=0?String(auto/100):'';
       q('[data-auto-paid]').hidden=!autoPaid;
       q('[data-auto-offer]').hidden=autoPaid;
       return {full,paid,off:full-paid,sum,skill};
     }
     q('[data-amount]').textContent={percent:'Saved (%)',off:'Saved (₹)',paid:'Paid (₹)'}[f.mode.value];
     const off=f.mode.value==='percent'?Math.round(full*cents(f.off.value)/10000):
       f.mode.value==='paid'?full-cents(f.off.value):cents(f.off.value);
     return {full,paid:full-off,off,sum,skill};
   };
   function update(e){
     const target=e?.target;
     if(order&&target===f.platform){customApp=true;platformUI()}
     if(order&&target&&[f.paid,f.coupon].includes(target))fixed=target.name;
     if(applied&&target&&[f.off,f.mode,f.app,f.paid,f.coupon,f.platform].includes(target))applied=null;
     menuUI();
     suggest();
     const {paid,off,skill}=calculate();
     const invalid=paid<0||off<skill;
     q('.dn-due').innerHTML=invalid?'Check amounts':`<strong>${fmt(paid)} paid</strong><small>${off?fmt(off)+' saved':'Food · Ledger'}</small>`;
     q('[data-progress]').innerHTML=order&&!invalid&&off?split(off-skill,skill):'';
     for(const b of form.querySelectorAll('[data-app]'))b.setAttribute('aria-pressed',key(b.dataset.app)===key(f.app.value));
     q('[role=alert]').textContent=applied&&!(order?f.coupon:f.off).value?'Minimum bill '+cash(applied.minimum):'';
   }
   form.oninput=form.onchange=update;
   form.onclick=async e=>{
     const b=e.target.closest('button');
     if(!b||b.type!=='button')return;
     const data=b.dataset;
     if(b.matches('.m-compare')){
       discount.toggle();
       applied=null;
       discountUI();
       if(!panel.hidden)panel.scrollIntoView({block:'nearest'});
     }else if('compare' in data)compare=!compare;
     else if(data.channel){
       const nextOrder=data.channel==='in';
       if(nextOrder===order)return;
       const {off,paid}=calculate();
       applied=null;
       if(!travel&&paid>=0&&off>=0){
         if(nextOrder){
           fixed=old||off||draft?.paid?'paid':'coupon';
           f.paid.value=fixed==='paid'?paid/100:'';
           f.coupon.value='';
         }
         else{f.mode.value='off';f.off.value=off?off/100:''}
       }
       order=nextOrder;
       channelUI();discountUI();
     }else if(data.platform){
       customApp=false;
       f.platform.value=data.platform;
       platformUI();
     }else if('custom' in data){
       customApp=true;f.platform.value='';platformUI();f.platform.focus();
     }else if(data.stars){
       const group=b.parentNode,val=rating(group)===+data.stars?0:+data.stars;
       for(const child of group.querySelectorAll('button')){
         child.classList.toggle('lit',+child.dataset.stars<=val);
         child.setAttribute('aria-pressed',+child.dataset.stars===val);
       }
       group.querySelector('small').textContent=val?val+' / 5':'Rate';
     }else if(data.fav){
       const item=suggestions[data.fav];
       const empty=[...form.querySelectorAll('.dn-dish')].find(row=>
         !row.querySelector('[name=dish]').value&&!row.querySelector('[name=price]').value&&!row.querySelector('[name=menuPrice]').value&&!rating(row));
       if(empty)empty.querySelector('[name=dish]').value=item.name;
       else q('.dn-dishes').insertAdjacentHTML('beforeend',dish({name:item.name}));
     }else if('more' in data){
       q('.dn-dishes').insertAdjacentHTML('beforeend',dish());
       q('.dn-dish:last-child input').focus();
     }else if('drop' in data)b.closest('.dn-dish').remove();
     else if(data.app){applied=null;f.app.value=data.app}
     else if(data.offer){
       const v=offers[data.offer],{full}=calculate();
       if(!full||full<cents(v.minimum))return error(v.minimum?'Minimum bill '+cash(v.minimum):'Enter the bill first.');
       applied=v;
       if(order){
         fixed='coupon';
         if(!f.platform.value&&platforms.includes(v.app)){f.platform.value=v.app;platformUI()}
       }
       else{f.mode.value='off';f.app.value=v.app}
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
     const {sum,full,paid,off,skill}=calculate(),dishes=read();
     if(order&&!f.platform.value.trim())return error('Choose an app or enter where you ordered.');
     if(discount.active&&order&&!travel&&fixed==='paid'&&!f.paid.value)return error('Enter how much you paid.');
     if(order&&(!Number.isSafeInteger(skill)||skill<0))return error('Enter zero or more for your edge.');
     if(order&&off<0)return error('The payment exceeds the original bill.');
     if(order&&skill>off)return error('Your edge cannot exceed the discount of '+cash(off/100)+'.');
     if(order&&paid<0)return error('The app discount and your edge together exceed the bill.');
     if(!f.restaurant.value.trim())return error('Enter a restaurant.');
     if(dishes.some(d=>!d.name))return error('Name each dish with a price or rating.');
     if(!travel){
       if(applied&&full<cents(applied.minimum))return error('Minimum bill '+cash(applied.minimum));
       if(!full||sum>full)return error('Enter a bill at least as large as the dish total.');
       if(discount.active&&!order&&f.mode.value==='paid'&&!f.off.value)return error('Enter how much you paid.');
       if(off<0||paid<0||discount.active&&!order&&f.mode.value==='percent'&&+f.off.value>100)return error('The discount or payment cannot exceed the bill.');
       if(discount.active&&!order&&!off&&f.app.value.trim())return error('Add the discount or clear the offer name.');
     }
     const meal={area:f.area.value.trim(),rating:rating(q('.dn-stars')),dishes,review:f.review.value.trim()};
     if(pick||old?.meal?.placeId)meal.placeId=pick?.id||old.meal.placeId;
     const next=travel?{...old,meal,note:name(old)}:{...old,id:old?.id||uid(),type:'out',cat:'Food',meal,
       note:f.restaurant.value.trim(),amount:paid/100,accountId:f.account.value,
       at:old&&day(old)===f.day.value&&old.at!=null?old.at:new Date(f.day.value+'T00:00').getTime()};
     if(order)next.foodOrder={platform:f.platform.value.trim(),edge:skill};
     else delete next.foodOrder;
     if(!travel){
       delete next.deal;
       if(off)next.deal={usual:full/100,scope:'ledger',method:order?next.foodOrder.platform:f.app.value.trim()||'Restaurant'};
     }
     posting=true;
     try{
       if(!(travel?commit(old,next):await saveDocs(next,()=>commit(old,next))))return;
       sheet.close();
       if(draft){draft.finish(next,day(next));return}
       view='Visits';
       if(kind!=='all')kind=order?'in':'out';
       search.value=period.value='';
       reload();
       toast(order?(old?'Order updated':'Order logged')+(skill?' · '+cash(skill/100)+' toward wishes':''):old?'Visit updated':off?'Meal logged · '+cash(off/100)+' saved':'Meal logged');
     }finally{posting=false}
   };
   update();
 }
 root.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b)return;
   const d=b.dataset;
   if('next' in d||'less' in d){
     const more='next' in d;
     limit=more?limit+batch:batch;
     draw(true);
     const first=$('.dn-list').querySelectorAll(':scope > .dn-group,:scope > [data-open]')[limit-batch];
     (first?.querySelector('summary')||first)?.focus({preventScroll:true});
     if(!more)$('.dn-list').scrollIntoView({block:'start'});
   }
   if(d.kind){kind=d.kind;draw()}
   if(d.tab){view=d.tab;draw()}
   if('log' in d)editor();
   if('clear' in d){kind='all';search.value=period.value='';draw()}
   if(d.open)receipt(db.txns[d.open]);
   if(d.repeat)editor(null,db.txns[d.repeat]);
 });
 search.oninput=period.onchange=draw;
 reload();
 if(draft){
   // Use the same meal editor and single expense write from both entry points.
   root.replaceChildren(sheet);
   main.append(root);
   sheet.addEventListener('close',()=>root.remove(),{once:true});
   editor();
   return;
 }
 if(action==='try'){
   const pick=db.placesToEat.find(x=>encodeURIComponent(x.id)===token);
   history.replaceState(null,'','#/restaurants');
   if(pick)editor(null,null,pick);
 }
 if(action==='visit'){
   const t=db.txns.find(t=>eligible(t)&&encodeURIComponent(t.id)===token);
   if(t)receipt(t);
   history.replaceState(null,'','#/restaurants');
 }
}
return {mount,validate,eligible,route,href};
})();
