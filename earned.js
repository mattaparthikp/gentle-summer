// Private, estimated use value. Only positive net value per item contributes to Quiet savings.
window.earnedBack=(()=>{
  'use strict';
  const value=u=>(u.benefit-u.cost)*u.count;
  const positive=n=>Number.isSafeInteger(n)&&n>0;
  const validDay=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&
    Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  const categories=['Fuel','Service','Repairs','Insurance','Electricity','Supplies','Other'];
  // Older readers require a price for every item and a matching item for every use.
  // Keep the new groups separate on disk and join them only in the current reader.
  const combine=(a,b)=>b?.length?[...(a||[]),...b]:a||[];
  const allItems=b=>combine(b?.items,b?.collections);
  const allUses=b=>combine(b?.uses,b?.collectionUses);
  const allCosts=b=>combine(b?.costs,b?.collectionCosts);
  function validate(book){
    if(book===undefined)return;
    const invalid=()=>{throw Error('Invalid Earned back records')};
    if(!Array.isArray(book?.items)||!Array.isArray(book?.uses))invalid();
    for(const field of ['costs','collections','collectionUses','collectionCosts'])
      if(book[field]!==undefined&&!Array.isArray(book[field]))invalid();
    const entries=allItems(book),log=allUses(book),expenses=allCosts(book);
    if(book.items.some(i=>i?.purchases!==undefined)||book.collections?.some(i=>!Array.isArray(i?.purchases)))invalid();
    const groups=new Set(book.collections?.map(i=>i.id));
    if([...book.uses,...(book.costs||[])].some(r=>groups.has(r?.itemId))||
       [...(book.collectionUses||[]),...(book.collectionCosts||[])].some(r=>!groups.has(r?.itemId)))invalid();
    const ids=new Set();
    for(const row of [...entries,...log,...expenses]){
      if(typeof row?.id!=='string'||!row.id||ids.has(row.id))invalid();
      ids.add(row.id);
    }
    const items=new Set(entries.map(i=>i.id));
    const sources=new Set();
    for(const i of entries){
      if(typeof i.name!=='string'||!i.name.trim()||(i.rate!==null&&!positive(i.rate)))invalid();
      if(i.purchases===undefined){
        if(!positive(i.price))invalid();
        continue;
      }
      if(!Array.isArray(i.purchases)||!['Clothing','Personal care','Home','Other'].includes(i.style))invalid();
      let sum=0;
      for(const p of i.purchases){
        if(typeof p?.id!=='string'||!p.id||ids.has(p.id))invalid();
        ids.add(p.id);
        if(p.txnId!==undefined){
          if(typeof p.txnId!=='string'||!p.txnId||sources.has(p.txnId))invalid();
          sources.add(p.txnId);
        }else{
          if(!validDay(p.day)||typeof p.name!=='string'||!p.name.trim()||!positive(p.cents))invalid();
          sum+=p.cents;
          if(!positive(2*sum))invalid();
        }
      }
    }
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
    for(const u of log){
      if(!validDay(u.day)||typeof u.note!=='string'||!(items.has(u.itemId)||u.itemId===''&&u.note.trim())||
         typeof u.tripId!=='string'||!positive(u.count)||!positive(u.benefit)||!Number.isSafeInteger(u.cost)||
         u.cost<0||!positive(value(u)))invalid();
      sum+=u.benefit*u.count;
      if(!positive(sum))invalid();
    }
  }

  // The road winds into the foreground. Keep the left side clear for the live total.
  const drive=`<svg viewBox="0 0 432 190" class="eb-drive" aria-hidden="true">
    <defs>
      <linearGradient id="eb-light" x2="0" y2="1"><stop stop-color="var(--haze)"/><stop offset="1" stop-color="var(--glow)"/></linearGradient>
      <linearGradient id="eb-fade" x1=".46"><stop stop-color="var(--haze)"/><stop offset="1" stop-color="var(--haze)" stop-opacity="0"/></linearGradient>
      <g id="eb-tree"><path d="M0 0v-17" stroke="#573d2d" stroke-width="2"/><path d="M0-54C-4-54-12-4 0-7 12-4 4-54 0-54" fill="var(--leaf)"/><path d="M0-50Q-9-5 0-9" fill="var(--shade)"/></g>
    </defs>
    <path fill="url(#eb-light)" d="M0 0h432v190H0Z"/>
    <circle cx="307" cy="68" r="55" fill="var(--sunset)" opacity=".13"/>
    <circle cx="307" cy="68" r="43" fill="var(--sunset)" opacity=".23"/>
    <circle cx="307" cy="68" r="33" fill="var(--sunset)"/>
    <g fill="var(--foam)"><path d="M144 59h107q-3-6-17-4-4-9-12-7-16-19-30 1-10-3-16 6-29-1-32 4M333 43h84q-6-6-23-4-20-23-37 0-22 1-24 4"/>
      <path d="M268 67h31m-76-2h18m96-13h25" stroke="var(--foam)" stroke-width="2"/></g>
    <path d="M232 29q6-1 10 5 1-6 7-8m4 15q4-1 7 3 1-5 5-6m-49 0q3 0 5 3 1-3 4-4" stroke="var(--leaf)" stroke-width="1.65"/>
    <path d="M28 119Q159 74 181 83T235 80Q258 66 275 81T321 88Q359 60 377 69T437 54V127H28Z" fill="var(--ridge)"/>
    <path d="M170 95H432V140H170Z" fill="var(--water)"/>
    <path d="M270 97h77m-57 4h30m-45 4h19m-6 4h44m33-7h21m-144 0h16m-1 12h23" stroke="var(--foam)" stroke-width="2"/>
    <path d="M55 111C102 108 152 60 216 86q39 14 57 10-28 17-218 15M329 95q35-2 55-19 23-15 52-12v32Z" fill="var(--hill)"/>
    <path d="M0 145Q159 90 211 106T279 117Q394 121 432 85V190H0Z" fill="var(--meadow)"/>
    <g fill="#fff0cd">
      <path d="M361 92V77h24v15m-17-15V64h9v13M389 90V77h18v13M341 104v-9h17v9"/>
      <path fill="#b95330" d="m356 78 9-7h17l7 7ZM366 65l6.5-10 6 10Zm20 13 11-7 13 7Zm-48 18 11-6 12 6Z"/>
      <path d="M365 82v4m8-4v8m7-8v4m-8-18v2m23 11v4m6-4v4m-53 14v3" stroke="#704432" stroke-width="3"/>
    </g>
    <path d="M432 84Q343 93 276 127Q224 156 110 139L0 181V190H432Z" fill="var(--hill)"/>
    <use href="#eb-tree" transform="translate(366 115) scale(.79)"/><use href="#eb-tree" transform="translate(354 114) scale(.55)"/>
    <use href="#eb-tree" transform="translate(417 106) scale(1.33)"/><use href="#eb-tree" transform="translate(398 108) scale(.93)"/>
    <path d="M383 94C454 119 207 119 215 153Q215 172 302 190H432V158C113 138 485 131 383 94" fill="var(--lane)"/>
    <path d="M383 94C467 125 233 117 246 149Q255 167 406 190" fill="none" stroke="#ffe6af" stroke-width="2" stroke-dasharray="12 10"/>
    <path d="M432 138q-15-20-30 0-16-6-19 12-55-2-80 12l129 17ZM0 190v-23q67 9 105-15t74 1q63-8 110 37" fill="var(--leaf)"/>
    <use href="#eb-tree" transform="translate(186 158) scale(.86)"/><use href="#eb-tree" transform="translate(172 162) scale(.56)"/>
    <path d="M0 0h206v190H0Z" fill="url(#eb-fade)"/>
    <g transform="translate(246 106) rotate(4 64 35)">
      <ellipse cx="72" cy="58" rx="77" ry="6" fill="#503428" opacity=".36"/>
      <path d="M8 46V28q0-5 6-6l8-13q3-5 14-5h45q8 0 13 6l13 16 21 5q8 2 8 10v10H8Z" fill="#ffebc5" stroke="#293f3d" stroke-width="2"/>
      <path d="M20 25l8-14h20v14Zm32 0V11h24v14Zm29 0V11h8l12 14Z" fill="#325052"/>
      <path d="m27 23 6-10h10l-10 10Zm28 0 10-10h7L61 23Zm29-3v-7h3l9 10h-4Z" fill="#729c97"/>
      <path d="M8 30h108l14 4q6 1 6 9v8H8Z" fill="#dd6339" stroke="#393f38" stroke-width="1.5"/>
      <path d="M9 46h126v4H9Z" fill="#9f412d"/>
      <path d="M49 30v15m30-15v15m-22-10h5m23 0h5" stroke="#753e2c" stroke-width="1.5"/>
      <path d="M6 46h9v4H6Zm120 0h13v4h-13Zm1-8h8v5h-8Z" fill="#ffefcd"/>
      <path d="M9 33h5v8H9Z" fill="#872e2c"/>
      <path d="M31 3v-6h50v6m-57-6h64" stroke="#263d3a" stroke-width="2"/>
      <rect x="36" y="-14" width="38" height="11" rx="2" fill="#bc7440" stroke="#253c38" stroke-width="1.7"/>
      <path d="M43-13v9m23-9v9m-16-10v-3h9v3" stroke="#503b33" stroke-width="2"/>
      ${[31,111].map(x=>`<circle cx="${x}" cy="50" r="12" fill="#20363a"/><circle cx="${x}" cy="50" r="6" fill="#ffe9bc"/><circle cx="${x}" cy="50" r="2.8" fill="#9b7157"/>`).join('')}
    </g>
    <path d="M60 190q35-13 56-13 9-20 31-1 26-23 53 1 27-12 45 13m134 0q5-21 23-14 6-19 30-14v28" fill="var(--shade)"/>
    <g fill="#ffd680">${[[153,172],[161,166],[178,178],[209,178],[195,174],[414,167],[399,181],[421,162],[380,146],[393,141],[219,144],[208,135]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.3"/>`).join('')}</g>
  </svg>`;

  function create(ctx){
    const {db,uid,esc,fmt,cents,cur,today,rows,button,amount,text,date,select,dateLabel,sheet,commit,
      confirmChange,show,projection,receiptTotal}=ctx;
    const items=()=>allItems(db.earnedBack);
    const uses=()=>allUses(db.earnedBack);
    const records=()=>allCosts(db.earnedBack);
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
    function patch(nextItems,nextUses,nextCosts=records()){
      const collections=nextItems.filter(i=>i.purchases);
      const groupIds=new Set(collections.map(i=>i.id));
      const grouped=row=>groupIds.has(row.itemId);
      const book={...db.earnedBack,items:nextItems.filter(i=>!i.purchases),
        uses:nextUses.filter(u=>!grouped(u)),costs:nextCosts.filter(c=>!grouped(c))};
      if(collections.length||book.collections)Object.assign(book,{
        collections,collectionUses:nextUses.filter(grouped),collectionCosts:nextCosts.filter(grouped)
      });
      return {earnedBack:book};
    }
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
    const option=(id,name,chosen)=>`<option value="${esc(id)}" ${id===chosen?'selected':''}>${esc(name)}</option>`;
    const times=n=>n+(n===1?' use':' uses');
    const tripName=t=>t.title||t.place||t.name||'Trip';
    const itemById=id=>items().find(i=>i.id===id);
    const fieldPair=(a,b)=>`<div class="bk-pair">${a}${b}</div>`;
    const byDay=(a,b)=>a.day.localeCompare(b.day);
    const entriesFor=id=>uses().filter(u=>u.itemId===id);
    const costsFor=id=>costs().filter(c=>c.itemId===id);
    // A purchase grows the target. A running cost reduces net value. Never count it as both.
    const purchaseLinks=()=>new Set(items().flatMap(i=>i.purchases||[]).map(p=>p.txnId).filter(Boolean));
    function purchases(item){
      const payments=new Map(rows().map(t=>[t.id,t]));
      return item.purchases.map(p=>{
        if(!p.txnId)return p;
        const t=payments.get(p.txnId);
        return t&&ctx.positive(t.amount)?{...p,name:t.name||t.category||'Purchase',cents:cents(t.amount),day:t.due}:
          {...p,name:'Expense unavailable',day:'',cents:0};
      });
    }
    const paidFor=item=>item.purchases?purchases(item).reduce((n,p)=>n+p.cents,0):item.price;
    const targetFor=item=>item.purchases?2*paidFor(item):item.price;
    // End-of-day totals avoid a transient crossing when the order of two
    // entries on the same date changes. A later bill can reopen the target.
    function stats(item,entries=entriesFor(item.id),expenses=costsFor(item.id)){
      const target=targetFor(item);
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
        if(!target||earned<target)paidOn='';
        else if(!paidOn)paidOn=day;
      }
      return {earned,count,paidOn,gross,spent,target,left:Math.max(0,target-earned)};
    }
    function costRow(c,linked){
      const name=itemById(c.itemId)?.name;
      return `<li class="eb-row eb-expense"><div><b>${esc(c.category)}</b>${c.note?`<small>${esc(c.note)}</small>`:''}
        <small>${esc([linked&&name,dateLabel(c.day),c.linked?'Ledger · '+c.account:'Unposted'].filter(Boolean).join(' · '))}</small></div>
        <div><b>−${fmt(c.cents)}</b>${button('editCost','Edit',c.id)}</div></li>`;
    }
    function history(entries,expenses,linked=false,latest=false){
      const lines=[...entries.map(u=>({day:u.day,html:historyRow(u,linked)})),...expenses.map(c=>({day:c.day,html:costRow(c,linked)}))]
        .sort(byDay).reverse().map(r=>r.html);
      if(!latest)return lines.join('');
      return '<ul>'+lines.slice(0,3).join('')+'</ul>'+(lines.length>3?
        `<details><summary>Earlier activity (${lines.length-3})</summary><ul>${lines.slice(3).join('')}</ul></details>`:'');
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

    const styles=['Clothing','Personal care','Home','Other'];
    function motif(style){
      const drawing={
        Clothing:`<path d="M12 49V9h42v40M8 9h50M8 49h8m34 0h8M29 9q4-6 5 0l-2 3 14 8H18l14-8"/>
        <path fill="#719889" d="M34 17l6-2 11 5-3 9-4-2v16H25V18Z"/>
        <path fill="#f18a56" d="M23 16q4 7 9 0l10 5-3 8-4-2v17H19V27l-4 2-3-8Z"/>
        <path stroke="#ffefc7" d="M21 31h12m-12 4h12"/>`,
        'Personal care':`<path fill="#6e9f91" d="M9 47V25q0-5 8-5V14h8v6q7 0 7 5v22Z"/><path d="M21 14V9h-6m6 0h7"/>
        <path fill="#fff1d1" d="M14 28h13v12H14Z"/><path fill="#f18a56" d="M39 10h16l-3 33h-9Z"/>
        <path fill="#fff1d1" d="M43 43h9v4h-9Zm-19-9h19v13H24Z"/><path d="M24 38h19M6 48h52m-11-21h2"/>`,
        Home:`<path fill="#7ca293" d="M5 34h32v13H5zm4-12q0-6 6-6h13q5 0 5 6v12H9Z"/>
        <path fill="#ffefd0" d="M9 33h24v7H9Z"/><path d="M48 47V24m-6 23h12M8 47v3m25-3v3"/>
        <path fill="#f08a52" d="M44 11h9l6 14H37Z"/>`,
        Other:`<path fill="#74a191" d="M8 21h43v27H8Z"/><path fill="#ffefc7" d="M5 14h49v10H5Z"/>
        <path d="M24 31h10m-5-15q-18-4-10-9t10 9q9-16 13-8t-13 8Z"/><path fill="#e7824d" d="M26 14h8v34h-8Z"/>`
      };
      return `<svg class="eb-motif" viewBox="0 0 64 56" stroke="#25463d" stroke-width="1.8" aria-hidden="true">
        <rect width="64" height="56" rx="7" fill="#f9edda" stroke="none"/><circle cx="42" cy="19" r="13" fill="#ffd28b" stroke="none"/>
        ${drawing[style]}</svg>`;
    }
    function card(i,entries,expenses,summary,single){
      const {earned,count,paidOn,left,gross,spent,target}=summary;
      const group=!!i.purchases;
      const list=group?purchases(i):[];
      const outlay=group?target/2:target;
      const fraction=target?Math.max(0,Math.min(100,100*earned/target)):0;
      const percent=left?Math.min(99.99,Math.round(fraction*100)/100):Math.round(fraction);
      const beyond=earned-target;
      const pace=i.rate===null?(count?fmt(Math.round(earned/count))+' avg. net per use':'Custom each time'):
        times(Math.ceil(left/i.rate))+' at '+fmt(i.rate)+' each';
      const ahead=target>0&&earned>=outlay;
      const milestone=!target?'Add a purchase to set your goal':!left?(group?'2× goal reached':'Paid for itself'):
        group?(ahead?'Paid for itself · '+fmt(left)+' to 2×':fmt(outlay-earned)+' to break even'):fmt(left)+' to go';
      const progress=percent>0&&percent<1?'&lt;1':percent>=1&&percent<100?Math.min(99,Math.round(percent)):percent;
      const label=group?'collection':'item';
      return `<article data-item="${esc(i.id)}" class="eb-card${group?' eb-collection':''}${paidOn?' eb-paid':''}">
        <div class="eb-title">
          ${group?motif(i.style):''}
          <div><h3 title="${esc(i.name)}">${esc(i.name)}</h3>
          <small>${times(count)} · ${i.rate?fmt(i.rate)+' each':'Custom each time'}</small></div>
          <button type="button" class="eb-use" data-book="logUse" data-id="${esc(i.id)}" aria-label="Log use · ${esc(i.name)}">＋ Log use</button>
        </div>
        <div class="eb-balance">
          <div><b>${fmt(earned)}</b> ${target?'of '+fmt(target):'net value'}</div>
          <span>${target?(group?'2× goal':'Recovered')+' · '+progress+'%':''}</span>
        </div>
        ${target?`<div class="eb-track ${ahead?'eb-crossed':''}" role="progressbar" aria-label="${esc(i.name)} ${group?'toward twice the spend':'recovered'}" aria-valuenow="${percent}">
          <i style="width:${fraction}%"></i>${group?'<span aria-hidden="true"></span>':''}</div>`:''}
        <details class="eb-info">
          <summary aria-label="${esc(i.name)} · ${esc(milestone)} · Details"><span class="${ahead?'eb-reached':''}">${ahead?'✓ ':''}${milestone}</span><b>Details</b></summary>
          <div class="eb-inside">
            <div class="eb-tools">
              ${group?button('addPurchase','＋ Purchase',i.id):''}
              ${button('addCost','＋ Log cost',i.id)}
              ${button(group?'editCollection':'editItem','Edit '+label,i.id)}
            </div>
            <dl class="eb-calc">
              <div><dt>${group?'Total spent · 1×':'Price paid'}</dt><dd>${fmt(outlay)}</dd></div>
              <div><dt>Value of uses</dt><dd>${fmt(gross)}</dd></div>
              <div><dt>Running costs</dt><dd>${spent?'−':''}${fmt(spent)}</dd></div>
              <div><dt>Net value</dt><dd>${fmt(earned)}</dd></div>
            </dl>
            ${target?`<p>${left?fmt(left)+(group?' to 2×':' to go')+' · '+(earned<0?fmt(-earned)+' in costs to cover first':pace):
              (group?'2× goal reached':'Paid for itself')+' · '+dateLabel(paidOn)+(beyond?' · '+fmt(beyond)+' extra':'')}
            ${count?'<br>'+fmt(Math.round((outlay+spent)/count))+' cost per use':''}</p>`:''}
            ${list.length?`<details class="eb-links"><summary>Purchases (${list.length})</summary>
              ${[...list].sort(byDay).reverse().map(p=>`<button data-book="editPurchase" data-id="${esc(p.id)}"><span>${esc(p.name)}
              <small>${p.day?dateLabel(p.day):'Excluded'}${p.txnId?' · Ledger':''}</small></span><b>${fmt(p.cents)} ›</b></button>`).join('')}</details>`:''}
            ${!single&&(count||expenses.length)?`<details><summary>Uses &amp; costs</summary><ul>${history(entries,expenses)}</ul></details>`:''}
          </div>
        </details>
      </article>`;
    }
    const rateControl=`<div class="eb-mode" role="group" aria-label="Value per use">
      <button type="button" data-rate="fixed">Fixed per use</button>
      <button type="button" data-rate="custom">Custom each time</button>
    </div>`;
    function bindRate(form,initial,update){
      const input=form.elements.rate;
      const buttons=form.querySelectorAll('[data-rate]');
      function mode(custom){
        for(const b of buttons)b.setAttribute('aria-pressed',String((b.dataset.rate==='custom')===custom));
        input.disabled=input.parentElement.hidden=custom;
        input.closest('.bk-pair')?.classList.toggle('eb-single',custom);
        form.querySelector('[role=alert]').hidden=true;
        update(custom);
      }
      for(const b of buttons)b.onclick=()=>mode(b.dataset.rate==='custom');
      mode(initial);
    }
    function collectionEditor(item){
      const form=sheet(item?'Edit collection':'New collection',
        text('name','Collection name',item?.name,true)+
        select('style','Category',styles.map(k=>option(k,k,item?.style)).join(''))+
        (item?'':`<label>Already spent (${cur()})<input name="opening" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Optional"></label>
          <small>Past purchases only. This won’t charge an account.</small>`)+
        rateControl+amount('rate','Value per use ('+cur()+')',item?.rate?item.rate/100:'')+
        '<p class="eb-hint"></p><output class="eb-preview" aria-live="polite"></output>',
        item?'Save changes':'Create collection',data=>{
          const name=data.name.trim(),rate=form.elements.rate.disabled?null:cents(data.rate);
          if(!name||items().some(i=>i!==item&&i.name.toLowerCase()===name.toLowerCase()))return 'Give the collection a unique name.';
          if(rate!==null&&!positive(rate))return 'Enter a positive value or choose Custom each time.';
          if(+data.opening&&!positive(2*cents(data.opening)))return 'Check the amount spent.';
          const purchases=item?.purchases||(+data.opening?[{id:uid(),name:'Opening spend',day:today(),cents:cents(data.opening)}]:[]);
          const next={...item,id:item?.id||uid(),name,style:data.style,rate,purchases};
          const list=item?items().map(i=>i===item?next:i):[next,...items()];
          return commit(patch(list,uses()),()=>reveal(next));
        });
      const f=form.elements;
      const prior=item?stats(item):null;
      function preview(){
        const goal=prior?prior.target:2*cents(f.opening.value);
        const left=goal-(prior?.earned||0);
        const rate=f.rate.disabled?null:cents(f.rate.value);
        form.querySelector('output').textContent=positive(goal)?
          '2× goal · '+fmt(goal)+(left<=0?' · Reached':positive(rate)?' · '+times(Math.ceil(left/rate))+' left':''):
          'Your goal is twice the total spent.';
      }
      bindRate(form,item?.rate===null,custom=>{
        form.querySelector('.eb-hint').textContent=(custom?'Enter a new amount whenever you log a use.':'Use this amount for every new log.')+(item?' Past uses stay unchanged.':'');
        preview();
      });
      form.addEventListener('input',preview);
      if(!item)f.namedItem('name').placeholder='M&S wardrobe, face care…';
      else removeAction(form,'Remove collection','Remove collection?',item.name+' and its purchase and use history will be removed from Earned back. Ledger entries will stay.',
        patch(items().filter(i=>i!==item),uses().filter(u=>u.itemId!==item.id),records().filter(c=>c.itemId!==item.id)));
    }
    function purchaseEditor(item,existing){
      const update=list=>patch(items().map(i=>i===item?{...i,purchases:list}:i),uses());
      const remaining=item.purchases.filter(p=>p!==existing);
      const without=()=>update(remaining);
      if(existing?.txnId){
        const p=purchases(item).find(t=>t.id===existing.id);
        return confirmChange('Linked purchase',p.name+' · '+fmt(p.cents)+'. Edit the payment in Ledger. Unlinking only changes this collection.','Unlink purchase',without(),()=>reveal(item));
      }
      const linked=purchaseLinks();
      for(const c of records())linked.add(c.txnId);
      const sources=rows().filter(t=>t.id&&ctx.positive(t.amount)&&validDay(t.due)&&t.due<=today()&&!linked.has(t.id));
      const amountBefore=paidFor(item)-(existing?.cents||0);
      const form=sheet(existing?'Edit purchase':'Add purchase',`<div class="eb-caption">${esc(item.name)} · 2× goal</div>`+
        (existing?'':select('source','Payment',option('track','Track only · already paid')+option('post','Record a new expense')+
        sources.map(t=>option('link:'+t.id,`Link · ${t.name||t.category} · ${fmt(cents(t.amount))} · ${dateLabel(t.due)}`)).join('')))+
        '<fieldset class="eb-fields">'+text('name','Purchase',existing?.name,true)+
        fieldPair(amount('paid','Paid ('+cur()+')',existing?existing.cents/100:''),date(existing?.day))+'</fieldset>'+
        (existing?'':'<fieldset class="eb-post">'+select('account','Pay from',ctx.accOpts(db.settings.lastAcc,()=>true,'No account'))+
          text('category','Ledger category',item.style==='Other'?'Shopping':item.style)+paidLess.fields+'</fieldset>')+
        '<output class="eb-preview" aria-live="polite"></output><small class="eb-hint"></small>',
        existing?'Save changes':'Add purchase',data=>{
          const source=selected(),post=data.source==='post';
          if(!source&&(!data.name?.trim()||!ctx.positive(data.paid)||!validDay(data.day)||data.day>today()))return 'Check the purchase, amount and date.';
          const id=existing?.id||uid(),txnId=post?uid():source?.id;
          const purchase=txnId?{id,txnId}:{id,day:data.day,name:data.name.trim(),cents:cents(data.paid)};
          const change=update([...remaining,purchase]);
          if(!positive(2*(amountBefore+cents(source?.amount??data.paid))))return 'Check the amount paid.';
          const result=price?.read()||{};
          if(result.error)return result.error;
          try{validate(change.earnedBack)}catch{return 'Check this purchase or choose an unlinked expense.'}
          return commit(change,()=>reveal(item),post?()=>{
            ctx.addTxn({id:txnId,type:'out',at:ctx.fromIso(data.day),accountId:data.account,note:data.name.trim(),
              cat:data.category.trim()||'Shopping',amount:cents(data.paid)/100,deal:result.deal});
            db.settings.lastAcc=data.account;
          }:null);
        });
      const f=form.elements,price=existing?null:paidLess.bind(form,f.paid,n=>fmt(cents(n)));
      const selected=()=>sources.find(t=>'link:'+t.id===f.source?.value);
      function preview(){
        const source=selected(),post=f.source?.value==='post';
        const fields=form.querySelector('.eb-fields'),posting=form.querySelector('.eb-post');
        fields.hidden=fields.disabled=!!source;
        if(posting)posting.hidden=posting.disabled=!post;
        price?.update(post);
        const paid=cents(source?.amount??f.paid.value);
        form.querySelector('output').textContent=positive(paid)?fmt(amountBefore+paid)+' spent · '+fmt(2*(amountBefore+paid))+' goal':'';
        form.querySelector('.eb-hint').textContent=post?'Posts one payment in Ledger.':source?
          'Follows the Ledger amount without charging again.':'Only updates this collection.';
      }
      form.addEventListener('input',preview);preview();
      if(existing)removeAction(form,'Remove purchase','Remove purchase?',existing.name+' will leave this collection. Its uses will stay.',without());
    }


    // Example illustrations are actions. They never seed the private notebook.
    function starter(group){
      const drawing=group?`
        <rect x="0" y="0" width="96" height="80" fill="#f9ebcf"/>
        <circle cx="34" cy="26" r="20" fill="#fbd797"/>
        <path fill="#ceac80" d="M0 65h96v15H0Z"/>
        <path stroke="#325249" stroke-width="2.4" d="M14 68V17q0-5 5-5h58q5 0 5 5v51m-73-1h10m58 0h10"/>
        <path stroke="#725434" stroke-width="1.7" d="M29 13q0-5 4-4t-1 7v3l14 9H17l15-9m17-6q0-5 4-4t-1 7v3l14 9H37l15-9"/>
        <path fill="#35766c" d="M44 20q7 8 14 0l12 6-4 10-5-2 5 23H36l5-25-5-2Z"/>
        <path fill="#f4c56c" d="M39 23q5 7 10 0l9 5-2 10-4-1v21H32V24Z"/>
        <path fill="#d6693d" d="M26 21q5 5 10 0l9 4 5 12-8 3-2-4v20H21V36l-2 4-7-3 6-12Z"/>
        <path d="M22 42h17m-17 4h17m-17 4h17" stroke="#fbe3ad" stroke-width="2"/>
        <path d="M31 30v5l4 1 3-1v-5Z" fill="#f8ae69"/>
        <path d="M68 51Q55 38 71 42q5 2 3 12 0-25 14-22-1 14-14 22 8-9 17-6-4 9-17 9Z" fill="#3e7961"/>
        <path fill="#fff4d5" d="M64 53h20l-3 16H67Z"/>
        <path fill="#a65234" d="M64 53h20v4H64Z"/>`:`
        <rect width="96" height="80" fill="#dcebe3"/>
        <path fill="#f7e9c3" d="M17 62V31a21 21 0 0 1 42 0v31Z"/>
        <circle cx="37" cy="29" r="12" fill="#ffc270"/>
        <path fill="#93b6a4" d="M17 43Q30 32 42 44l17-12v28H17Z"/>
        <path fill="#fff9df" d="M36 10h3v50h-3ZM17 32h42v3H17Z"/>
        <path fill="#cca177" d="M0 60h96v20H0Z"/>
        <path d="M57 16h-8l2 9h27l2-9h-9" fill="#ea9964"/>
        <path d="M53 21H76l-4 29H57Z" fill="#fffae1" stroke="#325249" stroke-width="1.8"/>
        <path d="M75 25q15-3 6 10l-8 8" stroke="#325249" stroke-width="3"/>
        <path d="M55 31q5-4 10-1t9 0l-3 18H57Z" fill="#ec985a"/>
        <path d="M59 25l2 18" stroke="white" stroke-width="2"/>
        <path fill="#305b52" d="M47 18h34v4H47Zm8 25h18v7H55Z"/>
        <path fill="#467c6e" d="M54 49h20l5 14H49Z"/>
        <circle cx="64" cy="56" r="4" fill="#ffedb8"/>
        <path d="M48 63h32" stroke="#23463e" stroke-width="3"/>
        <path d="M12 41h17l-2 23H15Z" fill="#fff9e6"/>
        <path d="M14 46h13l-2 16H16Z" fill="#ed9854"/>
        <path d="m23 49 6-16 4-1" stroke="#305b52" stroke-width="2"/>
        <circle cx="38" cy="60" r="8" fill="#e77e45"/><path fill="#35765c" d="M38 53q0-8 9-6-1 7-9 6"/>`;
      return `<svg class="eb-example" viewBox="0 0 96 80" aria-hidden="true">${drawing}</svg>`;
    }
    function section(title,rows,group){
      const action=group?'addCollection':'addItem';
      if(rows.length)return `<section class="eb-stack">
        <header><h2>${title} <span>${rows.length}</span></h2>${button(action,group?'＋ Collection':'＋ Add item')}</header>
        ${rows.join('')}
      </section>`;
      return `<button class="eb-start" data-book="${action}">
        ${starter(group)}
        <span><b>${group?'Start a collection':'Track an item'}</b><small>${group?
          'Group clothes or skincare and earn back twice what you spent.':
          'See when your car or mixer pays for itself, including running costs.'}</small></span>
        <span aria-hidden="true">＋</span>
      </button>`;
    }

    function page(notice,back){
      const log=uses(),bills=costs();
      const grouped=new Map(items().map(i=>[i.id,{entries:[],expenses:[]}]));
      for(const u of log)grouped.get(u.itemId)?.entries.push(u);
      for(const c of bills)grouped.get(c.itemId)?.expenses.push(c);
      const single=items().length===1&&log.every(u=>u.itemId);
      const collections=[],singles=[];
      let paid=0;
      for(const i of items()){
        const {entries,expenses}=grouped.get(i.id);
        const summary=stats(i,entries,expenses);
        if(summary.paidOn)paid++;
        (i.purchases?collections:singles).push(card(i,entries,expenses,summary,single));
      }
      const month=today().slice(0,7);
      const usesThisMonth=log.filter(u=>u.day.startsWith(month));
      const gross=usesThisMonth.reduce((n,u)=>n+u.benefit*u.count,0);
      const spent=usesThisMonth.reduce((n,u)=>n+u.cost*u.count,0)+
        bills.reduce((n,c)=>c.day.startsWith(month)?n+c.cents:n,0);
      const monthly=gross-spent;
      const count=log.reduce((n,u)=>n+u.count,0);
      const amountLabel=fmt(back);
      const intro=count?times(count)+(paid?' · '+paid+(paid===1?' goal':' goals')+' reached':' logged'):'Every use counts.';
      const groupSection=section('Collections',collections,true);
      const singleSection=section('Things I own',singles,false);
      return `<section class="eb-hero">
          ${drive}
          <div class="eb-total"><h1>Earned back</h1>
          <strong style="--digits:${amountLabel.length}">${amountLabel}</strong>
          <small>${intro}</small>
          ${button('logUse','＋ Log use','','btn')}</div>
          <button data-book="lock" aria-label="Lock Earned back" class="eb-lock">${ctx.padlock}</button>
        </section>
        ${notice?`<div class="eb-note" role="status">${esc(notice)}</div>`:''}
        ${!collections.length&&singles.length?singleSection+groupSection:groupSection+singleSection}
        ${log.length||bills.length?`<section class="eb-log">
          <div class="bk-line"><h2>Recent activity</h2><small>This month</small></div>
          <dl class="eb-monthly">
            <div><dt>Use value</dt><dd>${fmt(gross)}</dd></div>
            <div><dt>Costs</dt><dd>${fmt(spent)}</dd></div>
            <div><dt>Net value</dt><dd class="${monthly<0?'m-out':'m-in'}">${fmt(monthly)}</dd></div>
          </dl>
          ${history(log,bills,!single,true)}</section>`:''}`;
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
        rateControl+
        fieldPair(amount('price','Price paid ('+cur()+')',item?item.price/100:''),amount('rate','Value per use ('+cur()+')',item?.rate?item.rate/100:''))+
        '<output class="eb-preview" aria-live="polite"></output><p class="eb-hint"></p>',
        item?'Save changes':'Start tracking',data=>{
          if(!data.name.trim()||!ctx.positive(data.price))return 'Enter an item and a positive purchase price.';
          if(!custom&&!ctx.positive(data.rate))return 'Enter a positive value per use.';
          const next={...item,id:item?.id||uid(),name:data.name.trim(),price:cents(data.price),rate:custom?null:cents(data.rate)};
          const list=item?items().map(i=>i===item?next:i):[next,...items()];
          return commit(patch(list,uses()),()=>{
            show();
            findCard(next.id)?.scrollIntoView({block:'nearest'});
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
      bindRate(form,custom,variable=>{
        custom=variable;
        form.querySelector('.eb-hint').textContent=(custom?'Enter a fresh amount each time, like the cab fare you avoided on a drive.':
          'Start each use with the same amount, like the value of one wash.')+(item?' Past uses stay unchanged.':' Tracking an item adds no expense.');
        preview();
      });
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
      const managed=txn&&(txn.tripId||txn.meal||txn.foodOrder||txn.visitId||txn.ticket||(txn.deal&&txn.deal.scope!=='ledger'));
      const used=new Set(records().filter(c=>c.id!==existing?.id).map(c=>c.txnId));
      const payments=linked?[]:rows().filter(t=>typeof t.id==='string'&&t.id&&
        validDay(t.due)&&t.due<=today()&&ctx.positive(t.amount));
      const linkedPurchases=purchaseLinks();
      const sources=payments.filter(t=>!used.has(t.id)&&!linkedPurchases.has(t.id));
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
        paidLess.fields+text('note','Ledger name · optional',existing?.note)+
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
          const comparison=priceControl.read();
          if(comparison.error)return comparison.error;
          if(comparison.deal)charge.deal=comparison.deal;
          else delete charge.deal;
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
      const priceControl=paidLess.bind(form,f.expense,n=>fmt(cents(n)),txn?.deal);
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
        priceControl.update(!locked&&!unposted());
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
          priceControl.active?'Earned back uses the paid cost, so the discount counts only once.':
          'This payment reduces the amount earned back.';
        const change=Math.max(0,next.earned)-Math.max(0,old.earned);
        form.querySelector('output').textContent=positive(c.cents)?[
          fmt(next.earned)+' net after costs',
          next.left?fmt(next.left)+' left to recover':item.purchases?'2× target reached':next.earned===item.price?'Paid for itself':fmt(next.earned-item.price)+' beyond break-even',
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
    const findCard=id=>[...ctx.main.querySelectorAll('.eb-card')].find(el=>el.dataset.item===id);
    function reveal(item){
      show();
      findCard(item.id)?.scrollIntoView({block:'center'});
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
          return commit(next,()=>{
            show(message);
            ctx.main.querySelector('.eb-note')?.scrollIntoView({block:'nearest'});
          });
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
          if(current.purchases){
            if(!next.target)parts.push('Add a purchase to set the 2× goal.');
            else if(!next.left)parts.push(current.name+' · 2× goal reached!');
            else{
              if(old.earned<next.target/2&&next.earned>=next.target/2)parts.push('Paid for itself!');
              parts.push(current.name+' · '+fmt(next.left)+' to reach 2×');
            }
          }else if(old.left&&!next.left)parts.push(current.name+' paid for itself!');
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
        const chosen=itemById(f.itemId?.value);
        const variable=chosen?.rate===null;
        // A fixed collection always starts new uses at its current rate, including repeats.
        // Existing uses retain the recorded value when the collection changes modes.
        const fixed=chosen?.purchases&&!variable&&(!existing||existing.itemId!==chosen.id);
        f.benefit.readOnly=!!fixed;
        if(fixed)f.benefit.value=chosen.rate/100;
        const bills=linked&&costsFor(f.itemId.value).reduce((n,c)=>n+c.cents,0);
        form.querySelector('.eb-use-hint').textContent=bills?
          fmt(bills)+' already logged separately. Leave running cost blank for anything included there.':
          'Enter costs per use or log bills separately on the item. Count each cost only once.';
        f.benefit.parentNode.firstChild.textContent=(fixed?'Fixed per use':variable&&+f.count.value===1?'Value this time':'Value per use')+' ('+cur()+')';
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
        if(existing&&existing.itemId===f.itemId.value)f.benefit.value=existing.benefit/100;
        else if(autoFill||f.benefit.readOnly||(!existing&&chosen?.purchases))f.benefit.value=chosen?.rate?chosen.rate/100:'';
        syncLabel();preview();
      };
      syncLabel();form.addEventListener('input',preview);preview();
      if(existing){
        const remaining=uses().filter(u=>u!==existing);
        removeAction(form,'Remove use','Remove this use?',fmt(total()-total(remaining))+' will be taken out of virtual progress.',patch(items(),remaining));
      }
    }
    function handle(op,id){
      if(op==='addCollection')return collectionEditor();
      if(op==='editCollection')return collectionEditor(itemById(id));
      if(op==='addPurchase')return purchaseEditor(itemById(id));
      if(op==='editPurchase'){
        const owner=items().find(i=>i.purchases?.some(p=>p.id===id));
        if(owner)return purchaseEditor(owner,owner.purchases.find(p=>p.id===id));
        return;
      }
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
    return {total,page,handle};
  }
  return {create,validate,allCosts};
})();
