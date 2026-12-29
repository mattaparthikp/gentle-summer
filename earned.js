// Private, estimated use value. Only positive net value per item contributes to Quiet savings.
window.earnedBack=(()=>{
  'use strict';
  const value=u=>(u.benefit-u.cost)*u.count;
  const positive=n=>Number.isSafeInteger(n)&&n>0;
  const validDay=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&
    Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  const categories=['Fuel','Service','Repairs','Insurance','Electricity','Supplies','Other'];
  function validate(book){
    if(book===undefined)return;
    const invalid=()=>{throw Error('Invalid Earned back records')};
    if(!Array.isArray(book?.items)||!Array.isArray(book?.uses))invalid();
    const expenses=book.costs===undefined?[]:book.costs;
    if(!Array.isArray(expenses))invalid();
    const ids=new Set();
    for(const row of [...book.items,...book.uses,...expenses]){
      if(typeof row?.id!=='string'||!row.id||ids.has(row.id))invalid();
      ids.add(row.id);
    }
    const items=new Set(book.items.map(i=>i.id));
    for(const i of book.items){
      if(typeof i.name!=='string'||!i.name.trim()||!positive(i.price)||(i.rate!==null&&!positive(i.rate)))invalid();
    }
    const sources=new Set();
    let sum=0;
    for(const c of expenses){
      if(!items.has(c.itemId)||!categories.includes(c.category)||typeof c.txnId!=='string'||sources.has(c.txnId))invalid();
      if(c.txnId)sources.add(c.txnId);
      if(c.linked===true){
        if(!c.txnId)invalid();
        continue;
      }
      if(c.linked!==undefined||!validDay(c.day)||typeof c.note!=='string'||!positive(c.cents))invalid();
      sum+=c.cents;
      if(!positive(sum))invalid();
    }
    for(const u of book.uses){
      if(!validDay(u.day)||typeof u.note!=='string'||!(items.has(u.itemId)||u.itemId===''&&u.note.trim())||
         typeof u.tripId!=='string'||!positive(u.count)||!positive(u.benefit)||!Number.isSafeInteger(u.cost)||
         u.cost<0||!positive(value(u)))invalid();
      sum+=u.benefit*u.count;
      if(!positive(sum))invalid();
    }
  }

  const art=`<svg class="eb-art" viewBox="0 0 168 92" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="111" cy="32" r="23" fill="#f4b268"/>
    <path d="M33 58Q66 27 102 41Q131 52 162 37V64H33Z" fill="var(--sheet)"/>
    <path d="M33 58Q66 27 102 41Q131 52 162 37V64H33Z" fill="currentColor" opacity=".11"/>
    <path d="M6 63Q45 43 90 56T162 51V72H6Z" fill="var(--sheet)"/>
    <g stroke="currentColor" stroke-width="1.45">
      <path d="M6 63Q45 43 90 56T162 51M11 73H157M42 22q5-1 9 4 4-7 11-7"/>
      <path d="M24 57V44m0 7c-9 0-1-32 0-32s9 32 0 32Zm12 3V45m0 5c-6 0-1-20 0-20s6 20 0 20Z" fill="currentColor"/>
    </g>
    <g stroke="#253f39" stroke-width="1.7">
      <path fill="#fff0d5" d="m55 53 9-13q3-4 10-4h14q8 0 14 6l11 12Z"/>
      <path fill="#37584e" stroke="none" d="m62 51 6-9q2-2 6-2h6v11Zm22 0V40h5q5 0 10 5l7 6Z"/>
      <path fill="#dd7143" d="M44 64v-8q0-3 5-3h61l17 3q6 1 6 7v4H45Z"/>
      <path stroke="#ffedc8" stroke-width="2.8" d="M44 62h5m77-3h4m-44-2h4"/>
      <g fill="#253f39"><circle cx="62" cy="66" r="7"/><circle cx="115" cy="66" r="7"/></g>
      <g fill="#fff0d5" stroke="none"><circle cx="62" cy="66" r="3.5"/><circle cx="115" cy="66" r="3.5"/></g>
    </g>
  </svg>`;

  function create(ctx){
    const {db,uid,esc,fmt,cents,cur,today,rows,button,amount,text,date,select,dateLabel,sheet,commit,
      confirmChange,draw,projection,receiptTotal}=ctx;
    const items=()=>db.earnedBack?.items||[];
    const uses=()=>db.earnedBack?.uses||[];
    const records=()=>db.earnedBack?.costs||[];
    // A link holds no copy of money. Ledger edits, reversals and undo flow through
    // immediately. Dormant links are ignored while their expense is absent.
    // The older private records remain unposted until explicitly linked.
    function costs(){
      if(!records().some(c=>c.linked))return records();
      const expenses=new Map(rows().map(t=>[t.id,t]));
      return records().flatMap(c=>{
        if(!c.linked)return [c];
        const t=expenses.get(c.txnId);
        if(!t||!validDay(t.due)||!ctx.positive(t.amount))return [];
        return [{...c,cents:cents(t.amount),day:t.due,note:t.name||'',account:ctx.accName(t.accountId)}];
      });
    }
    const patch=(nextItems,nextUses,nextCosts=records())=>({earnedBack:{...db.earnedBack,items:nextItems,uses:nextUses,costs:nextCosts}});
    // An operating deficit carries forward on this item alone. Other wishes keep
    // the value from unrelated purchases, one-off savings and other items.
    function total(log=uses(),expenses=costs()){
      const net=new Map();
      for(const u of log)net.set(u.itemId,(net.get(u.itemId)||0)+value(u));
      for(const c of expenses)net.set(c.itemId,(net.get(c.itemId)||0)-c.cents);
      let credit=0;
      for(const n of net.values())credit+=Math.max(0,n);
      return credit;
    }
    const show=notice=>draw('earned',notice);
    const option=(id,name,chosen)=>`<option value="${esc(id)}" ${id===chosen?'selected':''}>${esc(name)}</option>`;
    const times=n=>n+(n===1?' use':' uses');
    const tripName=t=>t.title||t.place||t.name||'Trip';
    const itemById=id=>items().find(i=>i.id===id);
    const fieldPair=(a,b)=>`<div class="bk-pair">${a}${b}</div>`;
    const byDay=(a,b)=>a.day.localeCompare(b.day);
    const entriesFor=id=>uses().filter(u=>u.itemId===id);
    const costsFor=id=>costs().filter(c=>c.itemId===id);
    // End-of-day totals avoid a transient crossing when the order of two
    // entries on the same date changes. A later bill can reopen the target.
    function stats(item,entries=entriesFor(item.id),expenses=costsFor(item.id)){
      const daily=new Map();
      const post=(day,n)=>daily.set(day,(daily.get(day)||0)+n);
      let earned=0,count=0,paidOn='',gross=0,spent=0;
      for(const u of entries){
        gross+=u.benefit*u.count;
        spent+=u.cost*u.count;
        count+=u.count;
        post(u.day,value(u));
      }
      for(const c of expenses){
        spent+=c.cents;
        post(c.day,-c.cents);
      }
      for(const day of [...daily.keys()].sort()){
        earned+=daily.get(day);
        if(earned<item.price)paidOn='';
        else if(!paidOn)paidOn=day;
      }
      return {earned,count,paidOn,gross,spent,left:Math.max(0,item.price-earned)};
    }
    function costRow(c,linked){
      const name=itemById(c.itemId)?.name;
      return `<li class="eb-row eb-expense"><div><b>${esc(c.category)}</b>${c.note?`<small>${esc(c.note)}</small>`:''}
        <small>${esc([linked&&name,dateLabel(c.day),c.linked?'Ledger · '+c.account:'Unposted'].filter(Boolean).join(' · '))}</small></div>
        <div><b>−${fmt(c.cents)}</b>${button('editCost','Edit',c.id)}</div></li>`;
    }
    function history(entries,expenses,linked=false){
      return [...entries.map(u=>({day:u.day,html:historyRow(u,linked)})),...expenses.map(c=>({day:c.day,html:costRow(c,linked)}))]
        .sort(byDay).reverse().map(r=>r.html).join('');
    }
    function historyRow(u,linked=false){
      const name=itemById(u.itemId)?.name;
      const trip=db.trips.find(t=>t.id===u.tripId);
      return `<li class="eb-row"><div><b>${esc(u.note||name)}</b>
        <small>${esc([linked&&name&&u.note?name:'',dateLabel(u.day)].filter(Boolean).join(' · '))}</small>
        ${u.count>1||u.cost?`<small>${times(u.count)} × ${fmt(u.benefit)}${u.cost?' less '+fmt(u.cost)+' each':''}</small>`:''}
        ${trip?`<a href="#/travel/${encodeURIComponent(trip.id)}">${esc(tripName(trip))} ↗</a>`:''}</div>
        <div><b>+${fmt(value(u))}</b><div class="eb-actions">${button('repeatUse','Repeat',u.id)}${button('editUse','Edit',u.id)}</div></div></li>`;
    }
    function card(i,entries,expenses,summary,single){
      const {earned,count,paidOn,left,gross,spent}=summary;
      const fraction=Math.max(0,Math.min(100,100*earned/i.price));
      const percent=left?Math.min(99.99,Math.round(fraction*100)/100):100;
      const beyond=earned-i.price;
      const pace=i.rate===null?(count?fmt(Math.round(earned/count))+' avg. net per use':'Custom each time'):
        times(Math.ceil(left/i.rate))+' at '+fmt(i.rate)+' each';
      return `<article class="eb-card ${paidOn?'eb-paid':''}">
        <div class="bk-line"><h3>${esc(i.name)}</h3>${button('editItem','Edit item',i.id)}</div>
        ${spent?`<dl class="eb-math">
          <div><dt>Value of uses</dt><dd>${fmt(gross)}</dd></div>
          <div><dt>Running costs</dt><dd>−${fmt(spent)}</dd></div>
          <div><dt>Net value</dt><dd>${fmt(earned)}</dd></div>
        </dl>`:''}
        <div class="bk-line"><span>${spent?'Price paid '+fmt(i.price):`<b>${fmt(earned)}</b> of ${fmt(i.price)}`}</span><b>${percent}% recovered</b></div>
        <div class="eb-track" role="progressbar" aria-label="${esc(i.name)} recovered" aria-valuenow="${percent}"><i style="width:${fraction}%"></i></div>
        ${left?`<p><b>${fmt(left)} to go</b> · ${earned<0?fmt(-earned)+' in costs to cover first':pace}</p>`:
        `<p><b>✓ Paid for itself</b> · ${dateLabel(paidOn)}${beyond?' · '+fmt(beyond)+' extra':''}</p>`}
        <small>${times(count)}${count?' · '+fmt(Math.round((i.price+spent)/count))+' cost per use':' so far'}</small>
        <div class="eb-tools">${button('addCost','+ Log cost',i.id,'btn outline')}${button('logUse','+ Log use',i.id,'btn')}</div>
        ${!single&&(count||expenses.length)?`<details><summary>${expenses.length?'Uses &amp; costs':'Use history'}</summary><ul>${history(entries,expenses)}</ul></details>`:''}
      </article>`;
    }
    function page(notice){
      const log=uses(),bills=costs();
      const grouped=new Map(items().map(i=>[i.id,{entries:[],expenses:[]}]));
      for(const u of log)grouped.get(u.itemId)?.entries.push(u);
      for(const c of bills)grouped.get(c.itemId)?.expenses.push(c);
      const single=items().length===1&&log.every(u=>u.itemId);
      let paid=0;
      const cards=items().map(i=>{
        const {entries,expenses}=grouped.get(i.id);
        const summary=stats(i,entries,expenses);
        if(summary.paidOn)paid++;
        return card(i,entries,expenses,summary,single);
      }).join('');
      const month=today().slice(0,7);
      const monthly=log.reduce((n,u)=>u.day.startsWith(month)?n+value(u):n,0)-
        bills.reduce((n,c)=>c.day.startsWith(month)?n+c.cents:n,0);
      return `<section class="eb-hero"><div>${art}<h2>Worth its keep.</h2>
        <p>${log.length||bills.length?`<b>${fmt(monthly)}</b> net this month<br>${times(log.reduce((n,u)=>n+u.count,0))} in all${paid?' · '+paid+(paid===1?' item':' items')+' paid back':''}`:
          'Drove instead of taking a cab? Log the fare you skipped. Track a purchase to see when it pays for itself.'}</p></div>
        <small>Uses count toward wishes. Costs also appear in Ledger.</small></section>
        ${notice?`<div class="eb-note" role="status">${esc(notice)}</div>`:''}
        <div class="bk-line"><h2>Things I own</h2>${button('addItem','+ Add item','','btn outline')}</div>
        ${cards||`<p class="eb-tip">A ${fmt(400000)} mixer earns its keep in 100 uses worth ${fmt(4000)} each. Add yours to start counting.</p>`}
        ${log.length||bills.length?`<section class="eb-log"><h2>${single?'History':bills.length?'All uses &amp; costs':'All uses'}</h2><ul>${history(log,bills,!single)}</ul></section>`:''}`;
    }

    function removeAction(form,label,title,detail,change){
      form.insertAdjacentHTML('beforeend',`<button type="button" class="bk-delete">${label}</button>`);
      form.querySelector('.bk-delete').onclick=()=>confirmChange(title,detail,label,change,()=>show());
    }
    function itemEditor(item){
      // Prefill once. Later edits to the ledger or wishlist cannot silently rewrite a target.
      const sources=item?[]:[
        ...(db.wishes||[]).filter(w=>w.claimed&&!w.purchaseId).map(w=>({name:w.name,price:w.target,source:'Wish'})),
        ...db.assets.filter(a=>a.name&&ctx.positive(a.cost)).map(a=>({name:a.name,price:cents(a.cost),source:'Kept'})),
        ...rows().map(t=>({name:t.name||'Purchase',price:cents(t.amount),source:dateLabel(t.due)}))
      ];
      const form=sheet(item?'Edit item':'Add an item',
        (sources.length?select('source','Start from','<option value="">Enter manually</option>'+sources.map((s,k)=>
          option(k,`${s.name} · ${fmt(s.price)} · ${s.source}`)).join('')):'')+
        text('name','Item name',item?.name,true)+
        `<div class="eb-mode" role="group" aria-label="Value per use">
          <button type="button" data-rate="fixed">Fixed per use</button>
          <button type="button" data-rate="custom">Custom each time</button>
        </div>`+
        fieldPair(amount('price','Price paid ('+cur()+')',item?item.price/100:''),amount('rate','Value per use ('+cur()+')',item?.rate?item.rate/100:''))+
        '<output class="eb-preview" aria-live="polite"></output><p class="eb-hint"></p>',
        item?'Save changes':'Start tracking',data=>{
          if(!data.name.trim()||!ctx.positive(data.price))return 'Enter an item and a positive purchase price.';
          if(!custom&&!ctx.positive(data.rate))return 'Enter a positive value per use.';
          const next={...item,id:item?.id||uid(),name:data.name.trim(),price:cents(data.price),rate:custom?null:cents(data.rate)};
          const list=item?items().map(i=>i===item?next:i):[next,...items()];
          return commit(patch(list,uses()),()=>{
            show();
            ctx.main.querySelectorAll('.eb-card')[list.indexOf(next)]?.scrollIntoView({block:'nearest'});
          });
        });
      const fields=form.elements;
      const earned=item?stats(item).earned:0;
      let custom=item?.rate===null;
      function preview(){
        const left=cents(fields.price.value)-earned;
        form.querySelector('output').textContent=ctx.positive(fields.price.value)&&(custom||ctx.positive(fields.rate.value))?
          (left<=0?'Already paid back at this price.':custom?fmt(left)+' left to recover.':times(Math.ceil(left/cents(fields.rate.value)))+' to break even at this rate.'):'';
      }
      function mode(variable){
        custom=variable;
        for(const b of form.querySelectorAll('[data-rate]'))b.setAttribute('aria-pressed',String((b.dataset.rate==='custom')===custom));
        fields.rate.disabled=fields.rate.parentElement.hidden=custom;
        fields.price.closest('.bk-pair').classList.toggle('eb-single',custom);
        form.querySelector('.eb-hint').textContent=(custom?'Enter a fresh amount each time, like the cab fare you avoided on a drive.':
          'Start each use with the same amount, like the value of one wash.')+(item?' Past uses stay unchanged.':' Tracking an item adds no expense.');
        form.querySelector('[role=alert]').hidden=true;
        preview();
      }
      for(const b of form.querySelectorAll('[data-rate]'))b.onclick=()=>mode(b.dataset.rate==='custom');
      mode(custom);
      if(fields.source)fields.source.onchange=()=>{
        const s=fields.source.value===''?null:sources[fields.source.value];
        fields.namedItem('name').value=s?.name||'';
        fields.price.value=s?s.price/100:'';
        preview();
      };
      form.addEventListener('input',preview);preview();
      if(item)removeAction(form,'Remove item','Remove this item?',item.name+' and its history will be removed. Ledger expenses stay in place. Virtual progress will fall by '+fmt(Math.max(0,earned))+'.',
        patch(items().filter(i=>i!==item),uses().filter(u=>u.itemId!==item.id),records().filter(c=>c.itemId!==item.id)));
    }

    const categoryFor=k=>({Fuel:'Transport',Electricity:'Bills'})[k]||k;
    function costEditor(item,existing){
      const {accOpts,accById,fromIso,addTxn,applyTxn,removeTxn}=ctx;
      const linked=existing?.linked;
      const legacy=existing&&!linked;
      const txn=linked&&db.txns.find(t=>t.id===existing.txnId);
      // Special transactions must retain their original editor (Travel, Dining,
      // movie tickets and private comparisons).
      const managed=txn&&(txn.tripId||txn.meal||txn.foodOrder||txn.visitId||txn.ticket||txn.deal);
      const used=new Set(records().filter(c=>c.id!==existing?.id).map(c=>c.txnId));
      const payments=linked?[]:rows().filter(t=>typeof t.id==='string'&&t.id&&
        validDay(t.due)&&t.due<=today()&&ctx.positive(t.amount));
      const sources=payments.filter(t=>!used.has(t.id));
      const previous=costsFor(item.id).filter(c=>c.id!==existing?.id);
      const entries=entriesFor(item.id);
      const inline=entries.reduce((n,u)=>n+u.cost*u.count,0);
      const old=stats(item,entries,existing?[...previous,existing]:previous);
      const id=existing?.id||uid();
      const preferred=db.settings.lastAcc;
      const account=txn?txn.accountId:preferred===''||accById(preferred)?preferred:
        db.accounts.find(a=>['bank','cash','savings'].includes(a.type))?.id;
      const sourcePicker=!linked&&(sources.length||legacy)?select('source','Ledger',
        (legacy?option('unposted','Keep unposted','unposted'):'')+option('','New expense')+
        sources.map(t=>option(t.id,`Link · ${dateLabel(t.due)} · ${t.name||t.category||'Expense'} · ${fmt(cents(t.amount))}`)).join('')):'';
      const form=sheet(existing?'Edit cost':'Log a cost',
        `<div class="eb-caption">${esc(item.name)} · ${fmt(old.earned)} net</div>`+
        sourcePicker+
        fieldPair(select('category','Cost type',categories.map(k=>option(k,k,existing?.category||'Service')).join('')),
          select('accountId','Pay from',accOpts(account,()=>true,'No account')))+
        fieldPair(amount('expense','Cost ('+cur()+')',existing?existing.cents/100:''),date(existing?.day))+
        text('note','Ledger name · optional',existing?.note)+
        '<details class="eb-more"><summary>Category &amp; receipt</summary>'+
        text('ledgerCategory','Ledger category',txn?.cat??txn?.category??categoryFor(existing?.category||'Service'))+
        '<div data-docs></div></details>'+
        '<output class="eb-preview eb-cost-preview" aria-live="polite"></output>'+
        '<div class="eb-check" hidden><label><input type="checkbox" name="distinct"><span></span></label></div>'+
        '<p class="eb-hint"></p>',existing?'Save changes':'Save expense',async data=>{
          const c=record();
          if(!validDay(c.day)||c.day>today())return 'Choose today or an earlier date.';
          if(!positive(c.cents))return 'Enter a positive cost.';
          if(warning(c)&&!data.distinct)return 'Confirm this cost is separate before saving.';
          const post=!unposted()&&!source()&&!managed;
          const paymentId=txn?.id||source()?.id||(post?uid():'');
          const cost=unposted()?{...c,txnId:existing.txnId}:{id,itemId:item.id,category:c.category,txnId:paymentId,linked:true};
          const list=existing?records().map(x=>x.id===id?cost:x):[...records(),cost];
          const next=patch(items(),uses(),list);
          try{validate(next.earnedBack)}catch{return 'Check the amount or whether this expense was already used.'}
          if(!post)return commit(next,()=>reveal(item));
          if(data.accountId&&!accById(data.accountId))return 'Choose an available account.';
          const charge={...txn,id:paymentId,type:'out',accountId:data.accountId,amount:c.cents/100,
            at:txn&&existing.day===c.day?txn.at:fromIso(c.day),note:c.note||c.category,
            cat:data.ledgerCategory.trim()||c.category};
          let error='';
          const saved=await saveDocs(charge,()=>{
            error=commit(next,()=>reveal(item),()=>{
              if(txn){
                applyTxn(txn,-1);
                db.txns[db.txns.indexOf(txn)]=charge;
                applyTxn(charge);
              }else{
                addTxn(charge);
                if(db.accounts.length)db.settings.lastAcc=charge.accountId;
              }
            });
            return !error;
          });
          return saved?'':error||'Check your receipt and try again.';
        });
      const f=form.elements;
      const docs=form.querySelector('[data-docs]');
      const saveDocs=localDocs.bind(docs,txn||null);
      const check=form.querySelector('.eb-check');
      const source=()=>sources.find(t=>t.id===f.source?.value);
      const unposted=()=>legacy&&f.source.value==='unposted';
      function record(){
        return {id,itemId:item.id,category:f.category.value,note:f.note.value.trim(),day:f.day.value,cents:cents(f.expense.value)};
      }
      function warning(c){
        if(existing&&existing.day===c.day&&existing.cents===c.cents&&existing.category===c.category)return '';
        if(previous.some(x=>x.day===c.day&&x.cents===c.cents))return 'Another cost has this date and amount. This is a separate bill.';
        if(!txn&&!source()&&!unposted()&&payments.some(t=>t.due===c.day&&cents(t.amount)===c.cents))
          return 'Ledger has an expense for this amount and date. This is a separate payment.';
        if(inline&&(c.category==='Fuel'||entries.some(u=>u.cost&&u.day===c.day)))return 'Uses already include '+fmt(inline)+' in costs. This bill is separate.';
        return '';
      }
      function preview(){
        const c=record();
        const next=stats(item,entries,[...previous,c]);
        const tip=warning(c);
        check.hidden=!tip;
        check.querySelector('span').textContent=tip;
        const locked=!!(source()||managed);
        for(const input of [f.expense,f.day,f.note])input.readOnly=locked;
        f.accountId.disabled=locked||!!unposted();
        form.querySelector('.eb-more').hidden=locked||!!unposted();
        f.note.parentNode.firstChild.textContent=unposted()?'Note · optional':'Ledger name · optional';
        f.note.placeholder=c.category;
        const submit=form.querySelector('[type=submit]');
        submit.textContent=source()?'Link expense':linked||unposted()?'Save changes':'Save expense';
        form.querySelector('.eb-hint').textContent=unposted()?'This older cost only affects payback. Choose a Ledger entry to link it.':
          source()?'Uses this Ledger entry without charging the account again.':
          managed?'This expense is managed in its original book. You can change the cost type here.':
          linked?'Changes update the same Ledger expense and account balance.':
          'Posts once to Ledger. Only the expense appears there. Your payback stays private.';
        const change=Math.max(0,next.earned)-Math.max(0,old.earned);
        form.querySelector('output').textContent=positive(c.cents)?[
          fmt(next.earned)+' net after costs',
          next.left?fmt(next.left)+' left to recover':next.earned===item.price?'Paid for itself':fmt(next.earned-item.price)+' beyond break-even',
          change?(change<0?'−':'+')+fmt(Math.abs(change))+' in Quiet savings':'Quiet savings unchanged'
        ].join('\n'):'';
      }
      if(f.source)f.source.onchange=()=>{
        const t=source();
        if(t&&categories.includes(t.category))f.category.value=t.category;
        if(t&&/petrol|fuel|diesel/i.test(t.name||''))f.category.value='Fuel';
        if(!manualCategory)f.ledgerCategory.value=categoryFor(f.category.value);
        f.expense.value=t?.amount??(legacy?existing.cents/100:'');
        f.day.value=t?.due||existing?.day||today();
        f.note.value=t?.name||(!t&&existing?.note)||'';
        f.accountId.value=(t?t.accountId:account)||'';
        f.distinct.checked=false;
        preview();
      };
      let manualCategory=!!linked;
      form.addEventListener('input',e=>{
        if(e.target===f.ledgerCategory)manualCategory=true;
        if(e.target===f.category&&!manualCategory)f.ledgerCategory.value=categoryFor(f.category.value);
        if(e.target!==f.distinct)f.distinct.checked=false;
        preview();
      });
      preview();
      if(existing){
        const without=patch(items(),uses(),records().filter(c=>c.id!==id));
        removeAction(form,linked?'Unlink from item':'Remove cost',linked?'Unlink this expense?':'Remove this cost?',
          fmt(existing.cents)+' will be removed from '+item.name+'’s costs. Ledger stays unchanged.',without);
        if(txn&&!managed){
          const erase=document.createElement('button');
          erase.className='bk-delete eb-erase';
          erase.type='button';
          erase.textContent='Delete expense from both';
          erase.onclick=()=>confirmChange('Delete this expense?',
            'Remove '+fmt(existing.cents)+' from Ledger and '+item.name+'’s costs, and reverse the account entry.',
            'Delete expense',without,()=>{
              localDocs.remove(localDocs.ids(txn)).catch(()=>{});
              reveal(item);
            },()=>removeTxn(txn));
          form.append(erase);
        }
      }
    }
    function reveal(item){
      show();
      ctx.main.querySelectorAll('.eb-card')[items().indexOf(item)]?.scrollIntoView({block:'center'});
    }

    function useEditor(item,existing,repeat){
      const preset=existing||repeat;
      const amounts=existing||(item?.rate===null?null:repeat);
      const trips=db.trips.filter(t=>t.id);
      const form=sheet(existing?'Edit use':'Log a use',
        (items().length?select('itemId','What did you use?',option('','One-off saving',item?.id)+
          items().map(i=>option(i.id,i.name,item?.id)).join('')):'')+
        text('note','What did you skip?',preset?.note,!item)+
        fieldPair(amount('benefit','Value per use ('+cur()+')',amounts?amounts.benefit/100:item?.rate?item.rate/100:''),
          `<label>Running cost (${cur()})<input name="cost" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Optional" value="${amounts?.cost?amounts.cost/100:''}"></label>`)+
        fieldPair(date(existing?.day),`<label>Uses<input name="count" type="number" min="1" step="1" inputmode="numeric" required value="${existing?.count||1}"></label>`)+
        (trips.length?select('tripId','Trip · optional',option('','No trip')+trips.map(t=>option(t.id,tripName(t),preset?.tripId)).join('')):'')+
        '<output class="eb-preview" aria-live="polite"></output><p class="eb-use-hint"></p>',
        existing?'Save changes':'Log use',data=>{
          const u=record(data);
          if(!u.itemId&&!u.note)return 'Give this saving a name.';
          if(!validDay(u.day)||u.day>today())return 'Choose today or an earlier date.';
          if(!positive(u.count)||!positive(u.benefit)||!Number.isSafeInteger(u.cost)||u.cost<0||!positive(value(u)))return 'Value must exceed cost. Check the amount and number of uses.';
          const log=existing?uses().map(x=>x===existing?u:x):[...uses(),u];
          const next=patch(items(),log);
          try{validate(next.earnedBack)}catch{return 'Please check the amounts and number of uses.'}
          const message=previewText(u);
          return commit(next,()=>{show(message);ctx.main.querySelector('.eb-note')?.scrollIntoView({block:'nearest'})});
        });
      const f=form.elements;
      const id=existing?.id||uid();
      const before=receiptTotal()+total();
      function record(data){
        return {...existing,id,itemId:data.itemId||'',note:data.note.trim(),day:data.day,benefit:cents(data.benefit),
          count:Number(data.count),cost:cents(data.cost),tripId:data.tripId||''};
      }
      function previewText(u){
        const current=itemById(u.itemId);
        const delta=total([...uses().filter(x=>x!==existing),u])-total();
        const after=projection(before+delta);
        const parts=[existing?'Updated value '+fmt(value(u)):delta?'+'+fmt(delta)+' in quiet savings':fmt(value(u))+' toward running costs'];
        if(current){
          const entries=uses().filter(x=>x.itemId===current.id);
          const old=stats(current,entries);
          const next=stats(current,[...entries.filter(x=>x!==existing),u]);
          if(old.left&&!next.left)parts.push(current.name+' paid for itself!');
          else if(next.left)parts.push(current.name+' · '+fmt(next.left)+' left');
          else parts.push(fmt(next.earned-current.price)+' beyond break-even');
        }
        const first=projection(before).queue.find(w=>w.left);
        const wish=delta<0?after.queue.find(w=>w.left):after.queue.find(w=>w.id===first?.id);
        if(wish&&delta)parts.push(wish.name+(wish.left?' · '+fmt(wish.left)+' to go':wish.claimed?' is covered!':' is ready!'));
        return parts.join('\n');
      }
      function syncLabel(){
        const linked=!!f.itemId?.value;
        const variable=itemById(f.itemId?.value)?.rate===null;
        const bills=linked&&costsFor(f.itemId.value).reduce((n,c)=>n+c.cents,0);
        form.querySelector('.eb-use-hint').textContent=bills?
          fmt(bills)+' already logged separately. Leave running cost blank for anything included there.':
          'Enter costs per use or log bills separately on the item. Count each cost only once.';
        f.benefit.parentNode.firstChild.textContent=(variable&&+f.count.value===1?'Value this time':'Value per use')+' ('+cur()+')';
        f.benefit.placeholder=variable?'Enter amount':'';
        f.note.required=!linked;
        f.note.parentNode.firstChild.textContent=linked?'Note · optional':'What did you skip?';
        f.note.placeholder=linked?'What did you use it for?':'Cab fare to the station';
      }
      function preview(){
        const u=record(Object.fromEntries(new FormData(form)));
        form.querySelector('output').textContent=positive(u.count)&&positive(value(u))&&u.cost>=0?previewText(u):'';
      }
      // Preserve an existing valuation when attaching a one-off to a purchase.
      f.count.addEventListener('input',syncLabel);
      let autoFill=!amounts;
      f.benefit.addEventListener('input',()=>{autoFill=!f.benefit.value});
      if(f.itemId)f.itemId.onchange=()=>{
        const chosen=itemById(f.itemId.value);
        if(autoFill)f.benefit.value=chosen?.rate?chosen.rate/100:'';
        syncLabel();preview();
      };
      syncLabel();form.addEventListener('input',preview);preview();
      if(existing){
        const remaining=uses().filter(u=>u!==existing);
        removeAction(form,'Remove use','Remove this use?',fmt(total()-total(remaining))+' will be taken out of virtual progress.',patch(items(),remaining));
      }
    }
    function handle(op,id){
      if(op==='addCost')return costEditor(itemById(id));
      if(op==='editCost'){
        const c=costs().find(x=>x.id===id);
        if(c)return costEditor(itemById(c.itemId),c);
        return;
      }
      if(op==='addItem'||op==='editItem')return itemEditor(itemById(id));
      if(op==='logUse')return useEditor(itemById(id));
      const u=uses().find(x=>x.id===id);
      if(!u)return;
      if(op==='repeatUse')return useEditor(itemById(u.itemId),null,u);
      useEditor(itemById(u.itemId),u);
    }
    return {art,total,page,handle};
  }
  return {create,validate};
})();
