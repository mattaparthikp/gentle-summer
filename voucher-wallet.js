// Private notebook offers. Redemption is a reminder state, never a ledger posting.
window.voucherWallet=(()=>{
'use strict';
const tags={travel:'Travel',movies:'Movies',stays:'Stays',food:'Food',shopping:'Shopping',groceries:'Groceries',activities:'Activities',other:'Other'};
const types={percent:'Percentage off',flat:'Flat discount',credit:'Gift voucher',text:'Other offer'};
const states={active:'Active',soon:'Soon',used:'Used',expired:'Expired'};
const key=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
const count=(n,noun)=>n+' '+noun+(n===1?'':'s');
const status=(v,day)=>v.used?'used':v.expiry&&v.expiry<day?'expired':'active';
const byDate=(a,b)=>(a.expiry||'9999').localeCompare(b.expiry||'9999');
const remaining=(v,day)=>v.expiry?(Date.parse(v.expiry)-Date.parse(day))/86400000:Infinity;
const date=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const positive=n=>Number.isFinite(n)&&n>0&&Number.isSafeInteger(Math.round(n*100));
const validDate=s=>typeof s==='string'&&(!s||(/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s));
function validate(records){
  const ids=new Set();
  for(const v of records){
    if(!v||![v.id,v.app].every(s=>typeof s==='string'&&s.trim())||ids.has(v.id)||
      ![v.code,v.notes,v.description].every(s=>typeof s==='string')||
      !Array.isArray(v.tags)||!v.tags.length||!v.tags.every(t=>Object.hasOwn(tags,t))||
      !Object.hasOwn(types,v.type)||!validDate(v.used)||!validDate(v.expiry)||
      (v.type==='text'?!v.description.trim():!positive(v.value))||v.type==='percent'&&v.value>100||
      ![v.limit,v.minimum].every(n=>n===0||positive(n)))throw Error('Invalid saved offer');
    ids.add(v.id);
  }
}
function benefit(v,cash){
  if(v.type==='text')return v.description;
  if(v.type==='credit')return cash(v.value)+' voucher';
  if(v.type==='flat')return cash(v.value)+' off';
  return v.value+'% off'+(v.limit?' up to '+cash(v.limit):'');
}
function expiry(v,day){
  if(v.used)return 'Used '+date(v.used);
  if(!v.expiry)return 'No expiry';
  const days=remaining(v,day);
  if(days<0)return 'Expired '+date(v.expiry);
  if(days===0)return 'Ends today';
  if(days===1)return 'Ends tomorrow';
  return days<=7?'Ends in '+days+' days':'Until '+date(v.expiry);
}
function group(items){
  const apps=new Map();
  for(const v of items){
    const k=key(v.app);
    if(!apps.has(k))apps.set(k,[]);
    apps.get(k).push(v);
  }
  return [...apps.values()];
}
const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ticket=icon('M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4ZM15 5v2m0 4v2m0 4v2');
const copyIcon=icon('M8 8h12v13H8zM4 16H3V3h12v1');
const art=`<svg class="vw-art" viewBox="0 0 200 144" aria-hidden="true" stroke="none">
 <circle cx="112" cy="76" r="57" fill="#f6d794"/>
 <ellipse cx="107" cy="126" rx="81" ry="5" fill="#244e46" opacity=".14"/>
 <path d="M38 61Q38 53 46 52L144 34Q152 33 152 41V106L38 114Z" fill="#123e38"/>
 <g transform="rotate(-17 100 66)">
 <path d="M60 26h94v52H60z" fill="#fffbeb"/><path d="M70 32v30m4-30v30m3-30v30m7-30v30m5-30v30" stroke="#315f53" stroke-width="2"/>
 <path d="M99 36h43m-43 6h26m-26 6h32" stroke="#d09653" stroke-width="2"/></g>
 <g transform="rotate(14 114 62)">
 <path d="M80 26h88v17a7 7 0 0 0 0 14v20H80V57a7 7 0 0 0 0-14Z" fill="#e76b37"/>
 <path d="M144 27v49" stroke="#ffe6c2" stroke-dasharray="3 3"/>
 <path d="m104 58 18-23" stroke="#fff4db" stroke-width="3.5"/>
 <g fill="none" stroke="#fff4db" stroke-width="3"><circle cx="105" cy="39" r="4"/><circle cx="121" cy="54" r="4"/></g></g>
 <path fill="#20584e" d="M38 58q2 6 11 6h105q6 0 6 6v47q0 8-8 8H47q-9 0-9-9Z"/>
 <path fill="none" stroke="#76a394" stroke-dasharray="3 3" d="M44 67v47q0 5 6 5h101q3 0 3-4V70H52"/>
 <path fill="#103e38" d="M163 82h-26a12 12 0 0 0 0 24h26Z"/><circle cx="137" cy="94" r="5" fill="#f4c47c"/>
 <path d="M60 95a12 12 0 0 1 24 0q-14-6-24 0" fill="#ffd59a"/>
 <path fill="none" stroke="#ffd59a" stroke-width="2" d="M55 100q8-7 18-2t16-1m-29 8q6-5 13-1"/>
 <path d="m42 23 2 8 8 2-8 2-2 8-2-8-8-2 8-2Zm136 48 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#36766b"/>
 <path d="m26 78 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#e4773b"/></svg>`;
function row(v,{esc,cash,today},compact=false){
  const day=today(),active=status(v,day)==='active';
  const extra=[v.minimum?'Min. '+cash(v.minimum):'',v.notes].filter(Boolean).join(' · ');
  const detail=`<strong>${esc(benefit(v,cash))}</strong>
    <small>${compact?'':v.tags.map(t=>tags[t]).join(' / ')+' · '}<span class="${active&&remaining(v,day)<=7?'vw-soon':''}">${expiry(v,day)}</span></small>
    ${extra?`<small class="vw-terms">${esc(extra)}</small>`:''}`;
  return `<div class="vw-row">
    ${compact?`<div>${detail}</div>`:`<button type="button" class="vw-detail" data-edit-offer="${esc(v.id)}" aria-label="Edit ${esc(v.app)} · ${esc(benefit(v,cash))}">${detail}</button>`}
    ${v.code&&active?`<button type="button" class="vw-copy" data-copy-offer="${esc(v.id)}" aria-label="Copy ${esc(v.code)}"><span>${esc(v.code)}</span>${copyIcon}</button>`:
    `<small>${esc(v.code||'No code')}</small>`}
    ${compact?'':`<button type="button" class="vw-more" data-edit-offer="${esc(v.id)}" aria-label="Manage ${esc(v.app)}">${icon('m9 6 6 6-6 6')}</button>`}
  </div>`;
}
async function copy(btn,ctx){
  const item=ctx.db.offerWallet.find(v=>v.id===btn.dataset.copyOffer);
  if(!item||status(item,ctx.today())!=='active'){clearTimeout(btn.restore);btn.textContent='Unavailable';btn.disabled=true;return}
  try{
    await navigator.clipboard.writeText(item.code);
    btn.querySelector('span').textContent='Copied';
    clearTimeout(btn.restore);
    btn.restore=setTimeout(()=>btn.querySelector('span').textContent=item.code,1600);
  }catch{
    const range=document.createRange();
    range.selectNodeContents(btn.querySelector('span'));
    const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
    btn.closest('.vw-groups').querySelector('[role=status]').textContent='Copy the selected code manually.';
  }
}
function groupsHTML(items,ctx,compact=false){
  return group(items).map(list=>{
    const name=list[0].app;
    const initials=name.split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]).join('').toUpperCase();
    return `<section class="vw-app">
      <h2>${compact?'':`<span class="vw-mono">${ctx.esc(initials)}</span>`}${ctx.esc(name)}<small>${count(list.length,'offer')}</small></h2>
      ${list.map(v=>row(v,ctx,compact)).join('')}</section>`;
  }).join('')+'<span role="status"></span>';
}
function available(ctx,tag){
  const day=ctx.today();
  return ctx.db.offerWallet.filter(v=>status(v,day)==='active'&&v.tags.includes(tag)).sort(byDate);
}
function dueSoon(db,day){
  return db.offerWallet.filter(v=>status(v,day)==='active'&&remaining(v,day)<=7).length;
}
function link(ctx,tag){
  const matches=available(ctx,tag);
  return matches.length?`<a class="vw-link" href="#/vouchers/${tag}">${ticket}<span>${count(matches.length,'saved offer')} for ${tags[tag].toLowerCase()}</span>${icon('m9 6 6 6-6 6')}</a>`:'';
}
// A read-only list inside the editor keeps all unsaved booking fields intact.
function assist(container,ctx,kind){
  const tag=({ride:'travel',hotel:'stays',food:'food',movie:'movies',activity:'activities'})[kind];
  if(container.dataset.kind===kind)return;
  container.dataset.kind=kind;
  const matches=tag?available(ctx,tag):[];
  container.hidden=!matches.length;
  container.innerHTML=matches.length?`<details><summary>${ticket}${count(matches.length,'saved offer')} for ${tags[tag].toLowerCase()}</summary>
    <div class="vw-groups">${groupsHTML(matches,ctx,true)}</div></details>`:'';
  container.onclick=e=>{
    const btn=e.target.closest('[data-copy-offer]');
    if(btn)copy(btn,ctx);
  };
}
function mount(ctx,route){
  const {main,db,today,esc,uid,save,toast,updateBadge}=ctx;
  let state='active',category=Object.hasOwn(tags,route)?route:'all';
  main.innerHTML=`<section class="vw">
    <header class="vw-hero">${art}<div><h1>My vouchers</h1><p></p><button class="vw-add">+ Add offer</button></div></header>
    <div class="vw-tools"><div role="group" aria-label="Voucher status">${Object.entries(states).map(([id,label])=>`<button data-state="${id}">${label}</button>`).join('')}</div>
      <button class="vw-find" aria-label="Search offers" aria-expanded="false">${icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6')}</button></div>
    <input type="search" hidden aria-label="Search by app or code" placeholder="Search apps, codes or terms">
    <div class="vw-tags" role="group" aria-label="Categories"></div>
    <div class="vw-groups"></div></section>`;
  const root=main.querySelector('.vw'),q=s=>root.querySelector(s),search=q('[type=search]');
  function draw(){
    const day=today();
    const active=db.offerWallet.filter(v=>status(v,day)==='active');
    const expiring=active.filter(v=>remaining(v,day)<=7);
    q('.vw-hero p').textContent=active.length?count(active.length,'offer')+' · '+count(group(active).length,'app'):'Coupons & gift cards';
    const soon=q('[data-state=soon]');
    soon.hidden=!expiring.length;
    soon.textContent='Soon · '+expiring.length;
    soon.ariaLabel=count(expiring.length,'offer')+' expiring within seven days';
    if(!expiring.length&&state==='soon')state='active';
    for(const button of root.querySelectorAll('[data-state]'))button.setAttribute('aria-pressed',button.dataset.state===state);
    const pool=state==='soon'?expiring:db.offerWallet.filter(v=>status(v,day)===state);
    const categories=Object.keys(tags).filter(t=>pool.some(v=>v.tags.includes(t)));
    if(!categories.includes(category))category='all';
    const filters=q('.vw-tags');
    filters.hidden=!categories.length;
    filters.innerHTML=['all',...categories].map(t=>`<button data-tag="${t}" aria-pressed="${category===t}">${tags[t]||'All'}</button>`).join('');
    const term=key(search.value);
    const rows=pool.filter(v=>(category==='all'||v.tags.includes(category))&&
      key([v.app,v.code,v.notes,v.description,...v.tags].join(' ')).includes(term))
      .sort(state==='used'?(a,b)=>b.used.localeCompare(a.used):state==='expired'?(a,b)=>byDate(b,a):byDate);
    const empty=term?'No matching offers':state==='used'?'No used offers':state==='expired'?'No expired offers':'Keep your codes handy';
    q('.vw-groups').innerHTML=rows.length?groupsHTML(rows,ctx):`<div class="vw-empty">${ticket}<h2>${empty}</h2>
      <p>${term?'Try another app or clear the filters.':state==='active'?'Add a code and choose where to use it. We’ll show matching offers as you plan.':state==='used'?'Offers you mark as used will appear here.':'Offers move here after their last valid day.'}</p>
      ${term?'<button data-clear>Clear filters</button>':''}</div>`;
  }
  search.oninput=draw;
  q('.vw-find').onclick=e=>{
    search.hidden=!search.hidden;
    e.currentTarget.setAttribute('aria-expanded',!search.hidden);
    if(search.hidden){search.value='';draw()}else search.focus();
  };
  root.onclick=e=>{
    const b=e.target.closest('button');
    if(!b||b.closest('dialog'))return;
    const d=b.dataset;
    if(b.matches('.vw-add'))return editor();
    if(d.editOffer)return editor(db.offerWallet.find(v=>v.id===d.editOffer));
    if(d.copyOffer)return copy(b,ctx);
    if(d.state){state=d.state;category='all'}
    else if(d.tag)category=d.tag;
    else if('clear' in d){category='all';search.value=''}
    else return;
    draw();
    if(d.tag)q('[data-tag="'+d.tag+'"]')?.focus({preventScroll:true});
  };
  function editor(old){
    const dlg=document.createElement('dialog');
    dlg.className='tr-sheet vw-editor';
    dlg.setAttribute('aria-labelledby','vw-title');
    const currency=esc(db.settings.currency==='INR'?'₹':db.settings.currency);
    const initialTags=old?.tags||(category==='all'?[]:[category]);
    const field=(name,label,attrs='',kind='text')=>`<label>${label}<input name="${name}" type="${kind}" value="${esc(old?.[name]||'')}" ${attrs}></label>`;
    const number=(name,label,attrs='')=>field(name,label,'inputmode="decimal" step="0.01" min="0.01" '+attrs,'number');
    dlg.innerHTML=`<header><h2 id="vw-title">${old?'Edit offer':'Add offer'}</h2><button aria-label="Close"></button></header>
      <form autocomplete="off">
        ${field('app','App or brand','required maxlength="80" placeholder="e.g. zingbus"')}
        <div class="vw-suggest"></div>
        <fieldset><legend>Where can you use it?</legend><div class="vw-choices">
        ${Object.entries(tags).map(([id,label])=>`<label><input type="checkbox" name="tags" value="${id}" ${initialTags.includes(id)?'checked':''}><span>${label}</span></label>`).join('')}</div></fieldset>
        <div class="tr-pair vw-type"><label>Offer type<select name="type">${Object.entries(types).map(([id,label])=>`<option value="${id}" ${old?.type===id?'selected':''}>${label}</option>`).join('')}</select></label>
        ${number('value','<span class="vw-unit"></span>','required')}
        ${field('description','Offer','required maxlength="100" placeholder="Buy 1, get 1"')}</div>
        <div class="tr-pair">${field('code','Code','autocapitalize="off" spellcheck="false" maxlength="160" placeholder="Optional"')}${field('expiry','Valid through','','date')}</div>
        <div class="tr-pair">${number('minimum','Min. spend '+currency,'placeholder="Optional"')}${number('limit','Max. discount '+currency,'placeholder="Optional"')}</div>
        ${field('notes','Terms or notes','maxlength="300" placeholder="e.g. First booking only"')}
        ${old?`<label class="vw-used"><input type="checkbox" name="used" ${old.used?'checked':''}>Mark as used</label>`:''}
        <p role="alert" hidden></p>
        <footer>${old?'<button class="tr-remove" type="button">Delete</button>':''}<button class="tr-primary">Save offer</button></footer>
      </form>`;
    root.append(dlg);
    const form=dlg.querySelector('form'),f=form.elements,alert=form.querySelector('[role=alert]');
    const fail=msg=>{alert.hidden=false;alert.textContent=msg;alert.scrollIntoView({block:'nearest'})};
    dlg.querySelector('header button').onclick=()=>dlg.close();
    dlg.onclose=()=>dlg.remove();
    const suggest=()=>{
      const box=form.querySelector('.vw-suggest');
      box.replaceChildren();
      for(const [v] of group(db.offerWallet)){
        if(key(v.app)===key(f.app.value)||!key(v.app).includes(key(f.app.value)))continue;
        const b=document.createElement('button');
        b.type='button';b.textContent=v.app;
        b.onclick=()=>{f.app.value=v.app;box.replaceChildren()};
        box.append(b);
        if(box.children.length===4)break;
      }
    };
    f.app.onfocus=f.app.oninput=suggest;
    function update(){
      const type=f.type.value;
      f.value.disabled=f.value.parentNode.hidden=type==='text';
      f.description.disabled=f.description.parentNode.hidden=type!=='text';
      f.limit.disabled=f.limit.parentNode.hidden=type!=='percent';
      f.value.max=type==='percent'?'100':'';
      form.querySelector('.vw-unit').textContent=type==='percent'?'Discount %':type==='credit'?'Value '+currency:'Discount '+currency;
    }
    form.oninput=e=>{alert.hidden=true;if(e.target===f.type)update()};
    update();
    function commit(next,message,item){
      const before=db.offerWallet;
      db.offerWallet=next;
      if(!save()){db.offerWallet=before;return fail('Could not save. Check device storage and try again.')}
      dlg.close();
      updateBadge();
      if(item){
        state=status(item,today());
        if(!item.tags.includes(category))category='all';
      }
      search.value='';
      draw();toast(message);
    }
    const rest=()=>db.offerWallet.filter(v=>v!==old);
    if(old)form.querySelector('.tr-remove').onclick=()=>{
      const footer=form.querySelector('footer');
      const check=document.createElement('div');
      check.className='vw-confirm';
      check.innerHTML='<p>Delete this offer permanently?</p><button type="button">Cancel</button><button class="tr-remove" type="button">Delete offer</button>';
      const [cancel,remove]=check.querySelectorAll('button');
      cancel.onclick=()=>{check.remove();footer.hidden=false};
      remove.onclick=()=>commit(rest(),'Offer deleted');
      footer.before(check);footer.hidden=true;cancel.focus();
    };
    form.onsubmit=e=>{
      e.preventDefault();
      if(form.querySelector('.vw-confirm'))return;
      const data=new FormData(form),app=f.app.value.trim().replace(/\s+/g,' ');
      if(!app)return fail('Enter an app or brand.');
      const item={id:old?.id||uid(),app,tags:data.getAll('tags'),type:f.type.value,
        value:Number(data.get('value')),description:data.get('description')?.trim()||'',
        code:f.code.value.trim(),expiry:f.expiry.value,minimum:+f.minimum.value,
        limit:Number(data.get('limit')),notes:f.notes.value.trim(),used:f.used?.checked?old.used||today():''};
      if(!item.tags.length)return fail('Choose at least one category.');
      if(item.code&&rest().some(v=>key(v.app)===key(app)&&v.code===item.code&&status(v,today())==='active'&&status(item,today())==='active'))
        return fail('That app already has this active code. Edit it to add more categories.');
      try{validate([item])}catch{return fail('Check the offer details and amounts.')}
      commit([item,...rest()],item.used&&!old?.used?'Moved to Used':'Offer saved',item);
    };
    dlg.showModal();
  }
  root.addEventListener('daychange',draw);
  draw();
}
return {validate,mount,link,assist,dueSoon};
})();
