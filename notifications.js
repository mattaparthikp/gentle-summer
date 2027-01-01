'use strict';
// This device's review queue is deliberately outside notebook sync and exports.
window.createInbox=({store,mast,main,esc,uid,today,cash,accOpts,addTxn,save,render,toast,read})=>{
  const key='gs.inbox.'+store;
  const labels={expense:'Expense',income:'Income',transfer:'Transfer',movie:'Movie ticket',voucher:'Voucher'};
  const paths={expense:'M5 5l14 14M7 19h12V7',income:'M19 19 5 5M5 17V5h12',transfer:'M3 7h17l-4-4m5 14H4l4 4',
    movie:'M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6ZM15 5v3m0 3v2m0 3v3',
    voucher:'M3 4h9l10 10-8 8L3 11ZM8 8h.1'};
  const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const art=`<svg class="post" viewBox="0 0 146 98" fill="none" stroke="none" aria-hidden="true">
    <circle fill="#f6b671" cx="99" cy="38" r="31"/>
    <path fill="#e9d6b4" d="M6 79q19-28 53-17t79-8v28H6Z"/>
    <path fill="#92afa0" d="M10 81q34-2 68-16t63 15z"/>
    <g stroke="#214e44" stroke-width="1.7"><path d="M5 83h134M21 33q5-1 9 4 3-7 11-8m7-9q4-1 7 3 3-5 8-5"/>
    <path fill="#2f6156" d="M44 81V47l30-21 31 21v34z"/>
    <path fill="#fffcf0" d="M54 68V32h42v36"/><path d="M63 42h23m-23 6h17"/>
    <path fill="#ed8957" d="M44 81V47l31 20 30-20v34z"/>
    <path fill="#f9ac77" d="m44 81 31-21 30 21z"/>
    <path d="m111 24 4-6m-1 12 8-2m-9 8 7 3"/></g></svg>`;
  mast.querySelector('#gs-account').insertAdjacentHTML('beforebegin',
    `<button id="gs-bell" aria-label="Notifications">${icon('M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0M12 2v1')}<b hidden></b></button>`);
  const bell=mast.querySelector('#gs-bell');
  bell.onclick=()=>location.hash='#/notifications';
  const inr=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0});
  function queue(){
    try{
      const all=JSON.parse(localStorage.getItem(key)||'[]');
      return Array.isArray(all)?all.filter(x=>x?.id&&Object.hasOwn(labels,x.kind)):[];
    }catch{return []}
  }
  let dialog,active=false;
  const overdue=()=>window.daily.due(read()).length;
  function badge(){
    const n=queue().length+overdue();
    bell.lastChild.hidden=!n;
    bell.lastChild.textContent=n;
    bell.ariaLabel=n?'Notifications, '+n+' to review':'Notifications';
  }
  function write(items){
    localStorage.setItem(key,JSON.stringify(items));
    badge();
  }
  function leave(){
    active=false;
    dialog?.close();
    dialog?.remove();
    dialog=null;
  }
  window.addEventListener('storage',e=>{
    if(e.key===key){
      badge();
      if(active&&!dialog?.open)draw();
    }
  });
  function sheet(title,body){
    dialog?.remove();
    const d=dialog=document.createElement('dialog');
    d.className='tr-sheet gs-review';
    d.setAttribute('aria-labelledby','review-title');
    d.innerHTML=`<header><h2 id="review-title">${title}</h2><button aria-label="Close"></button></header>
      <form autocomplete="off">${body}<p role="alert" hidden></p></form>`;
    document.body.append(d);
    d.querySelector('header button').onclick=()=>d.close();
    d.onclose=()=>{d.remove();if(d===dialog)dialog=null};
    d.showModal();
    return d.querySelector('form');
  }
  const error=(form,msg)=>{
    const el=form.querySelector('[role=alert]');
    el.hidden=false;el.textContent=msg;el.scrollIntoView({block:'nearest'});
  };
  const when=v=>v?new Date(v+'T12:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'Check date';
  const localDate=t=>{
    const d=new Date(t);
    return isNaN(+d)?'':new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
  };
  const duplicates=(db,v)=>db.txns.filter(t=>t.type===(v.kind==='income'?'in':v.kind==='transfer'?'xfer':'out')&&
    +v.amount>0&&+t.amount===+v.amount&&localDate(t.at??t.due)===v.day);
  function draw(){
    const all=queue();
    main.innerHTML=`<section class="gs-inbox">
      <div class="gs-in-head"><h1>Notifications</h1><button class="gs-paste">+ Paste SMS</button></div>
      <a class="dy-inbox" href="#/daily/reminders">${overdue()?overdue()+' due · View reminders':'Reminders'} <span>→</span></a>
      <div class="gs-letter" ${overdue()&&!all.length?'hidden':''}>${art}<div><h2>${all.length?'A quick look?':'All caught up.'}</h2>
        <p>${all.length?'Check each suggestion. Only what you approve goes into your notebook.':'Share a text to Gentle Summer or paste it here to review it first.'}</p></div></div>
      ${all.length?`<h3>Waiting for you <b>${all.length}</b></h3>`:''}
      <div class="gs-stack">${all.map((v,i)=>{
        const line=v.kind==='movie'?[v.venue,when(v.show),v.time]:v.kind==='voucher'?[v.offer,v.code]:[v.category,when(v.day)];
        return `<article class="gs-suggestion" data-kind="${esc(v.kind)}">
          <div><i>${icon(paths[v.kind])}</i><span><small>${labels[v.kind]}</small><strong>${esc(v.name||'Check the details')}</strong></span>
          ${v.amount?`<b>${inr.format(v.amount)}</b>`:''}</div>
          <p>${esc(line.filter(Boolean).join(' · '))}</p>
          ${duplicates(read(),v).length?'<small class="gs-caution">Similar payment in Ledger</small>':''}
          <footer><button data-drop="${i}">Dismiss</button><button data-review="${i}">Review ${icon('M4 12h15m-6-6 6 6-6 6')}</button></footer>
        </article>`;
      }).join('')}</div>
      <details><summary>How messages work</summary><p>${window.summerAndroid?'Share a text to Gentle Summer or paste it here. <button type="button" class="gs-paste-alerts gs-link">Manage Android alerts</button>':'On Android, share a message to the installed app or paste it here. The optional Android helper can flag new Messages alerts. This page can’t read your SMS inbox.'}</p>
        <p>We look for payments, income, film tickets and vouchers. Check the amount, account and date against your records. A text alone doesn’t prove a payment.</p>
        <p>Pending fields stay in this browser. The full text isn’t saved. Approved entries follow your notebook’s sync settings.</p></details>
      </section>`;
    main.querySelector('.gs-paste').onclick=paste;
    main.querySelector('.gs-paste-alerts')?.addEventListener('click',()=>window.summerAndroid.alerts());
    for(const b of main.querySelectorAll('[data-review]'))b.onclick=()=>review(all[b.dataset.review]);
    for(const b of main.querySelectorAll('[data-drop]'))b.onclick=()=>dismiss(all[b.dataset.drop]);
  }
  function dismiss(v){
    try{write(queue().filter(x=>x.id!==v.id))}
    catch{return toast('Unable to dismiss. Check device storage.')}
    dialog?.close();draw();toast('Dismissed');
  }
  function enqueue(drafts){
    const all=queue(),seen=new Set(all.map(v=>v.signature));
    let added=0;
    for(const draft of drafts){
      const signature=JSON.stringify({...draft,day:draft.day||today()});
      if(seen.has(signature)||all.length>=60)continue;
      seen.add(signature);
      all.unshift({...draft,id:uid(),signature,day:draft.day||today()});
      added++;
    }
    if(added)write(all);
    return added;
  }
  function paste(){
    const form=sheet('Check a message',`<label>SMS text<textarea name="sms" rows="6" maxlength="16000" required spellcheck="false" placeholder="Paste a payment alert, booking or voucher…"></textarea></label>
      <small>Separate up to 20 messages with a blank line. Never paste a password, PIN or verification code.</small>
      <button class="tr-primary">Find suggestions</button>`);
    form.onsubmit=e=>{
      e.preventDefault();
      const drafts=messageDrafts(form.elements.sms.value,true);
      form.elements.sms.value='';
      if(!drafts.length)return error(form,'No supported confirmation found. For safety, security codes and unsuccessful payments are skipped.');
      try{
        if(!enqueue(drafts))return error(form,'Already waiting for review, or the inbox is full.');
      }catch{return error(form,'Check available device storage.')}
      dialog.close();draw();
    };
  }
  async function open(token){
    active=true;draw();
    if(!token)return;
    history.replaceState(null,'','#/notifications');
    if(token==='ignored')return toast('No supported confirmation found.');
    if(!/^[\da-f-]{36}$/i.test(token))return toast('Could not read this share. Try pasting it.');
    try{
      const box=await caches.open('gs-incoming');
      const path=new URL('incoming/'+token,document.baseURI);
      const data=await box.match(path);
      if(!data||Number(data.headers.get('expires-at'))<Date.now()){
        await box.delete(path);
        return toast('Share expired. Please share again.');
      }
      if(!enqueue(await data.json()))toast('Already pending or inbox full.');
      await box.delete(path);
      if(active)draw();
    }catch{toast('Try pasting the message instead.')}
  }

  function review(v){
    const db=read();
    const currency=db.settings.currency||'INR';
    const convert=currency!=='INR';
    const input=(key,title,value='',type='text',attrs='required')=>`<label>${title}<input name="${key}" type="${type}" maxlength="120" value="${esc(value)}" ${attrs}></label>`;
    const select=(key,title,opts)=>`<label>${title}<select class="pk-native" name="${key}">${opts}</select></label>`;
    const form=sheet('Does this look right?',select('kind','Save as',Object.keys(labels).map(k=>`<option value="${k}" ${k===v.kind?'selected':''}>${labels[k]}</option>`).join(''))+
      `<div class="gs-fields"></div><p class="gs-caution" hidden></p><small class="gs-target"></small>
       <footer><button type="button" data-wrong>Dismiss</button><button type="submit" class="tr-primary">Confirm</button></footer>`);
    const f=form.elements;
    const action=form.querySelector('[type=submit]');
    const warn=form.querySelector('.gs-caution');
    const target=form.querySelector('.gs-target');
    form.querySelector('[data-wrong]').onclick=()=>dismiss(v);
    const accounts=accOpts('',()=>true,'No account');
    const values=()=>Object.fromEntries(new FormData(form));
    let priceControl;
    function fields(){
      const k=f.kind.value;
      const movie=k==='movie',voucher=k==='voucher',transfer=k==='transfer';
      const parts=input('name',movie?'Film':voucher?'App or shop':'Name',v.name)+
        (voucher?input('offer','Offer',v.offer)+input('code','Code',v.code)+input('expiry','Expires · optional',v.expiry,'date',''):
         (movie?input('venue','Theatre',v.venue)+
           `<div class="tr-pair">${input('show','Show date',v.show,'date')}${input('time','Show time',v.time,'time','')}</div>`+
           input('seat','Seats · optional',v.seat,'text','')+
           select('payment','Ticket payment','<option value="none">Cinema only · no charge</option><option value="new">Also record a new expense</option>'):'')+
         `<div class="gs-money"><div class="tr-pair">${input('amount',convert?'Amount in '+currency:'Amount',convert?'':v.amount||'','number','inputmode="decimal" required step="0.01" min="0.01"')}${input('day','Payment date',v.day,'date','required max="'+today()+'"')}</div>
           <div class="tr-pair">${select('accountId',k==='income'?'Receive into':'Pay from',accounts)}
             ${transfer?select('to','Receive into',accounts):movie?'':input('category','Category',k===v.kind?v.category:k==='income'?'Income':'Other')}</div></div>`);
      form.querySelector('.gs-fields').innerHTML=parts;
      priceControl=null;
      if(movie||k==='expense'){
        form.querySelector('.gs-money').insertAdjacentHTML('beforeend',paidLess.fields);
        priceControl=paidLess.bind(form,f.amount,cash);
      }
      if(movie){
        const choices=convert?[]:db.txns.filter(t=>t.type==='out'&&t.id&&t.amount>0&&!t.ticket&&!t.visitId&&!t.meal&&!t.foodOrder&&!t.tripId&&!t.deal&&
          !window.earnedBack.allCosts(db.earnedBack).some(c=>c.txnId===t.id)&&(!v.amount||t.amount===v.amount));
        for(const t of choices.slice().reverse())f.payment.add(new Option('Link · '+(t.note||'Expense')+' · '+cash(t.amount)+' · '+when(localDate(t.at??t.due)),t.id));
      }
      form.querySelector('[role=alert]').hidden=true;
      update();
    }
    function update(){
      const k=f.kind.value,movie=k==='movie',voucher=k==='voucher';
      const money=form.querySelector('.gs-money');
      if(money){
        money.hidden=movie&&f.payment.value!=='new';
        for(const el of money.querySelectorAll('input,select'))el.disabled=money.hidden;
        priceControl?.update(!money.hidden);
      }
      const d=values();
      const similar=duplicates(db,movie?{...d,kind:'expense'}:d).length;
      warn.hidden=!similar;
      warn.textContent='A payment with the same amount and date is already in Ledger. Check before adding another.';
      target.textContent=voucher?'Adds a voucher only.':movie?d.payment==='new'?'Adds a ticket and one Entertainment expense.':
        d.payment==='none'?'Adds a ticket to Cinema without changing Finance.':'Renames the selected payment to this film and sets its category to Entertainment. No additional charge.':
        (d.accountId?'Check the selected account.':'No account selected.')+' This updates Ledger'+(d.category==='Food'?' and Dining.':'.');
      if(convert&&money&&!money.hidden)target.textContent='Enter the equivalent in '+currency+'. No automatic conversion. '+target.textContent;
      action.textContent=movie?'Confirm ticket':voucher?'Save voucher':'Add to Ledger';
    }
    f.kind.onchange=fields;
    form.addEventListener('input',e=>{if(e.target!==f.kind)update()});
    fields();
    form.onsubmit=async e=>{
      e.preventDefault();
      if(action.disabled)return;
      const d=values(),name=d.name.trim(),movie=d.kind==='movie',voucher=d.kind==='voucher',transfer=d.kind==='transfer';
      if(!name||movie&&!d.venue.trim()||voucher&&(!d.offer.trim()||!d.code.trim()))return error(form,'Complete the missing details.');
      if(transfer&&(!d.accountId||!d.to||d.accountId===d.to))return error(form,'Choose two different accounts.');
      if(d.amount&&(!Number.isSafeInteger(Math.round(d.amount*100))||+d.amount<=0||d.day>today()))return error(form,'Check the amount and payment date.');
      const comparison=priceControl?.read()??{};
      if(comparison.error)return error(form,comparison.error);
      const code=s=>s.trim().toLowerCase();
      if(movie&&db.visits.some(x=>x.due===d.show&&code(x.name||'')===code(name)&&x.time===(d.time||'')))return error(form,'This show is already in Cinema.');
      if(voucher&&db.offerWallet.some(x=>code(x.app)===code(name)&&code(x.code)===code(d.code)))return error(form,'This voucher is already saved.');
      if(duplicates(db,d).length&&!await summerConfirm('Another payment?','The same amount appears in Ledger on this date. Continue only if this is a separate payment.','Add another'))return;
      if(!form.isConnected||read()!==db)return;
      action.disabled=true;
      const previous={txns:db.txns,accounts:db.accounts,cinemas:db.cinemas,visits:db.visits,offerWallet:db.offerWallet};
      let saved=false;
      try{
        if(!queue().some(r=>r.id===v.id))return error(form,'This suggestion was already handled.');
        if(movie&&!['none','new'].includes(d.payment)&&!db.txns.some(t=>t.id===d.payment))return error(form,'Please choose a payment again.');
        const id='msg-'+v.id;
        if([...db.txns,...db.visits,...db.offerWallet].some(x=>x.id===id))return dismiss(v);
        db.txns=[...db.txns];db.accounts=db.accounts.map(a=>({...a}));
        if(voucher){
          db.offerWallet=[{id,app:name,description:d.offer.trim(),code:d.code.trim(),expiry:d.expiry,used:'',type:'text',tags:['other'],notes:'',limit:0,minimum:0},...db.offerWallet];
          voucherWallet.validate(db.offerWallet);
        }else{
          let extra={};
          if(movie){
            const venue=d.venue.trim();
            const cinema=db.cinemas.find(x=>code(x.name)===code(venue))||{id:uid(),name:venue};
            if(!db.cinemas.includes(cinema))db.cinemas=[...db.cinemas,cinema];
            const tx=d.payment==='new'?id:d.payment==='none'?'':d.payment;
            const ticket={venue,show:d.show,time:d.time,seat:d.seat.trim(),ref:''};
            const old=db.txns.find(t=>t.id===tx);
            db.visits=[...db.visits,{id,parent:cinema.id,name,due:d.show,time:d.time,seat:ticket.seat,tx,amount:old?.amount||Number(d.amount||0)}];
            extra={ticket,cinemaId:cinema.id,visitId:id};
            if(old)db.txns=db.txns.map(t=>t===old?{...t,...extra,note:name,cat:'Entertainment'}:t);
          }
          if(!movie||d.payment==='new'){
            addTxn({id,note:name,...comparison,type:transfer?'xfer':d.kind==='income'?'in':'out',at:new Date(d.day+'T00:00').getTime(),
              amount:Math.round(d.amount*100)/100,cat:movie?'Entertainment':transfer?'Transfer':d.category.trim(),
              ...(transfer?{from:d.accountId||null,to:d.to||null}:{accountId:d.accountId}),...extra});
          }
        }
        if(save()===false)throw Error();
        saved=true;
        write(queue().filter(x=>x.id!==v.id));
        dialog.close();render();toast(movie?'Added to Cinema':voucher?'Voucher saved':'Added to Ledger');
      }catch{
        if(!saved)Object.assign(db,previous);
        error(form,saved?'Saved. Dismiss this suggestion.':'Could not save. Check storage and try again.');
      }finally{action.disabled=false}
    };
  }
  badge();
  window.summerAndroid?.listen(text=>{
    const drafts=messageDrafts(text);
    if(!drafts.length)return toast('No supported confirmation found.');
    try{
      if(!enqueue(drafts))return toast('Already pending or inbox full.');
    }catch{return toast('Check available device storage.')}
    if(document.querySelector('dialog[open]')||document.activeElement.matches('input,textarea,[contenteditable]')){
      toast('Waiting in Notifications');
    }else if(active)draw();
    else location.hash='#/notifications';
  });
  return {open,leave,refresh(){badge();if(active&&!dialog?.open)draw()}};
};
