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
  for(const key of ['trips','travelPortraits','plans','txns','accounts','cinemas','visits','experiences','offerWallet','placesToEat','watchlist','tasks','notes','notebooks','watched','subs','assets']){
    data[key]??=[];
    if(!Array.isArray(data[key]))throw Error('Invalid collection');
  }
  for(const x of data.experiences){
    if(![x.id,x.film,x.theatre,x.day].every(v=>typeof v==='string'&&v.trim())||
       ![x.filmRating,x.theatreRating].every(v=>Number.isInteger(v)&&v>=1&&v<=5))throw Error('Invalid cinema review');
    if(x.theatreType!=null&&!['single','multiplex'].includes(x.theatreType))throw Error('Invalid theatre type');
    if(x.theatreType==='multiplex'){
      if(typeof x.screen!=='string'||!x.screen.trim()||x.screen.length>40||
         !Number.isInteger(x.screenRating)||x.screenRating<1||x.screenRating>5)throw Error('Invalid screen review');
    }else if(x.screen!=null||x.screenRating!=null)throw Error('Unexpected screen review');
  }
  window.travelCosts.validateRoutes(data.trips);
  window.shortlists.validate(data);
  window.daily.validate(data);
  window.voucherWallet.validate(data.offerWallet);
  if(data.reserveGoal!=null){
    const {name,target}=data.reserveGoal;
    if(typeof name!=='string'||!name.trim()||!Number.isSafeInteger(target)||target<=0)throw Error('Invalid savings goal');
  }
  window.earnedBack.validate(data.earnedBack);
  const seen=new Set();
  for(const record of [...data.trips,...data.plans,...data.txns]){
    if(record.localDocIds===undefined)continue;
    if(!Array.isArray(record.localDocIds))throw Error('Invalid attachments');
    for(const id of record.localDocIds){
      if(typeof id!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)||seen.has(id))throw Error('Invalid attachment ID');
      seen.add(id);
    }
  }
  data.settings??={currency:'INR',ticket:150};
  data.budgets??={};
  for(const t of data.txns){
    t.type??=({Expense:'out',Income:'in',Transfer:'xfer'})[t.kind];
    t.amount=Number(t.amount)||0;
    if(t.meal!=null||t.foodOrder!=null)window.dining.validate(t);
  }
  for(const a of data.accounts){
    if(typeof a.due==='string')a.due=/^\d{4}-\d{2}-\d{2}$/.test(a.due)?new Date(a.due+'T00:00').getTime():Number(a.due)||null;
    a.type??=a.kind?.toLowerCase();
    a.balance=Number(a.balance??a.amount)||0;
  }
  return data;
}
// Register before waiting for sign-in, so an early install prompt isn't lost.
const mast=$('.mast');
mast.insertAdjacentHTML('beforeend',`<button id="homeInstall" aria-label="Install Gentle Summer" title="Install app" hidden>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg></button>
  <button id="gs-account" aria-label="Profile and settings" aria-haspopup="dialog">
  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/></svg>Profile</button>`);
const install=$('#homeInstall');
let installer;
const standalone=matchMedia('(display-mode: standalone)');
function showInstall(){install.hidden=!!window.summerAndroid||standalone.matches||!!navigator.standalone}
showInstall();
standalone.addEventListener('change',showInstall);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e;showInstall()});
addEventListener('appinstalled',()=>{installer=null;install.hidden=true});
install.onclick=async()=>{
  if(installer){
    const request=installer;installer=null;
    try{await request.prompt();return}catch{/* Browser withdrew the prompt. */}
  }
  const help=document.createElement('dialog');
  help.className='tr-sheet install-help';
  help.setAttribute('aria-labelledby','install-title');
  help.innerHTML=`<header><h2 id="install-title">Install Gentle Summer</h2><button aria-label="Close"></button></header>
    <p><b>iPhone or iPad</b>Open in Safari, tap Share, then Add to Home Screen.</p>
    <p><b>Android</b>Open the Chrome menu and choose Add to Home screen or Install app.</p>
    <p><b>Desktop</b>Look for the install icon in the address bar in Chrome or Edge.</p>`;
  document.body.append(help);
  help.querySelector('button').onclick=()=>help.close();
  help.onclose=()=>help.remove();
  help.showModal();
};
function welcome(){
  document.body.classList.add('landing');
  document.title='Gentle Summer · Drifted';
  $('.mast a').href='#/travel';
  $('.mast a').ariaLabel='Gentle Summer home';
  main.innerHTML=`<section class="welcome">
    <div><h1>Drifted</h1><p>Every journey starts with a<br>plan and ends with a story.</p></div>
    <nav aria-label="Choose a space">
      <a href="blog.html">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 21h20M4 21V10l5-4 5 4v11m0-9 4-3 3 3v9M7 21v-6h4v6m6-6h1M9 6V1.5l5 1.6-5 1.5"/></svg>
        <span>Out &amp; About<small>Blog, spare seats &amp; vouchers</small></span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>
      </a>
      <a href="#/travel/all">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="15" height="18" rx="2"/><path d="M9 3v18M3 8h4M3 12h4M3 16h4m5-13v8l2.5-2 2.5 2V3"/></svg>
        <span>My Corner<small>Your trips, money &amp; daily lists</small></span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>
      </a>
    </nav></section>`;
}
// A public visitor can reach the blog and tickets without opening a notebook.
// Start the offline shell immediately and let OAuth callbacks continue normally.
setupUpdates();
if(!location.hash||location.hash==='#/')history.replaceState(null,'',location.pathname+location.search+'#/travel');
const query=new URLSearchParams(location.search);
if(location.hash==='#/travel'&&!query.has('code')&&!query.has('error')){
  welcome();
  await new Promise(resolve=>addEventListener('hashchange',resolve,{once:true}));
  $('.welcome a:last-child small').textContent='Opening your notebook…';
  main.focus({preventScroll:true});
}
if(!window.startAccount)$('#gs-account').dataset.settings='';
let db,cloud,store=guest;
try{
  if(window.startAccount){
    cloud=await window.startAccount({guest,notebook,esc,read:()=>db,replace:value=>{db=value;render()}});
    if(!cloud)return;
    store=cloud.store;
  }
  window.localDocs.setOwner(store);
  db=cloud?.initial||notebook(JSON.parse(localStorage.getItem(store)??'{}'));
  document.documentElement.dataset.theme=localStorage.getItem(themeKey)||'light';
}catch{
  document.body.classList.remove('landing');
  main.innerHTML='<section class="tr-soon">Unable to read this notebook. Check browser storage and reopen Drifted.<br><a href="./">Back to welcome</a></section>';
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
const sections={today:'Today',tasks:'Tasks',notes:'Notes',notebooks:'Notebooks',calendar:'Calendar',money:'Finance',accounts:'Net worth',subs:'Subscriptions',assets:'Kept',referrals:'App savings',plate:'Plate',watch:'Watchlist',watched:'Watched',cinemas:'Cinemas',restaurants:'Restaurants',grocery:'Larder',apps:'Apps'};
$('#sections').innerHTML=Object.entries(sections).map(([id,label])=>`<a data-view="${id}" href="#/${id}">${label}</a>`).join('');
// The dock always switches sections. Local views stay in their section.
const sectionsNav=[
  ['travel/all','Travel','M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M3 9l4 1 1 4 4 1v3l-2 3M14 2l-2 5 3 1 1 3 5-2m0 7-4-1-3 3 1 3'],
  ['money','Finance','M20 8V4H5a2 2 0 0 0 0 4h16v13H5a2 2 0 0 1-2-2V6M21 12h-5a2.5 2.5 0 0 0 0 5h5M16 14.5h.2'],
  ['experiences','Experiences','M3 5h18v14H3zM7 5v14m10-14v14M3 10h4m10 0h4M3 14h4m10 0h4'],
  ['daily/lists','Daily','M6 3h13v18H5V3h1ZM3 7h4m-4 5h4m-4 5h4m3-6 2 2 4-5']
];
const travelViews=[['travel/all','Home'],['travel/trips','Trips'],['travel/friends','Friends']];
const financeViews=[['money','Ledger'],['accounts','Accounts'],['money/reserve','Savings'],['money/reserve/earned','Earned back']];
dock.innerHTML=sectionsNav.map(([path,label,d])=>`<a href="#/${path}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${label}</a>`).join('');
function updateBadge(){
  const n=window.voucherWallet.dueSoon(db,today());
  for(const tab of document.querySelectorAll('#mobileDock [href="#/daily/lists"],#sectionNav [href="#/vouchers"]')){
    tab.classList.toggle('due-soon',n>0);
    tab.ariaLabel=tab.textContent+(n?', '+n+' vouchers expiring within seven days':'');
  }
}
// Resume across local midnight without resetting a draft or an open date picker.
let lastDay=today(),dayTimer;
function checkDate(){
  const current=today();
  if(current!==lastDay){
    lastDay=current;
    updateBadge();
    main.querySelector('.dy')?.dispatchEvent(new Event('daychange'));
    main.querySelector('.vw')?.dispatchEvent(new Event('daychange'));
  }
  const midnight=new Date();
  midnight.setHours(24,0,0,0);
  clearTimeout(dayTimer);
  dayTimer=setTimeout(checkDate,midnight-Date.now()+100);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDate()});
checkDate();
function navigation(category,view,id){
  updateBadge();
  for(const el of dock.children){
    if(el.textContent===category)el.setAttribute('aria-current','page');
    else el.removeAttribute('aria-current');
  }
  const local=$('#sectionNav');
  // Signed-in listing actions and existing deep links keep the public navigation.
  if(view==='seats'){
    local.hidden=false;
    local.ariaLabel='Public';
    local.innerHTML='<a href="blog.html">Blog</a><a href="seats.html" aria-current="page">Spare Seats</a><a href="vouchers.html">Vouchers</a>';
    return;
  }
  if(category==='Daily'){
    local.hidden=false;
    local.ariaLabel='Daily views';
    local.innerHTML=[['daily/lists','Checklists'],['daily/reminders','Reminders'],['daily/notes','Notes'],['vouchers','Wallet']].map(([path,label])=>{
      const active=view==='daily'?path==='daily/'+id:path==='vouchers';
      return `<a href="#/${path}" ${active?'aria-current="page"':''}>${label}</a>`;
    }).join('');
    updateBadge();
    return;
  }
  const travel=view==='travel'&&['all','trips','friends','past','saved','ideas','journal'].includes(id);
  const cinema=category==='Experiences';
  const links=cinema?[['experiences','Cinema'],['restaurants','Dining'],['watch','Watchlist'],['eat','Places to eat']]:travel?travelViews:['money','accounts','finance'].includes(view)?financeViews:[];
  local.hidden=!links.length;
  local.ariaLabel=category+' views';
  const selected=cinema?(window.dining.route(view)?1:view==='experiences'?0:view==='eat'?3:2):travel?(id==='all'?0:id==='friends'?2:1):(view==='accounts'?1:id==='reserve'?2:0);
  local.innerHTML=links.map(([path,label],i)=>`<a href="#/${path}" ${i===selected?'aria-current="page"':''}>${label}</a>`).join('');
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
const inbox=window.createInbox({store,mast,main,esc,uid,today,cash,accOpts,addTxn,save,render,toast,read:()=>db});
const daily=window.daily.create({main,store,esc,uid,today,toast,save,read:()=>db,inbox});
let leaveVault,leaveSeats,leaveWatch;
function render(){
  leaveVault?.();leaveVault=null;
  leaveSeats?.();leaveSeats=null;
  window.closeMoneyBooks?.();
  leaveWatch?.();leaveWatch=null;
  daily.leave();
  let [,view='travel',id,tab]=location.hash.split('/');
  if(['tasks','notes','notebooks','grocery','daily'].includes(view)){
    if(view!=='daily')id=['notes','notebooks'].includes(view)?'notes':'lists';
    view='daily';
    if(!['notes','lists','reminders'].includes(id))id='lists';
  }
  inbox.leave();
  const diary=view==='experiences';
  const watch=['watch','watchlist','watched','eat'].includes(view);
  const vouchers=view==='vouchers'||view==='coupons';
  const finance=view==='money'||view==='accounts'||view==='finance';
  const board=view==='seats';
  const category=view==='daily'?'Daily':board?'Out & About':view==='notifications'?'Notifications':view==='vault'?'Vault':vouchers?'Daily':(diary||watch||window.dining.route(view))?'Experiences':finance?'Finance':view==='travel'?'Travel':'Life';
  $('.mast small').textContent=category;
  document.title='Gentle Summer · '+category;
  const landing=view==='travel'&&!id;
  document.body.classList.toggle('landing',landing);
  dock.hidden=landing||board;
  document.body.classList.toggle('public-board',board);
  document.body.classList.toggle('in-finance',finance);
  $('.mast a').href='#/'+(sectionsNav.find(([,label])=>label===category)?.[0]||'travel/all');
  $('.mast a').ariaLabel=category+' home';
  if(board||view==='travel'&&id==='all'){
    $('.mast a').href='#/travel';
    $('.mast a').ariaLabel='Gentle Summer home';
  }
  navigation(category,view,id);
  daily.sync();
  $('meta[name=theme-color]').content=landing?'#aaa8aa':getComputedStyle(document.body).backgroundColor;
  if(view==='daily'){
    daily.open(id,tab);
  }else if(view==='notifications'){
    inbox.open(id);
  }else if(view==='vault'){
    leaveVault=window.mountVault({main,store,db,cash,save,uid});
  }else if(vouchers){
    window.voucherWallet.mount({main,db,uid,esc,cash,today,save,toast,updateBadge},id);
  }else if(view==='seats'){
    document.title='Spare Seats · Gentle Summer';
    leaveSeats=window.mountSeats({main,esc,toast,api:cloud?.seats,city:id,listing:tab});
  }else if(window.dining.route(view)){
    document.title='Savour · Gentle Summer';
    window.dining.mount({main,db,uid,esc,cash,today,addTxn,applyTxn,removeTxn,accOpts,accById,save,render,toast},id,tab);
  }else if(watch){
    document.title=(view==='eat'?'Places to eat':'Watchlist')+' · Gentle Summer';
    leaveWatch=window.shortlists.mount({main,db,uid,esc,save,toast,today},view==='eat',view==='watched'?'watched':id);
  }else if(diary){
    window.mountExperiences({main,db,uid,esc,today,save,render,toast},id);
  }else if(finance){
    const snapshot=db;
    window.mountFinance({main,db,uid,esc,cash,today,addTxn,applyTxn,removeTxn,save,render,accOpts,accById,toast,openWishlist:tab==='wishlist',openEarned:tab==='earned',isCurrent:()=>snapshot===db},view,id);
  }else if(landing){
    welcome();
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
document.addEventListener('click',e=>{
  if(!e.target.closest('[data-settings]'))return;
  e.target.closest('dialog')?.close();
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
settings.querySelector('.space-link').onclick=()=>settings.close();
$('#closeMenu').onclick=()=>settings.close();
$('#exportBtn').onclick=async()=>{
  try{
    const copy=await travelPhotos.backup(db);
    const href=URL.createObjectURL(new Blob([JSON.stringify(copy)],{type:'application/json'}));
    Object.assign(document.createElement('a'),{href,download:`gentle-summer-${today()}.json`}).click();
    setTimeout(()=>URL.revokeObjectURL(href),30000);
    if(!window.summerAndroid)toast('Backup ready.');
  }catch{toast('Unable to read the backup. Check photo storage and retry.')}
};
$('#importInput').onchange=async e=>{
  const file=e.target.files[0];
  e.target.value='';
  if(!file||!await window.summerConfirm('Replace this notebook?', 'Importing '+file.name+' replaces your records and photos. Save your originals first. Local attachments and Vault are excluded.', 'Replace notebook'))return;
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
    localStorage.removeItem('gs.noteDraft.'+store);
    render();toast('Backup restored.');
  }catch{toast('Import failed. Check the backup file and available space.')}
};
addEventListener('hashchange',()=>{
  settings.close();$('#notice').textContent='';
  render();scrollTo(0,0);main.focus({preventScroll:true});
});
addEventListener('storage',event=>{
  if(cloud?.save||event.key!==store||!event.newValue)return;
  try{db=notebook(JSON.parse(event.newValue));render()}catch{toast('Unable to sync this tab.')}
});
render();
cloud?.ready?.();
// Only the tab that requested an update reloads. Other tabs may contain drafts.
function setupUpdates(){
  const button=$('#updateApp'),status=$('#updateStatus');
  const version=$('.app-version').textContent;
  if(window.summerAndroid){
    button.onclick=()=>status.textContent='Install the next signed APK to update Gentle Summer.';
    return;
  }
  const sw=navigator.serviceWorker;
  if(!sw){
    button.disabled=true;
    status.textContent='App updates are unavailable in this browser.';
    return;
  }
  const marker='gs.update.from';
  try{
    const previous=sessionStorage.getItem(marker);
    if(previous){
      sessionStorage.removeItem(marker);
      toast(previous===version?'Update incomplete. Try again in Settings.':'Updated to '+version);
    }
  }catch{}
  const register=()=>sw.register('./sw.js',{updateViaCache:'none'});
  function ready(){
    if(!button.disabled)status.textContent='Update ready. Tap Update app to restart.';
  }
  function watch(reg){
    if(reg.waiting)ready();
    function check(){
      const worker=reg.installing;
      worker?.addEventListener('statechange',()=>{
        if(worker.state==='installed'&&sw.controller)ready();
      });
    }
    check();
    reg.addEventListener('updatefound',check);
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden&&navigator.onLine)reg.update().catch(()=>{});
    });
    return reg;
  }
  const registration=register().then(watch).catch(()=>{toast('Offline setup unavailable. Reopen online to retry.')});
  // Follow both a background installation and a fresh manual check.
  function activate(worker,signal){
    return new Promise((resolve,reject)=>{
      function changed(){
        if(signal.aborted||worker.state==='redundant')return reject();
        if(worker.state==='installed')worker.postMessage('APPLY_UPDATE');
        if(worker.state==='activated')resolve();
      }
      worker.addEventListener('statechange',changed,{signal});
      signal.addEventListener('abort',()=>reject(),{once:true});
      changed();
    });
  }
  button.onclick=async()=>{
    const controller=new AbortController(),signal=controller.signal;
    const cancel=()=>controller.abort();
    const timeout=setTimeout(cancel,60000);
    settings.addEventListener('close',cancel,{once:true});
    button.disabled=true;
    status.textContent='Checking for updates…';
    async function update(){
      const reg=await registration||watch(await register());
      if(signal.aborted)return;
      if(!navigator.onLine&&!reg.waiting){
        status.textContent='You’re offline. Reconnect to check for updates.';
        return;
      }
      if(!reg.installing&&navigator.onLine){
        try{await reg.update()}catch(err){if(!reg.waiting)throw err}
      }
      if(signal.aborted)return;
      const worker=reg.installing||reg.waiting||reg.active;
      if(!worker)throw Error();
      if(worker.state!=='activated'){
        status.textContent='Installing update…';
        await activate(worker,signal);
      }
      // Read the version from the activated shell, including updates applied by another tab.
      const channel=new MessageChannel();
      signal.addEventListener('abort',()=>channel.port1.close(),{once:true});
      const current=await new Promise(resolve=>{
        channel.port1.onmessage=e=>resolve(e.data);
        worker.postMessage('APP_VERSION',[channel.port2]);
      });
      if(signal.aborted||!settings.open)return;
      if(current===version){
        status.textContent='You’re up to date.';
        return;
      }
      status.textContent='Restarting with '+current+'…';
      try{sessionStorage.setItem(marker,version)}catch{}
      location.reload();
    }
    try{
      await Promise.race([update(),new Promise((_,reject)=>signal.addEventListener('abort',reject,{once:true}))]);
    }catch{
      status.textContent=settings.open?'Couldn’t update. Check your connection and try again.':'';
    }finally{
      clearTimeout(timeout);
      settings.removeEventListener('close',cancel);
      cancel();
      button.disabled=false;
    }
  };
}
})();
