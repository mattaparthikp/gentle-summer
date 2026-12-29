// Two separate projections. Account movements always use actual transaction amounts.
window.bindMoneyBooks = function(ctx,reserve){
 'use strict';
 const {main,db,uid,esc,cash,today,fromIso,ledgerRows,addTxn,applyTxn,save,render,accOpts}=ctx;
 const cents=n=>Math.round(Number(n)*100);
 const fmt=n=>cash(n/100);
 const positive=n=>Number.isSafeInteger(cents(n))&&cents(n)>0;
 const wishes=()=>db.wishes||[];
 const funds=()=>db.realSavings||[];
 const balance=()=>funds().reduce((n,r)=>n+r.cents,0);
 const rows=()=>ledgerRows().filter(x=>x.kind==='Expense'&&(x.amount>0||x.deal?.scope==='ledger'&&x.amount===0)).reverse().sort((a,b)=>b.due.localeCompare(a.due));
 // The full discount stays in Ledger. Only the explicit extra on an order funds wishes.
 const gap=t=>t.foodOrder?t.foodOrder.edge:cents(t.deal?.usual)-cents(t.amount);
 const receiptTotal=()=>rows().reduce((n,t)=>gap(t)>0?n+gap(t):n,0);
 const dateLabel=day=>new Date(fromIso(day)).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
 const button=(op,label,id='',style='')=>`<button type="button" data-book="${op}" data-id="${esc(id)}" class="${style}">${label}</button>`;
 const amount=(key,label,value='')=>`<label>${label}<input type="number" name="${key}" inputmode="decimal" min="0.01" step="0.01" required value="${esc(value)}"></label>`;
 const text=(key,label,value='',required=false)=>`<label>${label}<input type="text" maxlength="100" name="${key}" value="${esc(value)}" ${required?'required':''}></label>`;
 const date=(day=today())=>`<label>Date<input name="day" type="date" class="pk-native" required value="${esc(day)}" max="${today()}"></label>`;
 const select=(key,label,options)=>`<label>${label}<select class="pk-native" name="${key}">${options}</select></label>`;
 let modal,unlocked=false,disposed=false,idle,press,taps=0,lastTap=0,tab='wishes';
 const listeners=new AbortController();
 const on=(el,evt,fn)=>el.addEventListener(evt,fn,{signal:listeners.signal});
 function dismiss(){
   if(modal){modal.close();modal.remove();modal=null}
 }
 window.closeMoneyBooks=()=>{
   disposed=true;unlocked=false;clearTimeout(idle);clearTimeout(press);dismiss();
   listeners.abort();window.closeMoneyBooks=null;
 };
 function lock(){
   if(disposed)return;
   if(unlocked){render();scrollTo(0,0)}
   else if(!reserve||modal?.querySelector('input[type=password]'))dismiss();
 }
 function resetTimer(){
   clearTimeout(idle);
   if(unlocked)idle=setTimeout(lock,120000);
 }
 on(document,'visibilitychange',()=>{if(document.hidden)lock()});
 on(window,'pagehide',lock);
 on(document,'click',e=>{
   if(unlocked&&e.target.closest('a')?.hash===location.hash)lock();
 });
 on(document,'pointerdown',resetTimer);
 on(document,'keydown',e=>{
   resetTimer();
   if(e.key==='Escape'&&!modal&&unlocked)lock();
 });
 function sheet(title,fields,submit,action){
   dismiss();
   const d=modal=document.createElement('dialog');
   d.className='book-modal tr-sheet';d.setAttribute('aria-labelledby','bookTitle');
   d.innerHTML=`<form autocomplete="off">
     <div class="bk-line"><h2 id="bookTitle">${title}</h2><button type="button" aria-label="Close">×</button></div>
     ${fields}
     <p role="alert" hidden></p>
     <button type="submit" class="btn">${submit}</button>
   </form>`;
   document.body.append(d);
   const form=d.querySelector('form'), error=form.querySelector('[role=alert]');
   form.querySelector('[aria-label=Close]').onclick=dismiss;
   d.oncancel=e=>{e.preventDefault();dismiss()};
   form.addEventListener('input',()=>{error.hidden=true});
   form.onsubmit=async e=>{
     e.preventDefault();
     const b=form.querySelector('[type=submit]');
     if(b.disabled)return;
     b.disabled=true;
     try{
       const data=Object.fromEntries(new FormData(form));
       const msg=await action(data,form);
       if(msg){error.hidden=false;error.textContent=msg;error.scrollIntoView({block:'nearest'})}
     }catch(err){error.hidden=false;error.textContent='Could not complete that. Please try again.'}
     finally{b.disabled=false}
   };
   d.showModal();
   return form;
 }
 // Write through the existing store. A rejected write must not change balances or progress.
 function commit(patch,success,post){
   // Stage the account effects and the private link together in one notebook write.
   if(post)patch={...patch,accounts:db.accounts.map(a=>({...a})),txns:[...db.txns],settings:{...db.settings}};
   const previous={};
   for(const key of Object.keys(patch)){previous[key]=db[key];db[key]=patch[key]}
   let saved=false;
   try{
     if(post)post();
     saved=save()!==false;
   }finally{
     if(!saved)Object.assign(db,previous);
   }
   if(!saved)return 'Could not save. Check your device storage and try again.';
   dismiss();success();return '';
 }
 function confirmChange(title,description,submit,patch,success,post){
   sheet(title,`<p>${esc(description)}</p>`,submit,()=>commit(patch,success,post));
 }
 // A screen lock only. The same local data and JSON backup remain readable.
 async function pinDigest(pin,salt){
   const enc=new TextEncoder();
   const key=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);
   const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:enc.encode(salt)},key,256);
   return btoa(String.fromCharCode(...new Uint8Array(bytes)));
 }
 function requestPin(change=false,landing='wishes'){
   if(modal||disposed)return;
   const old=db.bookLock;
   const pin=(key,label)=>`<label>${label}<input name="${key}" type="password" inputmode="numeric" autocomplete="off" pattern="[0-9]{6}" maxlength="6" required></label>`;
   const form=sheet(change?'Change PIN':old?'Enter PIN':'Set a PIN',
     (old?pin('current','Six-digit PIN'):'')+
     (!old||change?pin('next','New six-digit PIN')+pin('repeat','Repeat PIN')+
       '<p>Choose a separate PIN you’ll remember. There’s no reset. This hides the page in the app. Device storage and JSON backups still contain the figures.</p>':''),
     old&&!change?'Unlock':'Save PIN',async(data,owner)=>{
       if(old&&await pinDigest(data.current,old.salt)!==old.hash)return 'Incorrect PIN.';
       if(!owner.isConnected)return;
       const open=()=>{unlocked=true;resetTimer();draw(change?tab:landing);scrollTo(0,0)};
       if(old&&!change){dismiss();open();return}
       if(data.next!==data.repeat)return 'The PINs don’t match.';
       const salt=crypto.randomUUID(), hash=await pinDigest(data.next,salt);
       if(owner.isConnected)return commit({bookLock:{salt,hash}},open);
     });
   form.querySelector('input').focus();
 }
 function bindEntrance(){
   const heading=main.querySelector('header.page h1');
   heading.tabIndex=0;heading.classList.add('book-title');
   on(heading,'contextmenu',e=>e.preventDefault());
   on(heading,'pointerdown',e=>{
     if(!e.isPrimary||e.button!==0)return;
     clearTimeout(press);press=setTimeout(()=>requestPin(),750);
   });
   for(const event of ['pointerup','pointercancel','pointerleave'])on(heading,event,()=>clearTimeout(press));
   on(heading,'click',()=>{
     const now=performance.now();
     taps=now-lastTap<550?taps+1:1;lastTap=now;
     if(taps===3){taps=0;requestPin()}
   });
   on(heading,'keydown',e=>{if(e.key==='Enter'&&e.shiftKey){e.preventDefault();requestPin()}});
 }
 function reservePage(){
   main.innerHTML=`<section class="bk reserve-book fade">
     <a href="#/money">← Ledger</a>
     <h1>Real savings</h1>
     <section class="bk-hero">${hills}<div class="eyebrow">Money set aside</div>
       <strong class="bk-num">${fmt(balance())}</strong>
       <p>Record money you’ve already moved. These entries don’t transfer funds or change account balances.</p>
       <div class="bk-line">${button('deposit','+ Deposit','','btn')}${balance()>0?button('withdraw','Withdraw','','btn outline'):''}</div>
     </section>
     <button class="eb-door" data-book="earned">${earned.art}<span><b>Earned back</b><small>See when your purchases pay for themselves.</small></span><span aria-hidden="true">→</span></button>
     <h2>History</h2>
     ${[...funds()].reverse().sort((a,b)=>b.day.localeCompare(a.day)).map(r=>`<article>
       <div class="bk-line"><h3>${esc(r.note||(r.cents>0?'Deposit':'Withdrawal'))}</h3><b>${r.cents>0?'+':'−'}${fmt(Math.abs(r.cents))}</b></div>
       <div class="bk-line"><small>${dateLabel(r.day)}</small>${button('removeFund','Remove',r.id)}</div></article>`).join('')||'<p>Your first deposit will appear here.</p>'}
   </section>`;
 }
 function fundEntry(withdraw){
   sheet(withdraw?'Record withdrawal':'Record deposit',amount('value','Amount ('+ctx.cur()+')')+date()+text('note','Note · optional'),'Record',data=>{
     if(!positive(data.value))return 'Enter a positive amount.';
     const value=cents(data.value)*(withdraw?-1:1);
     if(value+balance()<0)return 'This exceeds the amount set aside.';
     return commit({realSavings:[...funds(),{id:uid(),note:data.note.trim(),day:data.day,cents:value}]},reservePage);
   });
 }
 // An expense is the source of truth for paid amount. A deleted payment
 // returns its wish to the queue, and restoring the payment restores the link.
 function projection(total){
   const expenses=new Map(rows().map(t=>[t.id,t]));
   const purchased=w=>w.claimed&&(!w.purchaseId||expenses.has(w.purchaseId));
   let pool=total;
   const claimed=wishes().filter(purchased).sort((a,b)=>(a.boughtAt||0)-(b.boughtAt||0)).map(w=>{
     const payment=expenses.get(w.purchaseId);
     const paid=payment?cents(payment.amount):w.target;
     const got=Math.min(paid,Math.max(0,pool));
     pool-=paid;
     return {...w,payment,paid,got,left:paid-got};
   });
   const pending=wishes().filter(w=>!purchased(w)).map(w=>{
     const got=Math.min(w.target,Math.max(0,pool));
     pool-=got;
     return {...w,got,left:w.target-got};
   });
   return {claimed,pending,pool,queue:[...claimed,...pending]};
 }
 function buy(w){
   const linked=new Set(wishes().map(x=>x.purchaseId));
   for(const c of db.earnedBack?.costs||[])linked.add(c.txnId);
   const options=rows().filter(t=>t.id&&!linked.has(t.id)&&t.amount>0&&t.due<=today()&&
     !t.tripId&&!t.meal&&!t.foodOrder&&!t.visitId&&!t.ticket);
   const form=sheet('I bought it',`<h3>${esc(w.name)}</h3><small>Original target · ${fmt(w.target)}</small>`+
     (options.length?select('source','Payment','<option value="">Record a new expense</option>'+options.map(t=>
       `<option value="${esc(t.id)}">Link · ${esc(t.name||t.category)} · ${fmt(cents(t.amount))} · ${dateLabel(t.due)}</option>`).join('')):'')+
     '<fieldset><div class="bk-pair">'+amount('paid','Actually paid ('+ctx.cur()+')',w.target/100)+date()+'</div>'+
     select('account','Paid from',accOpts(db.settings.lastAcc||'',()=>true,'No account'))+
     text('category','Category','Shopping')+'</fieldset><output aria-live="polite"></output>'+
     '<p>Future discounts and earned value cover purchases in order, then flow to your wishlist. Real savings stay separate.</p>',
     'Move to Purchases',data=>{
       const existing=options.find(t=>t.id===data.source);
       if(data.source&&!existing)return 'Choose a valid expense.';
       if(!existing&&!positive(data.paid))return 'Enter the price you paid.';
       const purchaseId=existing?.id||uid();
       const next=wishes().map(x=>x===w?{...w,claimed:true,purchaseId,boughtAt:Date.now()}:x);
       return commit({wishes:next},()=>{draw('receipts');scrollTo(0,0)},existing?null:()=>{
         addTxn({id:purchaseId,type:'out',note:w.name,amount:cents(data.paid)/100,cat:data.category.trim()||'Shopping',
           accountId:data.account,at:fromIso(data.day)});
         db.settings.lastAcc=data.account;
       });
     });
   const f=form.elements,group=form.querySelector('fieldset');
   const total=virtualTotal();
   const free=total-projection(total).claimed.reduce((n,x)=>n+x.paid,0);
   function preview(){
     const linked=options.find(t=>t.id===f.source?.value);
     group.hidden=group.disabled=!!linked;
     const paid=cents(linked?.amount??f.paid.value);
     const available=Math.max(0,free);
     form.querySelector('output').textContent=paid>0?
       (linked?'Already paid · no new charge. ':'New expense · '+fmt(paid)+'. ')+fmt(Math.min(available,paid))+' covered'+
       (paid>available?' · '+fmt(paid-available)+' to go':' in full'):'';
   }
   form.addEventListener('input',preview);preview();
 }
 function boughtCard(w,receiving){
   const t=w.payment;
   return `<article class="bk-bought">
     <div class="bk-line"><small>${t?'Bought · '+dateLabel(t.due):'Celebrated'}</small>${button('restore','Reopen',w.id)}</div>
     <h3>${esc(w.name)}</h3>
     <p>${t?fmt(w.paid)+' paid · '+fmt(w.target)+' original wish':fmt(w.target)+' used'}</p>
     <div class="wish-path" role="progressbar" aria-label="Purchase covered" aria-valuenow="${Math.floor(100*w.got/(w.paid||1))}" style="--done:${100*w.got/(w.paid||1)}%"></div>
     <div class="bk-line"><b>${w.left?fmt(w.got)+' covered · '+fmt(w.left)+' to go':'Fully covered'}</b>
       ${t?button('editReceipt',t.deal?'Edit discount':'Paid less?',t.id):''}</div>
     ${receiving?`<div class="bk-line"><small>Next savings go here</small>${button('logUse','+ Add saving')}</div>`:''}
     ${t?.deal?`<div class="bk-line"><small>${fmt(gap(t))} saved · ${fmt(cents(t.deal.usual))} usual</small>${button('unlink','Remove comparison',t.id)}</div>`:''}
   </article>`;
 }
 const earned=window.earnedBack.create({...ctx,rows,fmt,cents,positive,button,amount,text,select,date,dateLabel,
   sheet,commit,confirmChange,draw,projection,receiptTotal});
 const virtualTotal=()=>receiptTotal()+earned.total();
 function goalEditor(w){
   const form=sheet(w?'Edit wish':'Make a wish',text('name','What are you wishing for?',w?.name,true)+
     amount('target','Target price ('+ctx.cur()+')',w?w.target/100:'')+
     '<output></output><p>Discounts and value from use count toward wishes in order. You can change the order later.</p>',
     w?'Save changes':'Add to wishlist',data=>{
       if(!data.name.trim()||!positive(data.target))return 'Enter a name and target price.';
       const next={name:data.name.trim(),target:cents(data.target),id:w?.id||uid()};
       return commit({wishes:w?wishes().map(x=>x===w?next:x):[...wishes(),next]},()=>draw('wishes'));
     });
   if(w){
     form.insertAdjacentHTML('beforeend','<button type="button" class="bk-delete">Remove wish</button>');
     form.querySelector('.bk-delete').onclick=()=>confirmChange('Remove wish?',w.name+' will leave the list. Its progress becomes available for other wishes.','Remove wish',
       {wishes:wishes().filter(x=>x!==w)},()=>draw());
   }
   const available=Math.max(0,projection(virtualTotal()).pool);
   if(!w&&available)form.querySelector('output').textContent=fmt(available)+' already available for this wish.';
 }
 function purchaseEditor(existing){
   const available=rows().filter(r=>!r.deal&&r.id&&!r.tripId&&!r.meal&&!r.foodOrder);
   const form=sheet(existing?'Edit comparison':'Add purchase',
     (existing?`<p>${esc(existing.name)} · ${dateLabel(existing.due)}</p>`:
     (available.length?select('source','Purchase','<option value="">New expense</option>'+available.map(x=>`<option value="${esc(x.id)}">${esc(x.name)} · ${fmt(cents(x.amount))} · ${dateLabel(x.due)}</option>`).join('')):'')+
     '<fieldset>'+text('name','Purchase name','',true)+text('category','Category · optional')+'<div class="bk-pair">'+date()+select('account','Paid from',accOpts('',()=>true,'No account'))+'</div></fieldset>')+
     '<div class="bk-pair">'+amount('usual','Usual price ('+ctx.cur()+')',existing?.deal?.usual)+amount('paid','Actually paid ('+ctx.cur()+')',existing?.amount)+'</div>'+
     text('method','How you saved · optional',existing?.deal?.method)+
     '<output aria-live="polite"></output><p>'+(existing?.deal?.scope==='ledger'?'Saving here moves this comparison into the private book. ':'')+'The ledger shows the usual price. Only the paid amount comes out of the selected account.</p>',
     existing?'Save changes':'Save purchase',data=>{
       const paid=cents(data.paid),usual=cents(data.usual);
       if(!positive(data.paid)||!positive(data.usual)||usual<=paid)return 'Usual price must be higher than what you paid.';
       const id=existing?.id||data.source;
       if(!id&&!data.name.trim())return 'Enter the purchase name.';
       const deal={usual:usual/100,method:data.method.trim(),aside:!!existing?.deal?.aside};
       const previous={txns:db.txns,accounts:db.accounts};
       db.accounts=db.accounts.map(a=>({...a}));
       db.txns=[...db.txns];
       if(id){
         const i=db.txns.findIndex(t=>t.id===id);
         const old=db.txns[i];
         const next={...old,amount:paid/100,deal};
         applyTxn(old,-1);applyTxn(next);db.txns[i]=next;
       }else{
         addTxn({note:data.name.trim(),amount:paid/100,at:fromIso(data.day),cat:data.category.trim(),accountId:data.account,type:'out',deal});
       }
       if(save()===false){Object.assign(db,previous);return 'Could not save. Check device storage.'}
       dismiss();draw(wishes().some(w=>id&&w.purchaseId===id)?'receipts':'wishes');scrollTo(0,0);
     });
   const f=form.elements;
   // A linked cinema visit has its own payment record. Keep its posted amount intact.
   const fixedPrice=t=>!!t&&(!!t.visitId||wishes().some(w=>w.purchaseId===t.id));
   f.paid.readOnly=fixedPrice(existing);
   function preview(){
     const diff=cents(f.usual.value)-cents(f.paid.value);
     const base=virtualTotal()-(existing?gap(existing):0);
     const first=projection(base).queue.find(w=>w.left);
     const remaining=first&&projection(base+diff).queue.find(w=>w.id===first.id).left;
     form.querySelector('output').textContent=diff>0&&positive(f.paid.value)?
       fmt(diff)+' in virtual savings'+(first&&first.left>remaining?' · '+first.name+(remaining?' has '+fmt(remaining)+' to go':first.claimed?' is covered!':' is ready!'):''):'';
   }
   if(f.source)f.source.onchange=()=>{
     const row=available.find(t=>t.id===f.source.value);
     const group=form.querySelector('fieldset');
     group.hidden=group.disabled=!!row;
     f.paid.value=row?.amount??'';f.paid.readOnly=fixedPrice(row);f.usual.value='';
     preview();
   };
   form.addEventListener('input',preview);preview();
 }
 const hills=`<svg class="bk-hills" viewBox="0 0 360 104" fill="none" aria-hidden="true">
   <circle cx="250" cy="48" r="38" fill="#ef9254"/>
   <path d="M0 76Q48 50 105 64T195 62Q246 41 304 55T360 55V104H0" fill="var(--paper)"/>
   <g stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M0 76Q48 50 105 64T195 62Q246 41 304 55T360 55M0 90Q90 58 173 78T360 76M64 100Q146 73 225 68T360 88"/>
    <path d="M99 104C120 84 234 91 193 76S225 62 270 53C191 71 171 61 204 77S166 91 151 104" fill="var(--surface)"/>
    <path d="M272 52V19l23 7-23 7" fill="var(--accent)"/>
    <path d="M135 24q7-2 11 5 4-8 12-9m7 15q6-1 9 4 2-6 9-7M116 38q5 0 7 4 1-5 8-6"/>
    <g fill="currentColor">${[[39,75,28],[48,73,43],[58,71,23],[302,69,25],[310,72,39],[323,75,21]].map(([x,y,h])=>`<path d="M${x} ${y}v-7q-7 0 0 -${h}q7 ${h} 0 ${h}"/>`).join('')}</g>
    ${Array.from({length:17},(_,i)=>`<path opacity=".45" d="M${i*5} ${96-i*.9}l9 -6M${243+i*7} ${79+i*.8}l14 7"/>`).join('')}
   </g>
 </svg>`;
 // A small cut-paper sunrise. The balloon travels with the first wish.
 const ascent=(progress=0)=>`<svg class="bk-ascent" viewBox="0 0 360 116" aria-hidden="true" stroke="none">
   <rect width="360" height="116" fill="var(--sky)"/>
   <circle cx="278" cy="56" r="34" fill="var(--sunrise)"/>
   <path fill="var(--cloud)" d="M3 42h87q-3-6-18-6-14-21-31-2-10-5-17 3Q7 37 3 42M192 24h51q-2-3-12-4-8-12-21 0-12 0-18 4M307 48h53V33q-12-2-20 9-8-3-13 2-12 0-20 4"/>
   <path fill="var(--far)" d="M0 85Q36 52 72 65T138 79Q189 41 226 60T279 73Q331 46 360 58V116H0Z"/>
   <path fill="var(--mid)" d="M0 62Q26 60 72 82T160 91Q186 86 220 77T285 84L360 78V116H0Z"/>
   <path fill="var(--lake)" d="M57 91H330L248 116H90Z"/>
   <path stroke="var(--cloud)" fill="none" stroke-linecap="round" d="M159 96h32m-5 5h37m-76 7h28m36-14h13m-18 14h11"/>
   <path fill="var(--near)" d="M0 78Q42 76 67 90T166 116H0ZM206 116Q254 107 277 94T360 64V116Z"/>
   <g fill="var(--near)"><path d="M0 0l-4 12 2-1-5 10 3-1-5 10h18L4 20l3 1-5-10 2 1Z" transform="translate(25 54)"/>
     <path d="M46 67l-4 10h2l-5 10h14l-5-10h2ZM325 52l-5 13h2l-6 13h18l-6-13h2ZM343 36l-6 18h3l-8 19h22l-8-19h3Z"/></g>
   <path stroke="var(--near)" stroke-width="1.4" fill="none" stroke-linecap="round" d="M32 17q5-2 8 3 2-6 8-6m8 11q3-2 6 2 2-5 6-4"/>
   <g transform="translate(${94+progress*1.56} ${22-progress*.15})">
    <path d="M-6 46l3 10m9-10L3 56" stroke="#804432" stroke-width="1.3"/>
    <path fill="#81472e" d="M-5 53h10l-1 6h-8Z"/>
    <path fill="#d96040" d="M-6 48C-12 40-23 32-23 21a23 21 0 0 1 46 0c0 11-11 19-17 27Z"/>
    <path fill="#ffe8b8" d="M-4 48C-32 5-1-13 11 9 20 24 9 38 4 48Z"/>
    <path fill="#eb8152" d="M-2 48Q-11 6 0 0Q11 6 2 48Z"/>
    <path fill="#954d36" d="M-8 45h16l-2 4H-6Z"/>
   </g>
 </svg>`;
 function wishCard(w,i){
   const progress=w.got/w.target*100;
   const percent=progress>0&&progress<.1?Math.max(.01,Math.round(progress*100)/100):
     w.left?Math.min(99.9,Math.round(progress*10)/10):100;
   return `<article class="bk-wish ${!i?'bk-hero':''}">
     <div class="bk-line"><div class="eyebrow">${!w.left?'Ready to celebrate':!i?'First wish':'Wish '+(i+1)}</div>${button('editWish','Edit',w.id)}</div>
     <h2>${esc(w.name)}</h2>
     <div class="bk-line"><span>${fmt(w.got)} of ${fmt(w.target)}</span><b>${progress>0&&progress<.01?'&lt;0.01':percent}%</b></div>
     <div class="wish-path" role="progressbar" aria-label="Wishlist progress" aria-valuenow="${percent}" style="--done:${percent}%"></div>
     <div class="bk-line"><b>${w.left?fmt(w.left)+' to go':'You made it.'}</b>
      ${button('claim','I bought it',w.id,'btn')}</div>
     ${i?button('first','Move to front',w.id):''}
     ${i===0?ascent(progress):''}
   </article>`;
 }
 function history(wins,receipt){
   const groups=new Map();
   for(const row of wins){
     const month=row.due.slice(0,7);
     if(!groups.has(month))groups.set(month,[]);
     groups.get(month).push(row);
   }
   return [...groups].map(([month,items])=>{
     const label=new Date(month+'-01T12:00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
     const paid=items.reduce((n,t)=>n+cents(t.amount),0);
     const saved=items.reduce((n,t)=>n+gap(t),0);
     const orders=items.some(t=>t.foodOrder);
     return `<section class="bk-month"><div class="bk-line"><h3>${label}</h3><b>${fmt(saved)} ${orders?'toward wishes':'saved'}</b></div>
       <small>${orders?'':fmt(paid+saved)+' in books · '}${fmt(paid)} paid</small>${items.map(receipt).join('')}</section>`;
   }).join('');
 }
 function draw(next=tab,notice){
   if(!unlocked||disposed)return;
   tab=next;
   const wins=rows().filter(t=>gap(t)>0);
   const discounts=wins.reduce((n,t)=>n+gap(t),0),back=earned.total();
   const fromOrders=wins.reduce((sum,t)=>sum+(t.foodOrder?.edge||0),0);
   const breakdown=fromOrders?[
     'Your edge '+fmt(fromOrders),discounts>fromOrders?'Other discounts '+fmt(discounts-fromOrders):'',back?'Earned back '+fmt(back):''
   ].filter(Boolean).join(' · '):fmt(discounts)+' discounts · '+fmt(back)+' earned back';
   const total=discounts+back,{pending,claimed,pool}=projection(total);
   const receiving=claimed.find(w=>w.left);
   const boughtIds=new Set(claimed.map(w=>w.purchaseId).filter(Boolean));
   const otherWins=wins.filter(t=>!boughtIds.has(t.id));
   const inDining=t=>t.meal||t.foodOrder||(!t.amount&&window.dining.eligible(t));
   const receipt=t=>`<article class="bk-ticket">
     <div class="bk-line"><small>${dateLabel(t.due)} · ${esc(t.cat||t.category||'Expense')}</small><b>+${fmt(gap(t))}</b></div>
     <h3>${esc(t.name)}</h3>
     ${t.foodOrder?`<p>${esc(t.foodOrder.platform)} · ${cash(t.amount)} paid</p>
     <p>${fmt(gap(t))} from your edge · ${fmt(cents(t.deal.usual)-cents(t.amount)-gap(t))} in app offers excluded</p>`:`<p>${cash(t.deal.usual)} usual price · ${cash(t.amount)} paid · ${Math.round(gap(t)/cents(t.deal.usual)*1000)/10}% off</p>
     ${t.deal.method?`<p>${esc(t.deal.method)}</p>`:''}`}
     ${t.deal.aside?'<small>Previously marked set aside · Excluded from real savings</small>':''}
     <div class="bk-line">${inDining(t)?`<a href="${window.dining.href(t)}">Review in Dining →</a>`:button('unlink','Remove comparison',t.id)}${inDining(t)?'':t.tripId&&t.stopId?`<a href="#/travel/${encodeURIComponent(t.tripId)}/plan/${encodeURIComponent(t.stopId)}">Edit in Travel</a>`:button('editReceipt','Edit',t.id)}</div>
   </article>`;
   main.innerHTML=`<section class="bk private-book fade">
     <div class="bk-line"><div class="eyebrow">${tab==='earned'?'Private · Earned back':'Private · Virtual only'}</div>${button('lock','Lock','','btn outline')}</div>
     <h1>Quiet savings.</h1>
     <div class="bk-line bk-stat"><div><strong class="bk-num">${fmt(total)}</strong><small>${breakdown}</small></div>${tab==='earned'?button('logUse','+ Log use','','btn'):button('purchase','+ Purchase','','btn')}</div>
     <div class="bk-tabs">${[['wishes','Wishlist'],['receipts','Purchases'],['earned','Earned back']].map(([key,label])=>
       `<button data-book="${key}" class="${tab===key?'current':''}" aria-pressed="${tab===key}">${label}</button>`).join('')}</div>
     ${pool<0?`<p>${fmt(-pool)} left to cover on purchases. New savings go here first.</p>`:''}
     ${tab==='earned'?earned.page(notice):tab==='wishes'?`
       ${pending.length?pending.map(wishCard).join(''):`<div class="bk-hero bk-empty"><h2>What’s on your mind?</h2><p>Give your next great deal a destination.</p>${ascent()}</div>`}
       ${pool>0?`<p class="bk-free">${fmt(pool)} available for another wish</p>`:''}
       ${button('wish','+ Add wish','','btn outline bk-wide')}
       <p>Discounts and value from use fill your wishlist from the top down. Progress is virtual. Check your actual balance before buying.</p>
       ${claimed.length?button('receipts','View purchased wishes · '+claimed.length+' →','','bk-wide'):''}
       `:`${claimed.length?'<h2>Purchased wishes</h2>'+claimed.map(w=>boughtCard(w,w===receiving)).join(''):''}
          ${history(otherWins,receipt)||(!claimed.length?'<p>Use + Purchase to record a new discount or compare an existing ledger entry.</p>':'')}`}
     ${button('pin','Change PIN')}
   </section>`;
 }
 function handle(e){
   const el=e.target.closest('[data-book]');
   if(!el)return;
   const {book:op,id}=el.dataset;
   if(reserve&&!unlocked){
     if(op==='earned')requestPin(false,'earned');
     if(op==='deposit'||op==='withdraw')fundEntry(op==='withdraw');
     if(op==='removeFund'){
       const r=funds().find(x=>x.id===id);
       if(balance()-r.cents<0)return sheet('Deposit in use','<p>Remove the associated withdrawals first.</p>','Got it',dismiss);
       confirmChange('Remove entry?',fmt(Math.abs(r.cents))+' · '+dateLabel(r.day),'Remove',{realSavings:funds().filter(x=>x!==r)},reservePage);
     }
     return;
   }
   if(!unlocked)return;
   const goal=wishes().find(w=>w.id===id);
   const receipt=rows().find(x=>x.id===id);
   const reorder=next=>commit({wishes:next},()=>{draw();scrollTo(0,0)});
   switch(op){
     case 'lock':lock();break;
     case 'pin':requestPin(true);break;
     case 'wishes':case 'receipts':case 'earned':draw(op);break;
     case 'addCost':case 'editCost':case 'addItem':case 'editItem':case 'logUse':case 'editUse':case 'repeatUse':earned.handle(op,id);break;
     case 'wish':goalEditor();break;
     case 'editWish':goalEditor(goal);break;
     case 'purchase':purchaseEditor();break;
     case 'editReceipt':purchaseEditor(receipt);break;
     case 'first':reorder([goal,...wishes().filter(w=>w!==goal)]);break;
     case 'claim':buy(goal);break;
     case 'restore':{
       const {purchaseId,boughtAt,claimed,...open}=goal;
       confirmChange('Reopen wish?',purchaseId?'The expense stays in Finance. Link it again when you move this wish back to Purchases.':'Return this wish to the queue.',
         'Reopen',{wishes:wishes().map(w=>w===goal?open:w)},()=>draw('wishes'));
       break;
     }
     case 'unlink':
       confirmChange('Remove comparison?','The ledger will show '+cash(receipt.amount)+' and wishlist progress will decrease by '+fmt(gap(receipt))+'.','Remove comparison',
         {txns:db.txns.map(t=>{if(t.id!==id)return t;const {deal,...rest}=t;return rest})},()=>draw());
       break;
   }
 }
 on(main,'click',handle);
 if(reserve){
   reservePage();
   if(ctx.openWishlist){
     window.history.replaceState(null,'','#/money/reserve');
     requestPin();
   }
 }else bindEntrance();
};
