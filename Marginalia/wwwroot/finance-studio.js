// Finance and Travel share the notebook and posting functions in journal.js.
window.mountFinance=function(ctx,view,route){
  'use strict';
  const {main,db,today,uid,esc,cash,accOpts,accById,addTxn,render,save,toast}=ctx;
  const fromIso=v=>new Date(v+'T00:00').getTime();
  const localDay=ts=>{
    if(typeof ts==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(ts))return ts;
    const d=new Date(ts);
    return isNaN(+d)?'':new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
  };
  const shortDate=ts=>new Date(ts).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const monthName=ts=>new Date(ts).toLocaleDateString('en-GB',{month:'short',year:'numeric'});
  const ledgerRows=()=>db.txns.map(t=>({...t,due:localDay(t.at??t.due),name:t.note??t.name,category:t.cat??t.category,
    kind:({in:'Income',out:'Expense',xfer:'Transfer'})[t.type]||t.kind}));
  const accName=id=>accById(id)?.name||'Outside';
  const cur=()=>db.settings.currency==='INR'?'₹':db.settings.currency||'₹';
  Object.assign(ctx,{fromIso,ledgerRows,accName,cur,shortDate,monthName});
  const types={bank:'Bank account',cash:'Cash',savings:'Savings / FD',lent:'Money lent',card:'Credit card',loan:'Loan',borrowed:'Borrowed money'};
  const isLiab=a=>['card','loan','borrowed'].includes(a.type);
  const r2=n=>Math.round(n*100)/100;
  const startOfDay=()=>new Date(fromIso(today()));
  const monthDay=(y,m,day)=>new Date(y,m,Math.min(day,new Date(y,m+1,0).getDate())).getTime();
  function firstDue(day){
    const t=startOfDay(),y=t.getFullYear(),m=t.getMonth();
    return monthDay(y,m+(monthDay(y,m,day)<=t?1:0),day);
  }
  const plural=(n,word)=>n+' '+word+(n===1?'':'s');
  // Legacy loan schedules use local calendar dates and cap the final debit.
  function loanPlan(a) {
    if (!isLiab(a) || !(a.emi > 0) || a.balance <= 0) return null;
    const r = (a.rate || 0) / 1200, B = a.balance, E = a.emi;
    if (r * B >= E) return { never: true };
    const n = Math.ceil(r ? -Math.log1p(-r * B / E) / Math.log1p(r) : B / E);
    const d = new Date(a.due || firstDue(a.day || 1));
    const end = monthDay(d.getFullYear(), d.getMonth() + n - 1, a.day || d.getDate());
    // Interest is based on the declining principal, with a partial last instalment.
    const growth = Math.expm1((n - 1) * Math.log1p(r));
    const last = r ? (B * (1 + growth) - E * growth / r) * (1 + r) : B - E * (n - 1);
    return { n, interest: Math.max(0, r2((n - 1) * E + last - B)), end };
  }

  function processDues() {
    const tomorrow = startOfDay();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const scheduled = db.accounts.filter(a => isLiab(a) && a.day >= 1 && a.day <= 31 && Number.isFinite(a.due) && a.due < tomorrow);
    if (!scheduled.length) return;
    const before = db.accounts.map(a => [a, a.balance, a.due]);
    const count = db.txns.length;
    let paid = 0;
    for (const a of scheduled) {
      for (let i = 0; i < 240 && a.due < tomorrow; i++) {
        if (a.rate > 0 && a.balance > 0) {
          addTxn({type:'out', accountId:a.id, amount:r2(a.balance * a.rate / 1200),
            cat:'Interest', note:`${a.name} interest`, at:a.due});
        }
        if (a.autopay && a.emi > 0 && a.balance > 0) {
          addTxn({type:'xfer', from:a.payFrom || null, to:a.id, amount:Math.min(a.emi, a.balance),
            cat:'EMI', note:`${a.name} EMI`, at:a.due});
          paid++;
        }
        const d = new Date(a.due);
        a.due = monthDay(d.getFullYear(), d.getMonth() + 1, a.day);
      }
    }
    if (save() === false) {
      db.txns.length = count;
      for (const [a, balance, due] of before) Object.assign(a, {balance, due});
      return;
    }
    if (paid) toast('EMIs debited', `${plural(paid, 'instalment')} went out on schedule.`);
  }
  processDues();
  if(view!=='accounts'){
    if(route!=='reserve')window.mountMoney(ctx,route);
    window.bindMoneyBooks(ctx,route==='reserve');
    return;
  }
  const have=db.accounts.filter(a=>!isLiab(a)),owe=db.accounts.filter(isLiab);
  const total=(items,fn)=>items.reduce((s,a)=>s+Math.round(fn(a)*100),0)/100;
  const assets=total(have,a=>a.balance),debt=total(owe,a=>a.balance);
  const horizon=startOfDay();horizon.setDate(horizon.getDate()+30);
  const due=owe.filter(a=>a.balance>0&&a.due&&a.due<=horizon).sort((a,b)=>a.due-b.due);
  const emi=total(owe,a=>a.balance>0?a.emi||0:0);
  const fund=total(db.assets,a=>total(a.uses||[],x=>+x.saved||0));
  const free=owe.map(loanPlan).filter(x=>x?.end).sort((a,b)=>b.end-a.end)[0];
  const payBtn=a=>`<button class="ac-pay" data-pay="${esc(a.id)}">Pay</button>`;
  const group=(heading,items)=>!items.length?'':`<section class="f-card"><h2>${heading}</h2>${items.map(a=>{
    const debt=isLiab(a),plan=loanPlan(a);
    const caption=[a.institution,types[a.type],a.limit?cash(a.limit)+' limit':'',a.due&&a.balance>0?'Due '+shortDate(a.due):'',
      plan?.never?'Payment too low':plan?.end?'Until '+monthName(plan.end):''].filter(Boolean).join(' · ');
    return `<div class="ac-line"><button data-account="${esc(a.id)}"><i>${esc(a.name?.[0]||'A')}</i><span>${esc(a.name)}<small>${esc(caption)}</small></span><b>${cash(a.balance)}</b></button>${debt&&a.balance>0?payBtn(a):''}</div>`
  }).join('')}</section>`;
  main.innerHTML=`<div class="fin-accounts"><header class="f-top"><h1>Net worth</h1><button class="action" data-account="">+ Account</button></header>
    <section class="f-card ac-total"><span>Assets less debt</span><strong>${cash(r2(assets-debt))}</strong>
    <svg viewBox="0 0 138 65" aria-hidden="true"><circle cx="95" cy="25" r="21" stroke="none" fill="#ec8a52"/>
    <path d="M2 61h135M14 58h99M24 55h79M29 54V30h5v24m11 0V30h5v24m11 0V30h5v24m11 0V30h5v24m11 0V30h5v24M20 28h86L63 6zM34 24h57L63 11zM15 16q4-2 8 3 0-4 6-6M118 60V40m0 11q-13-2 0-23 13 21 0 23Z"/></svg>
    <div class="ac-track"><i style="width:${100*Math.max(assets,0)/(Math.max(assets,0)+Math.max(debt,0)||1)}%"></i></div>
    <div class="f-metrics"><span>Assets<b>${cash(assets)}</b></span><span>Debt<b>${cash(debt)}</b></span><span>Monthly EMI<b>${cash(emi)}</b></span></div>
    ${free||fund?`<small>${[free?'Payoff estimate · '+monthName(free.end):'',fund?'Payback fund · '+cash(fund):''].filter(Boolean).join(' / ')}</small>`:''}</section>
    ${due.length?`<section class="f-card"><h2>Due in 30 days</h2>${due.map(a=>`<div class="ac-line"><span>${shortDate(a.due)} · ${esc(a.name)}<small>${a.autopay?'Automatic':'Manual'} · ${cash(Math.min(a.balance,a.emi||a.balance))}</small></span>${payBtn(a)}</div>`).join('')}</section>`:''}
    <a class="space-link" href="#/vault"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>Private vault <small>Link cards &amp; accounts →</small></a>
    ${group('What you own',have)}${group('What you owe',owe)}
    ${!db.accounts.length?'<section class="f-card"><h2>Where do you keep your money?</h2><p>Add your first account to track balances across Travel and Finance.</p><button data-account="" class="action">Add account</button></section>':''}
    <dialog class="tr-sheet" aria-labelledby="ac-title"></dialog></div>`;
  const modal=main.querySelector('dialog');
  function show(title,html,submit){
    modal.innerHTML=`<header><h2 id="ac-title">${esc(title)}</h2><button aria-label="Close">×</button></header><form>${html}<p role="alert" hidden></p><footer><button class="tr-primary">${submit}</button></footer></form>`;
    modal.querySelector('header button').onclick=()=>modal.close();
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
    return modal.querySelector('form');
  }
  function error(msg){
    const e=modal.querySelector('[role=alert]');e.textContent=msg;e.hidden=false;e.scrollIntoView({block:'nearest'});
  }
  function change(fn){
    const prev={accounts:db.accounts,txns:db.txns};
    db.accounts=db.accounts.map(a=>({...a}));db.txns=[...db.txns];
    fn();
    if(!save()){
      Object.assign(db,prev);
      if(modal.open)error('Unable to save. Check device storage.');else toast('Unable to save.');
      return false;
    }
    modal.close();render();return true;
  }
  const moneyField=(name,label,value='',attrs='min="0"')=>`<label>${label}<input type="number" inputmode="decimal" name="${name}" step="0.01" value="${esc(value)}" ${attrs}></label>`;
  const funding=(value,label)=>`<label>Pay from<select name="payFrom">${accOpts(value,a=>!isLiab(a),label)}</select></label>`;
  function pay(a){
    const f=show('Pay '+a.name,`<p>Outstanding · ${cash(a.balance)}</p>${funding(a.payFrom,'Outside')}${moneyField('amount','Amount',Math.min(a.emi||a.balance,a.balance),'required min="0.01"')}`,'Record payment');
    f.onsubmit=e=>{
      e.preventDefault();
      const amount=+f.elements.amount.value;
      if(!(amount>0&&amount<=a.balance))return error('Check the outstanding amount.');
      change(()=>addTxn({type:'xfer',from:f.elements.payFrom.value||null,to:a.id,amount,cat:a.emi?'EMI':'Repayment',note:a.name+' payment'}));
    };
  }
  function editor(a){
    const form=show(a?'Edit account':'Add account',`
      <label>Name<input name="name" value="${esc(a?.name)}" required placeholder="Account name" maxlength="100"></label>
      <div class="tr-pair"><label>Type<select name="type" ${a?'disabled':''}>${Object.entries(types).map(([v,t])=>`<option value="${v}" ${a?.type===v?'selected':''}>${t}</option>`).join('')}</select></label>
      ${moneyField('balance','Balance',a?.balance,'required')}</div>
      <label>Institution · optional<input name="institution" value="${esc(a?.institution)}"></label>
      <div class="ac-debt"><div class="tr-pair">${moneyField('rate','Interest % per year',a?.rate)}
      <label>Due day<input type="number" name="day" min="1" max="31" value="${a?.day||''}"></label>
      ${moneyField('emi','Monthly EMI',a?.emi)}${moneyField('limit','Credit limit',a?.limit)}</div>
      <label class="ac-auto"><input type="checkbox" name="auto" ${a?.autopay?'checked':''}> Record EMI automatically</label>
      ${funding(a?.payFrom,'Outside')}<small>Interest posts before the payment. This updates your records only.</small><output></output></div>
      ${a?'<small>Balance corrections update account history without creating a transaction.</small><button type="button" class="ac-delete">Remove account</button>':''}`,a?'Save changes':'Add account');
    const f=form.elements;
    function values(){
      const type=f.type.value;
      const next={type,balance:+f.balance.value};
      if(isLiab(next))Object.assign(next,{day:+f.day.value,rate:+f.rate.value,emi:+f.emi.value,autopay:f.auto.checked,payFrom:f.payFrom.value,limit:type==='card'?+f.limit.value:0});
      return next;
    }
    function update(){
      const d=values(),debt=isLiab(d);
      form.querySelector('.ac-debt').hidden=!debt;
      f.balance.parentNode.firstChild.textContent=debt?'Outstanding':'Balance';
      if(debt)f.balance.min='0';else f.balance.removeAttribute('min');
      f.limit.parentNode.hidden=d.type!=='card';
      f.day.required=f.emi.required=debt&&d.autopay;
      f.emi.min=d.autopay?'0.01':'0';
      for(const el of form.querySelectorAll('.ac-debt input,.ac-debt select'))el.disabled=!debt||(el===f.limit&&d.type!=='card');
      const plan=loanPlan(d);
      form.querySelector('output').textContent=plan?.never?'EMI does not cover interest.':plan?plural(plan.n,'month')+' · Estimated interest '+cash(plan.interest):'';
    }
    form.oninput=update;update();
    if(a)form.querySelector('.ac-delete').onclick=()=>{
      const confirm=show('Remove '+a.name+'?','<p>Past transactions stay in the ledger. Future payments using this account will show as outside.</p>','Remove account');
      confirm.onsubmit=e=>{
        e.preventDefault();
        if(change(()=>db.accounts=db.accounts.filter(x=>x.id!==a.id)))toast('Account removed','',[{label:'Undo',fn:()=>{
          if(ctx.isCurrent()&&!accById(a.id))change(()=>db.accounts.push(a));
        }}],6000);
      };
    };
    form.onsubmit=e=>{
      e.preventDefault();
      const name=f.name.value.trim(),now=Date.now(),d=values();
      if(!name||!Number.isSafeInteger(Math.round(d.balance*100)))return error('Enter a valid name and balance.');
      const item={...(a||{id:uid(),principal:d.balance,spine:db.accounts.length%8,created:now}),...d,name,institution:f.institution.value.trim()};
      item.due=d.day?(a?.day===d.day&&a.due||firstDue(d.day)):null;
      if(!a||d.balance!==a.balance)item.history=[...(a?.history||[]),{at:now,balance:d.balance}];
      change(()=>{if(a)db.accounts[db.accounts.findIndex(x=>x.id===a.id)]=item;else db.accounts.push(item)});
    };
  }
  main.querySelectorAll('[data-account]').forEach(b=>b.onclick=()=>editor(accById(b.dataset.account)));
  main.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>pay(accById(b.dataset.pay)));
};
