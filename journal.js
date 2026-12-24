// A small standalone client for the same local Gentle Summer notebook.
(async()=>{
'use strict';
const $=s=>document.querySelector(s);
const guest='marginalia.v1', themeKey='marginalia.theme';
const main=$('#main'),dock=$('#mobileDock'),settings=$('#mobileMenu');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);
const today=()=>{
  const now=new Date();
  return new Date(+now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
};
function notebook(data){
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid notebook');
  for(const key of ['trips','travelPortraits','plans','txns','accounts','cinemas','visits','watchlist','tasks','notes','notebooks','watched','subs','assets']){
    data[key]??=[];
    if(!Array.isArray(data[key]))throw Error('Invalid collection');
  }
  data.settings??={currency:'INR',ticket:150};
  data.budgets??={};
  for(const t of data.txns){
    t.type??=({Expense:'out',Income:'in',Transfer:'xfer'})[t.kind];
    t.amount=Number(t.amount)||0;
  }
  for(const a of data.accounts){
    if(typeof a.due==='string')a.due=/^\d{4}-\d{2}-\d{2}$/.test(a.due)?new Date(a.due+'T00:00').getTime():Number(a.due)||null;
    a.type??=a.kind?.toLowerCase();
    a.balance=Number(a.balance??a.amount)||0;
  }
  return data;
}
let db,cloud,store=guest;
try{
  if(window.startAccount){
    cloud=await window.startAccount({guest,notebook,esc,read:()=>db,replace:value=>{db=value;render()}});
    if(!cloud)return;
    store=cloud.store;
  }
  db=cloud?.initial||notebook(JSON.parse(localStorage.getItem(store)??'{}'));
  document.documentElement.dataset.theme=localStorage.getItem(themeKey)||'light';
}catch{
  main.textContent='Unable to read this notebook. Check browser storage and reopen Drifted.';
  return;
}
const cash=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:db.settings.currency||'INR',minimumFractionDigits:Number.isInteger(n)?0:2}).format(n);
const accById=id=>db.accounts.find(a=>a.id===id);
const accOpts=(selected,filter,none)=>`<option value="">${esc(none)}</option>`+db.accounts.filter(filter).map(a=>
  `<option value="${esc(a.id)}" ${a.id===selected?'selected':''}>${esc(a.name)}</option>`).join('');
// Transfer amounts move between accounts, with the opposite sign on debt.
function applyTxn(txn,sign=1){
  function bump(id,dir){
    const a=id&&accById(id);
    if(!a)return;
    const factor=['card','borrowed','loan'].includes(a.type)?-1:1;
    a.balance=Math.round((a.balance+factor*sign*dir*txn.amount)*100)/100;
  }
  if(txn.type==='xfer'){bump(txn.from,-1);bump(txn.to,1)}
  else bump(txn.accountId,txn.type==='in'?1:-1);
}
function addTxn(txn){
  txn.id??=uid();txn.created??=Date.now();txn.at??=Date.now();
  db.txns.push(txn);applyTxn(txn);return txn;
}
function removeTxn(txn){
  applyTxn(txn,-1);
  db.txns=db.txns.filter(t=>t!==txn);
}
function save(){
  if(cloud?.save)return cloud.save(db);
  try{localStorage.setItem(store,JSON.stringify(db))}
  catch{return false}
  return true;
}
const sections={today:'Today',tasks:'Tasks',notes:'Notes',notebooks:'Notebooks',calendar:'Calendar',money:'Finance',accounts:'Net worth',subs:'Subscriptions',assets:'Kept',coupons:'Coupons',vouchers:'Vouchers',referrals:'App savings',plate:'Plate',watch:'Watchlist',watched:'Watched',cinemas:'Cinemas',restaurants:'Restaurants',grocery:'Larder',apps:'Apps',vault:'Vault'};
$('#sections').innerHTML=Object.entries(sections).map(([id,label])=>`<a data-view="${id}" href="#/${id}">${label}</a>`).join('');
const tabs=[
  ['all','Home','M2 11 12 1.8 22 11M4.5 9v12h5v-7h5v7h5V9'],
  ['trips','Trip','M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M3 9l4 1 1 4 4 1v3l-2 3M14 2l-2 5 3 1 1 3 5-2m0 7-4-1-3 3 1 3'],
  ['friends','Friends','M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M1.5 20q0-6 7.5-6t7.5 6q-7.5 3-15 0ZM16 5a3 3 0 1 1 0 6m2 3q4.5 1 4.5 5l-3 .7'],
];
const wallet='M20 8V4H5a2 2 0 0 0 0 4h16v13H5a2 2 0 0 1-2-2V6M21 12h-5a2.5 2.5 0 0 0 0 5h5M16 14.5h.2';
const travelNav=[...tabs.map(([path,...rest])=>['travel/'+path,...rest]),['money','Finance',wallet]];
const financeNav=[['money','Ledger',wallet],['accounts','Accounts','M2 9l10-6 10 6H2zm2 12h16M6 12v6m6-6v6m6-6v6'],['money/reserve','Savings','M12 21V11C12 4 16 3 22 3c0 6-3 10-10 10C11 7 7 7 2 7c0 6 4 9 10 9M6 21h12'],['travel/all','Travel',tabs[1][2]]];
function navigation(finance,active){
  dock.ariaLabel=finance?'Finance':'Travel';
  dock.innerHTML=(finance?financeNav:travelNav).map(([path,label,d],i)=>`<a href="#/${path}" ${i===active?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${label}</a>`).join('');
}
function toast(message,detail,actions=[],duration=2300){
  if(settings.open)settings.querySelector('[role=status]').textContent=message;
  else {
    const notice=$('#notice');
    notice.textContent=message;
    for(const action of actions){
      const button=document.createElement('button');
      button.textContent=action.label;
      button.onclick=()=>{notice.textContent='';action.fn()};
      notice.append(button);
    }
    clearTimeout(toast.timer);
    toast.timer=setTimeout(()=>notice.textContent='',duration);
  }
}
function render(){
  window.closeMoneyBooks?.();
  const [,view='travel',id,tab]=location.hash.split('/');
  const category=view==='travel'?'Travel':['finance','money','accounts','subs','assets','coupons','vouchers','referrals','plate'].includes(view)?'Finance':'Life';
  $('.mast small').textContent=category;
  document.title='Gentle Summer · '+category;
  const landing=view==='travel'&&!id;
  document.body.classList.toggle('landing',landing);
  dock.hidden=landing;
  const finance=view==='money'||view==='accounts'||view==='finance';
  document.body.classList.toggle('in-finance',finance);
  $('.mast a').href=finance?'#/money':'#/travel/all';
  $('.mast a').ariaLabel=finance?'Finance home':'Gentle Summer home';
  if(dock.dataset.section!==String(finance)){
    navigation(finance,-1);
    dock.dataset.section=String(finance);
  }
  const active=finance?(view==='accounts'?1:id==='reserve'?2:0):view!=='travel'?-1:id==='friends'?2:id==='all'?0:1;
  [...dock.children].forEach((el,i)=>{
    if(i===active)el.setAttribute('aria-current','page');
    else el.removeAttribute('aria-current');
  });
  $('meta[name=theme-color]').content=landing?'#aaa8aa':getComputedStyle(document.body).backgroundColor;
  if(finance){
    const snapshot=db;
    window.mountFinance({main,db,uid,esc,cash,today,addTxn,applyTxn,removeTxn,save,render,accOpts,accById,toast,isCurrent:()=>snapshot===db},view,id);
  }else if(landing){
    main.innerHTML=`<section class="welcome"><div><h1>Drifted</h1>
      <p>Every journey starts with a<br>plan and ends with a story.</p></div>
      <a href="#/travel/all">Explore</a></section>`;
  }else if(view==='travel'){
    window.mountTravel({main,db,share:cloud?.share,esc,cash,uid,addTxn,removeTxn,accById,accOpts,today,save,render,toast,
      spines:8,fromIso:v=>new Date(v+'T00:00').getTime()},id,tab);
  }else{
    const title=Object.hasOwn(sections,view)?sections[view]:'Gentle Summer';
    main.innerHTML=`<section class="tr-soon"><h1><span>${title}</span>Coming soon</h1><a href="#/travel">Open Drifted</a></section>`;
  }
}
function themeLabel(){
  $('#themeBtn').textContent=document.documentElement.dataset.theme==='dark'?'Use light mode':'Use dark mode';
}
main.addEventListener('click',e=>{
  if(!e.target.closest('[data-settings]'))return;
  themeLabel();
  settings.querySelector('[role=status]').textContent='';
  settings.showModal();
});
$('#themeBtn').onclick=()=>{
  const value=document.documentElement.dataset.theme==='dark'?'light':'dark';
  document.documentElement.dataset.theme=value;
  localStorage.setItem(themeKey,value);
  themeLabel();render();
};
$('#closeMenu').onclick=()=>settings.close();
$('#exportBtn').onclick=async()=>{
  try{
    const copy=await travelPhotos.backup(db);
    const href=URL.createObjectURL(new Blob([JSON.stringify(copy)],{type:'application/json'}));
    Object.assign(document.createElement('a'),{href,download:`gentle-summer-${today()}.json`}).click();
    setTimeout(()=>URL.revokeObjectURL(href),30000);
    toast('Backup ready.');
  }catch{toast('Unable to read the backup. Check photo storage and retry.')}
};
$('#importInput').onchange=async e=>{
  const file=e.target.files[0];
  e.target.value='';
  if(!file||!confirm('Replace all current Gentle Summer records and photos with this backup?'))return;
  try{
    const data=JSON.parse(await file.text());
    if(!Array.isArray(data.notes)||!Array.isArray(data.tasks))throw Error();
    const next=notebook(data);
    travelCosts.validate(next);
    await travelPhotos.restore(next);
    const prev=db;
    db=next;
    if(!save()){db=prev;travelPhotos.discard(next.trips,next.travelPortraits);throw Error()}
    travelPhotos.discard(prev.trips,prev.travelPortraits);
    render();toast('Backup restored.');
  }catch{toast('Import failed. Check the backup file and available space.')}
};
let installer;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e});
$('#homeInstall').hidden=matchMedia('(display-mode: standalone)').matches||!!navigator.standalone;
$('#homeInstall').onclick=()=>{
  if(!installer){$('#installHelp').hidden=false;return}
  installer.prompt();installer=null;
};
addEventListener('appinstalled',()=>$('#homeInstall').hidden=true);
addEventListener('hashchange',()=>{
  settings.close();$('#notice').textContent='';
  render();scrollTo(0,0);main.focus({preventScroll:true});
});
addEventListener('storage',event=>{
  if(cloud?.save||event.key!==store||!event.newValue)return;
  try{db=notebook(JSON.parse(event.newValue));render()}catch{toast('Unable to sync this tab.')}
});
if(!location.hash||location.hash==='#/')history.replaceState(null,'','#/travel');
render();
cloud?.ready?.();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&navigator.onLine)reg.update().catch(()=>{})});
}).catch(()=>toast('Offline setup unavailable. Reopen online to retry.'));
})();
