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
 // Running costs already reduce Earned back by the actual, discounted payment.
 const gap=t=>window.earnedBack.allCosts(db.earnedBack).some(c=>c.linked&&c.txnId===t.id)?0:t.foodOrder?t.foodOrder.edge:cents(t.deal?.usual)-cents(t.amount);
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
 // Private views share a PIN. The regular Savings view always locks them.
 on(document,'click',e=>{
   if(!unlocked)return;
   const link=e.target.closest('a');
   if(link?.matches('#sectionNav [href="#/money/reserve/earned"]')&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
     e.preventDefault();
     draw('earned');scrollTo(0,0);main.focus({preventScroll:true});
   }else if(link?.hash===location.hash)lock();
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
   const entries=[...funds()].reverse().sort((a,b)=>b.day.localeCompare(a.day));
   const net=balance(),label=fmt(net);
   const month=today().slice(0,7);
   const change=entries.reduce((n,r)=>r.day.startsWith(month)?n+r.cents:n,0);
   const caption=change?(change<0?'−':'+')+fmt(Math.abs(change))+' this month':entries.length?'No change this month':'Money set aside';
   const history=entries.map(r=>`<li>
      <span class="rs-move${r.cents<0?' out':''}" aria-hidden="true">${r.cents>0?'↙':'↗'}</span>
      <div><b>${esc(r.note||(r.cents>0?'Deposit':'Withdrawal'))}</b><small>${dateLabel(r.day)}</small></div>
      <strong class="${r.cents<0?'out':''}">${r.cents>0?'+':'−'}${fmt(Math.abs(r.cents))}</strong>
      <button data-book="removeFund" data-id="${esc(r.id)}" aria-label="Remove ${esc(r.note||'entry')} · ${dateLabel(r.day)}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13m-8 4v5m4-5v5"/></svg>
      </button></li>`);
   main.innerHTML=`<section class="bk reserve-book fade">
     <header class="rs-hero">
       ${lake}
       <div><h1>Real savings</h1>
         <strong class="bk-num" style="--digits:${label.length}">${label}</strong>
         <small>${caption}</small>
         <div class="rs-actions">${button('deposit','＋ Deposit','','btn')}
         ${net>0?button('withdraw','Withdraw'):''}</div>
       </div>
     </header>
     ${reserveGoal(net)}
     <button type="button" class="qs-entry" data-book="quiet" aria-haspopup="dialog">
       ${harbour(true)}
       <span><b>Quiet savings</b><small>Private wishlist &amp; purchases</small></span>
       ${padlock}
     </button>
     <article class="rs-trend">${entries.length?'':planner()}</article>
     <section class="rs-history">
       <div class="bk-line"><h2>Recent activity</h2><small>${entries.length?entries.length+(entries.length===1?' entry':' entries'):''}</small></div>
       ${entries.length?`<ul>${history.slice(0,5).join('')}</ul>${entries.length>5?
          `<details><summary>Earlier entries (${entries.length-5})</summary><ul>${history.slice(5).join('')}</ul></details>`:''}`:
         `<button class="rs-first" data-book="deposit"><span class="rs-move" aria-hidden="true">↙</span>
           <span><b>Record your first deposit</b><small>Start with money you’ve already put aside.</small></span><span>→</span></button>`}
     </section>
     <small class="rs-foot">Recording savings here leaves your bank balances unchanged.</small>
   </section>`;
   if(entries.length)trend(entries);
   else{
     const slider=main.querySelector('.rs-plan input');
     const refresh=()=>{
       const monthly=cents(slider.value);
       slider.style.setProperty('--fill',100*(slider.value-slider.min)/(slider.max-slider.min)+'%');
       main.querySelector('.rs-plan output').textContent=fmt(monthly);
       slider.setAttribute('aria-valuetext',fmt(monthly)+' per month');
       main.querySelectorAll('.rs-plan dd').forEach((el,i)=>el.textContent=fmt(monthly*[3,6,12][i]));
     };
     slider.oninput=refresh;
     refresh();
   }
 }
 function reserveGoal(net){
   const goal=db.reserveGoal;
   if(!goal)return `<button class="rs-start" data-book="reserveGoal">
     <svg viewBox="0 0 66 56" aria-hidden="true"><circle cx="35" cy="27" r="24" fill="var(--sky)"/>
       <path fill="#83a798" d="M4 42q16-18 34-13l24 13Z"/><path fill="#2a6455" d="M8 45q21-22 47-4l8 4Z"/>
       <path d="M33 36V8" stroke="#243e38" stroke-width="2"/><path fill="#e77948" d="M34 8l20 7-20 7Z"/>
       <path d="M13 47h27m8 0h9" stroke="var(--pine)"/></svg>
     <span><b>Set a savings goal</b><small>Give the money you put aside a purpose.</small></span><span>＋</span>
   </button>`;
   const left=goal.target-net,percent=Math.min(100,Math.floor(100*net/goal.target));
   return `<article class="rs-goal">
     <div class="bk-line"><h2>${esc(goal.name)}</h2>${button('reserveGoal','Edit')}</div>
     <div class="rs-course" role="progressbar" aria-label="Progress toward ${esc(goal.name)}" aria-valuenow="${percent}" style="--done:${percent}%">
       <svg viewBox="0 0 34 29" aria-hidden="true"><path d="M16 1v19H3Z" fill="var(--sun)"/><path fill="var(--ochre)" d="M19 6v14h11Z"/>
       <path fill="var(--pine)" d="M1 22h32l-6 6H7Z"/></svg>
     </div>
     <div class="bk-line"><span>${left>0?fmt(left)+' to go':'✓ Goal reached'}</span><small>${percent}% of ${fmt(goal.target)}</small></div>
   </article>`;
 }
 function setGoal(){
   const goal=db.reserveGoal;
   const form=sheet(goal?'Edit savings goal':'Set a savings goal',
     text('name','What are you saving for?',goal?.name,true)+
     amount('target','Target amount ('+ctx.cur()+')',goal?goal.target/100:'')+
     '<output class="eb-preview" aria-live="polite"></output><small>Your entire real savings balance counts toward this goal.</small>',
     goal?'Save changes':'Set goal',data=>{
       const name=data.name.trim();
       if(!name||!positive(data.target))return 'Add a name and a positive target.';
       return commit({reserveGoal:{name,target:cents(data.target)}},reservePage);
     });
   form.elements.namedItem('name').placeholder='Emergency fund, new home…';
   const update=()=>{
     const target=cents(form.elements.target.value),left=target-balance();
     form.querySelector('output').textContent=target>0?
       (left>0?fmt(left)+' to go · '+fmt(Math.ceil(left/12))+' a month for a year':'You’ve already reached this goal.'):'';
   };
   form.oninput=update;update();
   if(goal){
     form.insertAdjacentHTML('beforeend','<button type="button" class="bk-delete">Remove goal</button>');
     form.querySelector('.bk-delete').onclick=()=>confirmChange('Remove goal?','All deposits and withdrawals stay in your savings history.','Remove goal',{reserveGoal:null},reservePage);
   }
 }
 function planner(){
   return `<div class="rs-plan">
     <h2>A little each month</h2><p>Try a monthly deposit to see how it adds up.</p>
     <label><output></output> per month
       <input type="range" min="100" max="20000" step="100" value="2000" aria-label="Monthly deposit preview">
     </label>
     <dl><div><dt>3 months</dt><dd></dd></div><div><dt>6 months</dt><dd></dd></div><div><dt>1 year</dt><dd></dd></div></dl>
     <small>Preview only. This won’t record a deposit.</small>
   </div>`;
 }
 function trend(entries){
   const region=main.querySelector('.rs-trend');
   const [year,month]=today().split('-').map(Number);
   const months=Array.from({length:6},(_,i)=>{
     const d=new Date(year,month-6+i,1,12);
     return {key:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),
       name:d.toLocaleDateString('en-IN',{month:'short'}),year:d.getFullYear(),plus:0,minus:0};
   });
   let balance=0;
   for(const r of entries){
     if(r.day<months[0].key){balance+=r.cents;continue}
     const m=months.find(x=>r.day.startsWith(x.key));
     if(m)m[r.cents>0?'plus':'minus']+=Math.abs(r.cents);
   }
   for(const m of months)m.end=balance+=m.plus-m.minus;
   const low=Math.min(0,...months.map(m=>m.end)),high=Math.max(0,...months.map(m=>m.end));
   const y=v=>66-57*(v-low)/(high-low||1);
   const x=i=>25+50*i;
   let line='M25 '+y(months[0].end);
   for(let i=1;i<months.length;i++){
     const mid=x(i)-25;
     line+=` C${mid} ${y(months[i-1].end)} ${mid} ${y(months[i].end)} ${x(i)} ${y(months[i].end)}`;
   }
   region.innerHTML=`<div class="bk-line"><h2>Balance over time</h2><small></small></div>
     <div class="rs-chart">
       <svg viewBox="0 0 300 74" preserveAspectRatio="none" aria-hidden="true">
         <defs><linearGradient id="rs-fill" x2="0" y2="1"><stop stop-color="var(--sage)" stop-opacity=".34"/><stop offset="1" stop-color="var(--sage)" stop-opacity=".04"/></linearGradient></defs>
         <path d="${line} V71 H25Z" fill="url(#rs-fill)"/>
         <path d="M25 ${y(0)}H275" stroke="var(--rule)" stroke-dasharray="3 4"/>
         <path d="${line}" stroke="var(--gain)" stroke-width="2" vector-effect="non-scaling-stroke"/>
       </svg>
       ${months.map(m=>`<button type="button" style="--height:${y(m.end)/74}" aria-label="${m.name} ${m.year} · ${fmt(m.end)}"><i></i>${m.name}</button>`).join('')}
     </div>
     <dl aria-live="polite"><div><dt>Deposited</dt><dd></dd></div><div><dt>Withdrawn</dt><dd></dd></div><div><dt>Balance</dt><dd></dd></div></dl>`;
   const tabs=region.querySelectorAll('.rs-chart button');
   function selectMonth(i){
     const m=months[i];
     region.querySelector('.bk-line small').textContent=m.name+' '+m.year;
     tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
     region.querySelectorAll('dd').forEach((dd,j)=>dd.textContent=fmt([m.plus,m.minus,m.end][j]));
   }
   tabs.forEach((b,i)=>b.onclick=()=>selectMonth(i));
   selectMonth(5);
 }
 function fundEntry(withdraw){
   sheet(withdraw?'Record withdrawal':'Record deposit',amount('value','Amount ('+ctx.cur()+')')+date()+text('note','Note · optional')+'<small>Only record money you’ve already moved. This won’t transfer funds.</small>','Record',data=>{
     if(!positive(data.value))return 'Enter a positive amount.';
     const value=cents(data.value)*(withdraw?-1:1);
     if(!Number.isSafeInteger(value+balance()))return 'Check the amount.';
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
   for(const c of window.earnedBack.allCosts(db.earnedBack))linked.add(c.txnId);
   const options=rows().filter(t=>t.id&&!linked.has(t.id)&&t.amount>0&&t.due<=today()&&
     !t.tripId&&!t.meal&&!t.foodOrder&&!t.visitId&&!t.ticket);
   const form=sheet('I bought it',`<h3>${esc(w.name)}</h3><small>Original target · ${fmt(w.target)}</small>`+
     (options.length?select('source','Payment','<option value="">Record a new expense</option>'+options.map(t=>
       `<option value="${esc(t.id)}">Link · ${esc(t.name||t.category)} · ${fmt(cents(t.amount))} · ${dateLabel(t.due)}</option>`).join('')):'')+
     '<fieldset><div class="bk-pair">'+amount('paid','Actually paid ('+ctx.cur()+')',w.target/100)+date()+'</div>'+
     paidLess.fields+select('account','Paid from',accOpts(db.settings.lastAcc||'',()=>true,'No account'))+
     text('category','Category','Shopping')+'</fieldset><output aria-live="polite"></output>'+
     '<p>Future discounts and earned value cover purchases in order, then flow to your wishlist. Real savings stay separate.</p>',
     'Move to Purchases',data=>{
       const existing=options.find(t=>t.id===data.source);
       if(data.source&&!existing)return 'Choose a valid expense.';
       if(!existing&&!positive(data.paid))return 'Enter the price you paid.';
       const {deal,error}=priceControl.read();
       if(error)return error;
       const purchaseId=existing?.id||uid();
       const next=wishes().map(x=>x===w?{...w,claimed:true,purchaseId,boughtAt:Date.now()}:x);
       return commit({wishes:next},()=>{draw('receipts');scrollTo(0,0)},existing?null:()=>{
         addTxn({id:purchaseId,deal,type:'out',note:w.name,amount:cents(data.paid)/100,cat:data.category.trim()||'Shopping',
           accountId:data.account,at:fromIso(data.day)});
         db.settings.lastAcc=data.account;
       });
     });
   const f=form.elements,group=form.querySelector('fieldset');
   const total=virtualTotal();
   const priceControl=paidLess.bind(form,f.paid,cash);
   const free=total-projection(total).claimed.reduce((n,x)=>n+x.paid,0);
   function preview(){
     const linked=options.find(t=>t.id===f.source?.value);
     group.hidden=group.disabled=!!linked;
     priceControl.update(!linked);
     const paid=cents(linked?.amount??f.paid.value);
     const extra=!linked&&!f.usual.disabled?Math.max(0,cents(f.usual.value)-paid):0;
     const available=Math.max(0,free+extra);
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
 const padlock=`<svg class="qs-lock" aria-hidden="true" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>`;
 const earned=window.earnedBack.create({...ctx,rows,fmt,cents,positive,button,amount,text,select,date,dateLabel,
   sheet,commit,confirmChange,show:notice=>draw(tab,notice),projection,receiptTotal,padlock});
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
       dismiss();draw();scrollTo(0,0);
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
 // A boathouse on the far shore. All colours share the Finance theme.
 const lake=`<svg class="rs-lake" aria-hidden="true" viewBox="0 0 440 194">
   <defs>
     <linearGradient id="rs-air" x2="0" y2="1">
       <stop stop-color="var(--dawn)"/><stop offset="1" stop-color="var(--light)"/>
     </linearGradient>
     <linearGradient id="rs-inlet" x2="0" y2="1">
       <stop stop-color="var(--shallows)"/><stop offset="1" stop-color="var(--deep)"/>
     </linearGradient>
     <linearGradient id="rs-fade" x1=".26">
       <stop stop-color="var(--dawn)"/><stop offset="1" stop-color="var(--dawn)" stop-opacity="0"/>
     </linearGradient>
     <path id="rs-pine" d="M0 0v-8h-10l6-13-4 2 6-14-4 2 6-19 6 19-4-2 6 14-4-2 6 13H1v8Z"/>
   </defs>
   <path d="M0 0h440v115H0Z" fill="url(#rs-air)"/>
   <circle fill="var(--gold)" opacity=".19" cx="306" cy="55" r="48"/>
   <circle fill="var(--gold)" cx="306" cy="55" r="34"/>
   <path stroke="var(--glint)" d="M278 43h27m-56 6h31m53-21h41m-26 5h35" stroke-width="2"/>
   <path fill="var(--glint)" d="M177 43q7-6 21-4 8-10 18-5 13-21 30-4 14-2 19 9 9-1 14 4ZM354 54q5-4 14-4 9-14 24-5 9-5 16 4 10 0 18 5Z"/>
   <path stroke="var(--pine)" stroke-width="1.7" d="M212 17q6 0 9 5 2-7 8-7m4 10q4-1 7 3 1-5 6-6"/>
   <path fill="var(--ridge)" d="m45 116 112-47 29 6 52-27 25 15 12-4 54 22 42-31 24 11 45-23v84Z"/>
   <path fill="var(--glint)" opacity=".8" d="m206 65 32-17 23 14-15-4-10 4-4-5-4 4-8-1Zm145 0 20-15 20 10-17-3-5 4-4-3Z"/>
   <path fill="var(--isle)" d="M51 111Q167 38 251 85T440 57v65H51Z"/>
   <path fill="var(--wood)" d="M73 118q77-67 155-20t212-40v73H73Z"/>
   <path fill="url(#rs-inlet)" d="M0 109h440v85H0Z"/>
   <path fill="var(--glint)" opacity=".46" d="M286 109h44l-9 8 9 4-36 2 6-6Z"/>
   <path stroke="var(--glint)" stroke-width="2" d="M261 115h50m-26 11h49m-36 7h18m-24 6h13m-69-16h28m-75 18h61m126 9h44m-12 9h22m-64 5h14"/>
   <g fill="var(--wood)">${[[212,112,.7],[227,107,.94],[240,112,.55],[319,115,.85],[333,110,1.2],[373,101,.74],[393,100,1.25],[429,113,1.91]].map(([x,y,s])=>`<use href="#rs-pine" transform="translate(${x} ${y}) scale(${s})"/>`).join('')}</g>
   <path fill="var(--forest)" d="M0 129q114-42 201-24l54 10H81v18Zm296-12q77-9 144-20v28Z"/>
   <path opacity=".35" fill="var(--forest)" d="M301 120h139v26l-24-9-25 3-8-8h-48l6-6Z"/>
   <path fill="#ffedbd" d="m330 90 28-33 26 33v24h-54Z"/>
   <path fill="#c58655" d="M384 89h39v25h-39Z"/>
   <path fill="#cf5c38" d="M358 54h42l30 38h-46Z"/>
   <path fill="#663a31" d="m320 92 38-40 33 40h-9l-24-29-29 29Z"/>
   <path fill="#884e3b" d="M395 52h9v22h-9Z"/>
   <path fill="var(--glint)" opacity=".83" d="M397 47q-4-9-11-8t-13-3q-8-1-9 4 1 3 9 2 5 4 13 2Z"/>
   <path fill="#2c4842" d="M342 93h14v21h-14Zm18-2h15v14h-15Zm34 1h17v12h-17Z"/>
   <path fill="#ffc665" d="M362 93h5v10h-5Zm7 0h4v10h-4Zm27 1h6v8h-6Zm8 0h5v8h-5Z"/>
   <circle cx="357" cy="79" r="4" fill="#2b423d"/>
   <path d="M310 115h118m-107 0v11m28-11v11m28-11v10m26-10v16" stroke="#664036" stroke-width="4"/>
   <path d="M314 113h107" stroke="#efa05f" stroke-width="2"/>
   <use href="#rs-pine" fill="var(--forest)" transform="translate(420 134) scale(1.65)"/>
   <g transform="translate(247 127)">
     <ellipse cx="48" cy="31" rx="58" ry="4" fill="var(--forest)" opacity=".65"/>
     <path d="M0 18q41-8 98-6L76 26H14Z" fill="#ffd88f" stroke="#443a31" stroke-width="1.8"/>
     <path d="M12 17q48-6 76-3l-20 6-52 1Z" fill="#774835"/>
     <path d="M0 18q46 7 98-6L79 27q-31 7-68 2Z" fill="#dd613c" stroke="#43382d" stroke-width="1.8"/>
     <path d="M9 22q44 6 77-3" stroke="#ffdf95" stroke-width="2"/>
     <path d="m66 5-28 30" stroke="#56372a" stroke-width="3"/>
     <path d="m26 38 12-13 5 4-9 12Z" fill="#f5bc6c"/>
   </g>
   <path stroke="var(--glint)" stroke-width="1.7" d="M252 162h25m14 4h47m-38 6h18m10-12h31M224 151h18m-55 27h46"/>
   <path fill="var(--wood)" d="M440 155q-15 0-27 12-15-5-23 7-22-3-44 20h94Z"/>
   <path fill="var(--forest)" d="M440 171q-26-10-35 9-10-5-22 3-10-1-22 11h79ZM0 194v-22q136-21 212 4t92 18Z"/>
   <path d="M0 0h250v194H0Z" fill="url(#rs-fade)"/>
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
 // A close-up on the locked card and the full harbour after unlocking.
 const harbour=compact=>`<svg class="qs-harbour" aria-hidden="true" viewBox="${compact?'184 8 248 180':'0 0 440 188'}" preserveAspectRatio="xMidYMid slice">
   <defs>
     <linearGradient id="qs-sky" x2="0" y2="1">
       <stop stop-color="var(--qs-sky)"/><stop offset=".45" stop-color="#526d83"/><stop offset=".71" stop-color="#e7a681"/>
     </linearGradient>
     <linearGradient id="qs-shade"><stop stop-color="var(--qs-sky)"/><stop offset="1" stop-color="var(--qs-sky)" stop-opacity="0"/></linearGradient>
     <linearGradient id="qs-ray"><stop stop-color="#ffdd97" stop-opacity="0"/><stop offset="1" stop-color="#fff1b1" stop-opacity=".63"/></linearGradient>
     <linearGradient id="qs-bay" x2="0" y2="1"><stop stop-color="#6c999a"/><stop offset="1" stop-color="#245463"/></linearGradient>
     <g id="qs-pine" fill="currentColor"><path d="M0 0l-5 16 2-1-5 11 3-1-6 13h22L5 25l3 1-5-11 2 1Z"/><path d="M-1 35h2v9h-2z"/></g>
   </defs>
   <path fill="url(#qs-sky)" d="M0 0h440v188H0z"/>
   <g fill="#ffebba">
     <circle cx="254" cy="48" r="38" opacity=".065"/><circle cx="254" cy="48" r="29" opacity=".1"/>
     <path d="M258 26a22 22 0 1 0 17 31 20 20 0 0 1-17-31Z"/>
     <path d="M299 21l1.4 5 4.6 1-4.6 1.4L299 33l-1.3-4.6L293 27l4.7-1ZM206 50l1 3.5 3 1-3 1-1 3.5-1-3.5-3-1 3-1ZM381 49l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/>
     <circle cx="175" cy="28" r="1.4"/><circle cx="200" cy="16" r="1"/><circle cx="218" cy="37" r=".9"/>
     <circle cx="276" cy="15" r=".9"/><circle cx="284" cy="51" r="1.3"/><circle cx="349" cy="22" r="1.3"/>
     <circle cx="319" cy="43" r="1"/><circle cx="390" cy="29" r=".8"/><circle cx="411" cy="62" r="1.4"/>
   </g>
   <path d="M339 65 143 74V117l196-48Z" fill="url(#qs-ray)"/>
   <path fill="#e5c0a1" opacity=".55" d="M106 87q9-5 24-4 14-18 32-6 10-6 17 3 16 0 22 7Zm260-2q7-4 16-3 9-9 19-5 12-12 24-2l15-1v11Z"/>
   <path fill="#766f79" d="M81 133v-22l60-10 38 6 32-11 35 12 50-17 44 17 39-11 61 13v23Z"/>
   <path fill="#405c66" d="M0 105q120-44 227 12l33 1q47-22 90-8l90-29v52H0Z"/>
   <path d="M0 122h440v66H0Z" fill="url(#qs-bay)"/>
   <g fill="none" stroke-linecap="round">
     <path stroke="#ffe1a3" stroke-width="2" d="M225 125h43m-38 4h25m-17 5h30m-39 6h18m-8 6h21m-27 11h10m1 9h8"/>
     <path stroke="#98c0b4" stroke-width="1.7" d="M287 127h20m-39 15h26m-84-7h13m80 33h27m-150-11h33m79 18h13m-24-20h34m-82 22h26"/>
   </g>
   <g transform="translate(257 119)">
     <path fill="#173740" d="M-5 24h34l-6 6H0Z"/>
     <path fill="#ffedc2" d="M11 0v22H-4Z"/><path fill="#df8158" d="m14 6 10 16H14Z"/>
     <path stroke="#163a40" stroke-width="1.7" stroke-linecap="round" d="M0 33h18"/>
   </g>
   <path fill="#24464e" d="M282 142l8-8 18-3 9-16 14-2 25-6 25 2 22-9 37-8v75l-70-5-20-10-31-2-12-8Z"/>
   <path fill="#538278" d="M305 131q12-23 49-23l36-2-29 23-27-3Z"/>
   <path fill="#f7d496" d="M348 117q-37 13-5 12t20 10l16-2q10-11-26-11t-2-9Z"/>
   <g fill="#173641">
     <path d="M329 73h27v5h-27Z"/><path d="M341 48h2v11h-2Z"/>
     <path fill="#fa8857" d="m329 61 13-10 14 10Z"/>
     <path fill="#ffda87" d="M334 61h16v12h-16Z"/>
     <path fill="#fff2ca" d="M334 78h16l6 41h-28Z"/>
     <path fill="#d4aa87" d="M345 78h5l6 41h-8Z"/>
     <path fill="#d95637" d="M333 84h18l2 11h-22Zm-3 19h24l1 9h-26Z"/>
     <path d="M340 109h5v10h-5Zm0-20h4v5h-4Z"/>
     <path fill="none" stroke="#162e3b" stroke-width="2" d="M333 73V61h18v12m-8-12v12m-16-4h31m-30 0v6m28-6v6"/>
     <circle cx="338" cy="66" r="12" fill="#ffcc67" opacity=".23"/><circle cx="338" cy="66" r="3.1" fill="#fffee2"/>
     <path fill="#ffe9bd" d="M361 107l13-13 13 13v15h-26Z"/>
     <path fill="#ce6849" d="m356 107 18-16 18 16Z"/><path d="M370 112h7v10h-7Z"/>
   </g>
   <g color="#173b40"><use href="#qs-pine" transform="translate(314 89) scale(.8)"/><use href="#qs-pine" transform="translate(396 72) scale(1.35)"/><use href="#qs-pine" transform="translate(418 55) scale(1.75)"/></g>
   <path fill="#173b40" d="M291 188q16-21 43-19 12-22 38-19 10-35 44-29l24-13v80Z"/>
   <path fill="#102e38" d="M330 188q22-25 48-17 11-22 30-17 10-18 32-22v56Z"/>
   <g color="#102e38"><use href="#qs-pine" transform="translate(399 115) scale(1.2)"/><use href="#qs-pine" transform="translate(422 89) scale(1.6)"/></g>
   ${compact?'':'<path fill="var(--qs-sky)" d="M0 0h135v188H0Z"/><path fill="url(#qs-shade)" d="M134 0h104v188H134Z"/>'}
 </svg>`;
 function quietHeader(total,discounts,back,fromOrders){
   const label=fmt(total);
   const sources=[];
   if(fromOrders)sources.push(['Your edge',fromOrders]);
   if(!fromOrders||discounts>fromOrders)sources.push([fromOrders?'Other discounts':'Discounts',discounts-fromOrders]);
   sources.push(['Earned back',back]);
   return `<header class="qs-head">
     <div class="qs-scene">
       ${harbour(false)}
       <div class="bk-stat"><h1>Quiet savings</h1>
         <strong class="bk-num" style="--digits:${label.length}">${label}</strong>
         <small>Virtual value only</small>
         ${button('purchase','＋ Purchase','','btn')}
       </div>
       <button class="eb-lock" data-book="lock" aria-label="Lock and return to savings">${padlock}</button>
     </div>
     <dl>${sources.map(([source,n])=>`<div><dt>${source}</dt><dd>${fmt(n)}</dd></div>`).join('')}</dl>
   </header>`;
 }
 function draw(next=tab,notice){
   if(!unlocked||disposed)return;
   tab=next;
   const nav=document.querySelector('#sectionNav');
   nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
   const tracking=tab==='earned';
   nav.querySelector(tracking?'[href="#/money/reserve/earned"]':'[href="#/money/reserve"]')?.setAttribute('aria-current','page');
   const back=earned.total();
   if(tracking){
     main.innerHTML=`<section class="bk private-book eb-page fade">${earned.page(notice,back)}
       ${button('pin','Change PIN','','qs-pin')}</section>`;
     return;
   }
   const wins=rows().filter(t=>gap(t)>0);
   const discounts=wins.reduce((n,t)=>n+gap(t),0);
   const fromOrders=wins.reduce((sum,t)=>sum+(t.foodOrder?.edge||0),0);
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
   main.innerHTML=`<section class="bk private-book qs-page fade">
     ${quietHeader(total,discounts,back,fromOrders)}
     <div class="bk-tabs">${[['wishes','Wishlist'],['receipts','Purchases']].map(([key,label])=>
       `<button data-book="${key}" class="${tab===key?'current':''}" aria-pressed="${tab===key}">${label}</button>`).join('')}</div>
     ${tab==='wishes'?`
       ${receiving?`<button class="qs-next" data-book="receipts">
          <span><small>Covering a purchase first</small><b>${esc(receiving.name)}</b></span>
          <b>${fmt(receiving.left)} to go →</b></button>`:''}
       ${pending.length?wishCard(pending[0],0):`<div class="bk-hero bk-empty"><h2>What’s on your wishlist?</h2><p>Give your discounts and everyday savings a destination.</p>${ascent()}</div>`}
       ${pool>0?`<p class="bk-free">${fmt(pool)} available for a new wish</p>`:''}
       ${button('wish','＋ Add wish','','qs-add')}
       ${pending.slice(1).map((w,i)=>wishCard(w,i+1)).join('')}
       <small class="qs-note">${pending.length>1?'Wishes fill in order. ':''}Wishlist progress is virtual. Your real savings stay separate.</small>
       `:`${pool<0?`<p>${fmt(-pool)} left to cover on purchases. New savings go here first.</p>`:''}
          ${claimed.length?'<h2>Purchased wishes</h2>'+claimed.map(w=>boughtCard(w,w===receiving)).join(''):''}
          ${history(otherWins,receipt)||(!claimed.length?'<p>Use + Purchase to record a new discount or compare an existing ledger entry.</p>':'')}`}
     ${button('pin','Change PIN','','qs-pin')}
   </section>`;
 }
 function handle(e){
   const el=e.target.closest('[data-book]');
   if(!el)return;
   const {book:op,id}=el.dataset;
   if(reserve&&!unlocked){
     if(op==='quiet')requestPin();
     if(op==='reserveGoal')setGoal();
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
     case 'wishes':case 'receipts':draw(op);scrollTo(0,0);break;
     case 'addCollection':case 'editCollection':case 'addPurchase':case 'editPurchase':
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
   if(ctx.openWishlist||ctx.openEarned){
     window.history.replaceState(null,'','#/money/reserve');
     requestPin(false,ctx.openEarned?'earned':'wishes');
   }
 }else bindEntrance();
};
