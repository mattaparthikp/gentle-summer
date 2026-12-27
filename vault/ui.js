// This script runs inside an opaque, network-disabled sandbox. Closing the frame ends the session.
'use strict';
window.addEventListener('message',function start(event){
  if(parent===self||event.source!==parent||!event.ports[0])return;
  window.removeEventListener('message',start);
  const port=event.ports[0],send=value=>port.postMessage(value);
  let {envelope,accounts,nextId,theme,guest}=event.data;
  let items,key,category='all',busy=false,lastActive=0;
  document.documentElement.dataset.theme=theme;
  document.documentElement.spellcheck=false;
  const $=s=>document.querySelector(s);
  const main=$('main'),sheet=$('dialog'),notice=$('#notice');
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const types={login:'Login',card:'Credit card',bank:'Bank account',note:'Secure note'};
  const names={login:'Logins',card:'Cards',bank:'Banks',note:'Notes'};
  const paths={
    login:'M10 14a6 6 0 1 1 3 3l-5 5H3v-5zM16 8h.1',
    bank:'M2 9l10-6 10 6H2zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20',
    card:'M2 5h20v14H2zM2 10h20M6 15h4',
    note:'M5 3h14v13l-5 5H5zM14 21v-5h5M9 8h6m-6 4h4',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',
    eye:'M2 12Q12-3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
    hide:'M3 3l18 18M6 7l-4 5q6 8 13 6M10 5q6-2 12 7l-3 4',
    copy:'M9 9h11v12H9zM5 15H3V3h12v2',
    close:'M5 5l14 14M5 19L19 5',next:'M9 5l7 7-7 7',
    find:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
    plus:'M4 12h16M12 4v16',more:'M4 12h1m6 0h1m6 0h1',
    upload:'M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5',
    file:'M5 3h9l5 5v13H5zM14 3v6h5M8 14l3 3 5-5',
    download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    favorite:'M12 3l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z'
  };
  const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[id]}"/></svg>`;
  const action=(id,label)=>`<button type="button" data-act="${id}" aria-label="${label}">${icon(id)}</button>`;
  const enc=new TextEncoder();
  const domain=enc.encode('gentle-summer/vault/v1');
  const random=n=>crypto.getRandomValues(new Uint8Array(n));
  function encode(bytes){
    let text='';
    for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(text);
  }
  const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  async function derive(pass,salt){
    const raw=enc.encode(pass);
    const material=await crypto.subtle.importKey('raw',raw,'PBKDF2',false,['deriveKey']);
    raw.fill(0);
    return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},material,
      {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function read(pass,source){
    if(source.version!==1||typeof source.body!=='string'||source.body.length>8000000)throw Error();
    const salt=decode(source.salt),iv=decode(source.iv);
    if(salt.length!==16||iv.length!==12)throw Error();
    const secret=await derive(pass,salt);
    const raw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:domain},secret,decode(source.body)));
    const data=JSON.parse(new TextDecoder().decode(raw));
    raw.fill(0);
    if(!Array.isArray(data)||data.some(x=>!Object.hasOwn(types,x.type)||typeof x.title!=='string'||
      Object.values(x).some(v=>typeof v!=='string'&&typeof v!=='boolean')))throw Error();
    return {data,secret};
  }
  let resolveWrite;
  port.onmessage=({data})=>resolveWrite?.(data);
  async function persist(data,secret=key,salt=decode(envelope.salt),create){
    const iv=random(12),raw=enc.encode(JSON.stringify(data));
    if(raw.length>5900000)return error('Vault is full. Shorten a note or remove an item.');
    const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:domain},secret,raw);
    raw.fill(0);
    const next={version:1,salt:encode(salt),iv:encode(iv),body:encode(new Uint8Array(body))};
    const reply=await new Promise(resolve=>{
      resolveWrite=resolve;
      send({action:'write',envelope:next,create});
    });
    resolveWrite=null;
    if(!reply.saved)return error(reply.error);
    envelope=next;accounts=reply.accounts;nextId=reply.nextId;
    key=secret;items=data;
    if(!reply.linked)setTimeout(()=>notify('Saved privately. Edit to reconnect Finance.'),0);
    return true;
  }
  function activity(){
    if(Date.now()-lastActive<1000)return;
    lastActive=Date.now();
    send({action:'activity'});
  }
  for(const name of ['pointerdown','keydown','input','scroll'])document.addEventListener(name,activity,{capture:true,passive:true});
  function notify(msg){
    const el=sheet.open?sheet.querySelector('output'):notice;
    el.textContent=msg;clearTimeout(el.timer);
    el.timer=setTimeout(()=>el.textContent='',5000);
  }
  function error(msg){
    const el=(sheet.open?sheet:main).querySelector('[role=alert]');
    el.textContent=msg;
    el.scrollIntoView({block:'nearest'});
    return false;
  }
  function submit(form,fn){
    form.noValidate=true;
    form.addEventListener('input',()=>{form.querySelector('[role=alert]').textContent=''});
    form.onsubmit=async e=>{
      e.preventDefault();
      if(busy)return;
      const invalid=form.querySelector(':invalid:is(input,textarea)');
      if(invalid){
        invalid.focus();
        return error(invalid.validity.valueMissing?'Fill in the highlighted field.':'Enter a valid amount with up to two decimal places.');
      }
      busy=true;
      form.setAttribute('aria-busy','true');
      form.querySelector('[role=alert]').textContent='';
      try{await fn(form.elements)}
      catch{error('Unable to complete this action. Check your details and try again.')}
      finally{busy=false;form.removeAttribute('aria-busy')}
    };
  }
  function close(){sheet.close();sheet.replaceChildren()}
  sheet.oncancel=e=>{e.preventDefault();if(!busy)close()};
  const alert='<p role="alert"></p>';
  function modal(title,body,save){
    sheet.innerHTML=`<header><h2 id="heading">${title}</h2>${action('close','Close')}</header>
      <form autocomplete="off">${body}${alert}<output aria-live="polite"></output>
      ${save?`<footer><button class="primary" type="submit">${save}</button></footer>`:''}</form>`;
    $('[data-act=close]').onclick=()=>{if(!busy)close()};
    if(!sheet.open)sheet.showModal();
    sheet.scrollTop=0;
    return $('dialog form');
  }
  function field(name,label,mode='text',extra=''){
    const secret=mode==='password';
    return `<label>${label}<span class="field"><input name="${name}" type="${mode}" autocomplete="${secret?'new-password':'off'}" maxlength="${secret?512:150}" spellcheck="false" autocapitalize="off" ${extra}>
      ${secret?action('eye','Show '+label):''}</span></label>`;
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-act=eye]');
    if(!b)return;
    e.preventDefault();
    const input=b.previousElementSibling;
    input.type=input.type==='password'?'text':'password';
    clearTimeout(b.hideTimer);
    if(input.type==='text')b.hideTimer=setTimeout(()=>{if(b.isConnected&&input.type==='text')b.click()},15000);
    const hidden=input.type==='password';
    b.innerHTML=icon(hidden?'eye':'hide');
    b.ariaLabel=(hidden?'Show ':'Hide ')+b.closest('label').firstChild.textContent;
  });
  // One small landscape, shared by setup, restore and the unlocked collection.
  const art=`<svg class="art" viewBox="0 0 204 142" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" fill="none">
    <circle cx="121" cy="72" r="52" fill="#ee9057"/>
    <g stroke="#ffdfa9" stroke-linecap="round" stroke-width="1.4">
      <path d="M62 59h25m-9 4h17m51 17h34m-23 4h14M96 32h17m-10 4h5"/>
    </g>
    <g stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
      <path d="M36 104Q76 76 124 96T210 78V146H36" fill="var(--hill)" stroke-width="1.2"/>
      <path d="M0 132C61 128 101 95 205 107V145H0" fill="var(--sand)" stroke-width="1.3"/>
      <path d="M0 142Q55 126 127 136Q163 140 209 115v30H0" fill="var(--hill)" stroke-width="1.2"/>
      <path d="M81 130q32-12 66-11m-5-4q27-4 64 0m-96 15q21-6 40-6m-78-25q19-3 38 1" opacity=".48"/>
      <path d="M165 111V82m11 27V70m10 42V88"/>
      <path fill="currentColor" d="M165 77q-10 29 0 27t0-27m11-17q-12 46 0 42t0-42m10 21q-8 28 0 24t0-24"/>
      <path stroke-width="1.6" d="M37 37q6-1 10 4 2-6 8-7m1-10q5 0 7 3 2-5 7-6"/>
    </g>
    <g transform="rotate(-37 94 77)" stroke="#34291f" stroke-linejoin="round">
      <path fill="#503e2e" d="M34 74h80v9H64v11h-9v-6h-6v9H37V84h-3z"/>
      <path fill="#f4be68" stroke-width="1.6" d="M33 71h82v9H62v11h-8v-6h-7v9H36V80h-3z"/>
      <path d="M37 74h70" stroke="#fff0bf" stroke-width="2"/>
      <circle cx="136" cy="78" r="26" fill="#503e2e"/>
      <circle cx="136" cy="75" r="26" fill="#f5bd68" stroke-width="1.7"/>
      <circle cx="136" cy="75" r="21" stroke="#845831"/>
      <circle cx="136" cy="75" r="15" fill="#49382a" stroke-width="1.5"/>
      <circle cx="136" cy="77" r="13" fill="#ee9057"/>
      <path d="M119 60q16-14 32 0" stroke="#fff3c8" stroke-width="2" stroke-linecap="round"/>
      <rect x="104" y="67" width="10" height="17" rx="2" fill="#f7cb7d" stroke-width="1.5"/>
      <path d="M108 68v15M41 80h20"/>
    </g>
    <path d="M87 48l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM162 21l1.5 5 5 1.5-5 1.5-1.5 5-1.5-5-5-1.5 5-1.5z" fill="var(--shine)"/>
  </svg>`;
  function hero(title,subtitle,buttons=''){
    return `<section class="hero">${art}<div><small>${icon('lock')} ${guest?'Guest · This browser':'Private · This browser'}</small><h1>${title}</h1><p>${subtitle}</p>${buttons}</div></section>`;
  }
  const newPass=()=>field('pass','New passphrase','password','required')+
    '<p>Use at least 16 characters. Choose several unrelated words that you don’t use elsewhere.</p>'+
    field('again','Confirm passphrase','password','required');
  function validPass(f){
    if(f.pass.value.trim().length<16||new Set(f.pass.value).size<6)return error('Choose a longer, more varied passphrase.');
    return f.pass.value===f.again.value||error('The passphrases differ.');
  }
  function gate(restore=false){
    const locked=!!envelope;
    main.innerHTML=hero('Private vault',locked?'Locked on this device.':'A key only you hold.')+
      `<form class="gate" autocomplete="off"><h2>${restore?'Restore a backup':locked?'Unlock vault':'Create your vault'}</h2>
      ${restore?`<label class="backup">Encrypted backup
        <span class="file-box"><i>${icon('upload')}</i>
          <span class="file-info" aria-live="polite"><b>Choose a backup</b><small>Gentle Summer vault · JSON</small></span>
          <strong>Browse</strong>
          <input type="file" name="backup" aria-label="Choose encrypted backup" required accept=".json,application/json">
        </span></label>`:''}
      ${locked||restore?field('pass',restore?'Backup passphrase':'Passphrase','password','required'):newPass()}
      ${!locked&&!restore?'<p class="callout">There’s no passphrase reset. Keep a separate encrypted backup before clearing site data.</p>':''}
      ${alert}<button class="primary" type="submit">${restore?'Restore vault':locked?'Unlock':'Create vault'}</button></form>
      ${!locked?`<button class="text" id="restore">${restore?'Back to setup':'Restore encrypted backup'}</button>`:''}
      <p class="foot">Only in this browser. ${guest?'Guest vaults stay separate after sign-in.':'Vault items are excluded from Google sync.'} Locks on exit or after 2 minutes idle.</p>`;
    if(!locked){
      // Keep only the file picker alive in the background, never the passphrase or decrypted data.
      send({action:'picker',open:restore});
      if(restore){
        const f=$('.gate').elements;
        const box=$('.file-box');
        function selection(){
          const file=f.backup.files[0];
          f.pass.disabled=!file;
          $('.gate [type=submit]').disabled=!file;
          $('.gate [data-act=eye]').disabled=!file;
          box.classList.toggle('selected',!!file);
          box.querySelector('i').innerHTML=icon(file?'file':'upload');
          box.querySelector('b').textContent=file?file.name:'Choose a backup';
          box.querySelector('small').textContent=file?Math.ceil(file.size/1024)+' KB · On this device':'Gentle Summer vault · JSON';
          box.querySelector('strong').textContent=file?'Change':'Browse';
          if(file)send({action:'picker',open:false});
        }
        selection();
        f.backup.onchange=()=>{
          $('.gate [role=alert]').textContent='';
          selection();
        };
        f.backup.oncancel=selection;
        // Some WebViews don't dispatch cancel when reselecting the same file.
        f.pass.onfocus=()=>send({action:'picker',open:false});
        f.backup.onclick=()=>{
          f.pass.value='';
          if(f.pass.type==='text')$('.gate [data-act=eye]').click();
          send({action:'picker',open:true});
        };
      }
    }
    if(!locked)$('#restore').onclick=()=>{if(!busy)gate(!restore)};
    submit($('.gate'),async f=>{
      if(locked||restore){
        let result,source=envelope;
        try{
          if(restore){
            const file=f.backup.files[0];
            if(!file||file.size>8100000)throw Error();
            source=JSON.parse(await file.text());
          }
          result=await read(f.pass.value,source);
        }catch{f.pass.value='';return error('Couldn’t unlock. Check the passphrase and vault data.')}
        if(restore){
          if(!await persist(result.data,result.secret,decode(source.salt)))return;
        }else{key=result.secret;items=result.data}
      }else{
        if(!validPass(f))return;
        const salt=random(16);
        if(!await persist([],await derive(f.pass.value,salt),salt))return;
      }
      activity();home();
    });
  }
  const financial=item=>item.type==='bank'||item.type==='card';
  const matches=(item,a)=>a.type===item.type||item.type==='bank'&&a.type==='savings';
  const account=item=>accounts.find(a=>a.id===item.link&&matches(item,a));
  const mask=number=>'•••• '+number.slice(-4);
  const fields={
    login:{user:'Username or email',password:'Password',site:'Website or app',notes:'Notes'},
    card:{number:'Card number',holder:'Name on card',expiry:'Expiry (MM/YY)'},
    bank:{number:'Account number',holder:'Account holder',routing:'IFSC or routing code'},
    note:{notes:'Note'}
  };
  function home(){
    main.innerHTML=hero('Private vault',items.length+' encrypted item'+(items.length===1?'':'s'),
      `<button class="add">${icon('plus')} Add item</button>`)+
      `<div class="tools"><label>${icon('find')}<input type="search" placeholder="Find by name" aria-label="Find by name" autocomplete="off" spellcheck="false"><button id="clear" aria-label="Clear search" hidden>${icon('close')}</button></label>
        <button id="lock">${icon('lock')} Lock</button>${action('more','Vault settings')}</div>
      <nav>${Object.entries({all:'All',...names}).map(([id,label])=>`<button data-filter="${id}">${label}</button>`).join('')}</nav>
      <div id="list"></div><button id="backup" class="text">${icon('download')} Save encrypted backup</button>
      <p class="foot">Locks when you leave or after 2 minutes idle. Keep your backup current.</p>`;
    $('.add').onclick=()=>category==='all'?choose():edit({type:category});
    $('#lock').onclick=()=>send({action:'lock'});
    $('[data-act=more]').onclick=options;
    $('#backup').onclick=download;
    $('nav').onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      category=b.dataset.filter;
      list();
    };
    const search=$('input[type=search]');
    search.oninput=list;
    $('#clear').onclick=e=>{e.preventDefault();search.value='';search.focus();list()};
    list();
  }
  function list(){
    const q=$('input[type=search]').value.trim().toLowerCase();
    $('#clear').hidden=!$('input[type=search]').value;
    document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===category));
    const visible=items.filter(x=>(category==='all'||category===x.type)&&x.title.toLowerCase().includes(q))
      .sort((a,b)=>Number(!!b.star)-Number(!!a.star)||a.title.localeCompare(b.title));
    const row=x=>{
      const a=account(x);
      return `<button class="row" data-index="${items.indexOf(x)}"><i>${icon(x.type)}</i>
        <span><b>${esc(x.title)}</b><small>${types[x.type]}${x.number?' · '+esc(mask(x.number)):''}</small></span>
        ${a?`<strong>${esc(a.balance)}<small>${a.type==='card'?'Outstanding':'Balance'}</small></strong>`:x.link?'<small>Reconnect</small>':''}
        ${icon('next')}</button>`;
    };
    const group=(title,rows)=>rows.length?`<h3>${title}</h3><section class="group">${rows.map(row).join('')}</section>`:'';
    $('#list').innerHTML=group('Favourites',visible.filter(x=>x.star))+group('Saved items',visible.filter(x=>!x.star))||
      (q?'<p class="empty">No matching items.</p>':`<button class="empty" id="first">${icon('plus')} ${category==='all'?'Save your first item':'Add '+types[category].toLowerCase()}</button>`);
    if($('#first'))$('#first').onclick=()=>$('.add').click();
    for(const b of document.querySelectorAll('[data-index]'))b.onclick=()=>detail(items[b.dataset.index]);
  }
  function choose(){
    modal('Add to vault',Object.entries(types).map(([type,label])=>
      `<button type="button" class="row" data-type="${type}"><i>${icon(type)}</i><span><b>${label}</b>
      <small>${{login:'Apps, sites and browser accounts',bank:'Account number and routing details',card:'Cardholder, number and expiry',note:'A private piece of text'}[type]}</small></span>${icon('next')}</button>`).join(''));
    for(const b of sheet.querySelectorAll('[data-type]'))b.onclick=()=>edit({type:b.dataset.type});
  }
  function financeFields(item){
    const card=item.type==='card';
    const choices=accounts.filter(a=>matches(item,a));
    return `<fieldset><legend>Finance</legend>
      <label class="check"><input type="checkbox" name="mine" ${item.link?'checked':''}> This is mine · link to Finance</label>
      <div id="links" ${item.link?'':'hidden'}>
        ${item.link&&!account(item)?'<p>Account unavailable. Choose a new link or uncheck to keep private.</p>':''}
        ${choices.map((a,i)=>`<label class="choice"><input type="radio" name="account" value="${i}" ${a.id===item.link?'checked':''}>
        <span>${esc(a.name)}</span><b>${esc(a.balance)}</b></label>`).join('')}
        <label class="choice"><input type="radio" name="account" value="new"> Create a new ${card?'credit card':'bank account'}</label>
        <div id="newAccount" hidden>${field('amount',card?'Amount owed':'Opening balance','number','step="0.01" inputmode="decimal" required')}
        <p>Finance will save a generic name, type and amount. Rename it in Accounts.</p></div>
        <p>Balances come from your Finance ledger. No bank connection. Your private fields stay here.</p>
      </div></fieldset>`;
  }
  function edit(item){
    const old=items.includes(item),type=item.type;
    const form=modal((old?'Edit ':'Add ')+types[type].toLowerCase(),
      field('title','Name','text','required placeholder="'+({bank:'Salary account',card:'Everyday card',login:'App or site',note:'Note title'}[type])+'"')+
      Object.entries(fields[type]).map(([key,label])=>{
        if(key==='notes')return `<label>${label}<textarea name="notes" rows="${type==='note'?6:3}" maxlength="10000" spellcheck="false" ${type==='note'?'required':''}></textarea></label>`;
        if(key==='password')return field(key,label,'password','required')+'<button type="button" class="text" id="generate">Generate password</button>';
        if(key==='number')return field(key,label,'password','required '+(type==='card'?'inputmode="numeric"':''));
        if(key==='expiry')return field(key,label,'text','placeholder="MM/YY"');
        return field(key,label);
      }).join('')+
      (type==='card'?'<p>Leave out security codes and PINs.</p>':'')+
      (financial(item)?financeFields(item):'')+
      '<label class="check"><input type="checkbox" name="star"> Add to favourites</label>',
      old?'Save changes':'Save to vault');
    const f=form.elements;
    for(const k of ['title',...Object.keys(fields[type])])f[k].value=item[k]||'';
    f.star.checked=!!item.star;
    if(f.password)$('#generate').onclick=()=>{
      if(f.password.value&&!$('#generate').dataset.confirm){
        $('#generate').dataset.confirm='yes';
        $('#generate').textContent='Replace this password? Tap to confirm';
        return;
      }
      delete $('#generate').dataset.confirm;
      $('#generate').textContent='Generate password';
      const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
      f.password.value=Array.from(random(24),n=>alphabet[n&63]).join('');
      notify('Generated a 24-character password. Save to keep it.');
    };
    if(financial(item)){
      form.onchange=()=>{
        $('#links').hidden=!f.mine.checked;
        $('#newAccount').hidden=f.amount.disabled=!f.mine.checked||!form.querySelector('[value=new]:checked');
      };
      form.onchange();
    }
    submit(form,async()=>{
      const title=f.title.value.trim();
      if(!title)return error('Enter a name.');
      const next={type,title,star:f.star.checked};
      for(const k of Object.keys(fields[type]))next[k]=f[k].value;
      if(type==='note'&&!next.notes.trim())return error('Enter a note.');
      if(financial(next)){
        next.number=next.number.replace(/[ -]/g,'');
        if(type==='card'){
          if(!/^\d{12,19}$/.test(next.number))return error('Enter a card number with 12 to 19 digits.');
          if(next.expiry&&!/^(0[1-9]|1[0-2])\/\d\d$/.test(next.expiry))return error('Use MM/YY for expiry.');
        }else if(!/^[a-zA-Z0-9]{4,34}$/.test(next.number))return error('Check the account number.');
      }
      let create;
      if(f.mine?.checked){
        const selected=form.querySelector('input[name=account]:checked')?.value;
        if(!selected)return error('Choose a Finance account or create one.');
        if(selected==='new'){
          const balance=Number(f.amount.value);
          if(!Number.isSafeInteger(Math.round(balance*100)))return error('Enter a valid balance.');
          next.link=nextId;
          create={id:nextId,type,balance};
        }else next.link=accounts.filter(a=>matches(item,a))[selected].id;
      }
      const updated=old?items.map(x=>x===item?next:x):[next,...items];
      if(await persist(updated,key,decode(envelope.salt),create)){close();home()}
    });
  }
  function copy(value){
    // A deliberate user action only. No clipboard reads, polling or silent overwrites.
    const field=document.createElement('textarea');
    field.className='copy-source';field.readOnly=true;field.value=value;sheet.append(field);
    field.focus();field.select();
    let copied=false;
    try{copied=document.execCommand('copy')}catch{}
    field.remove();
    notify(copied?'Copied. Clear your clipboard after use.':'Copy unavailable. Reveal and select the value.');
  }
  function detail(item){
    const a=account(item);
    const values=Object.entries(fields[item.type]).filter(([k])=>item[k]);
    modal(esc(item.title),`<div class="kind">${icon(item.type)} ${types[item.type]}</div>
      ${values.map(([key,label],i)=>`<div class="value"><div><small>${label}</small><span>${key==='number'?esc(mask(item.number)):'••••••••'}</span></div>
        <button type="button" data-view="${i}" aria-label="Reveal ${label}">${icon('eye')}</button>
        <button type="button" data-copy="${i}" aria-label="Copy ${label}">${icon('copy')}</button></div>`).join('')}
      ${a?`<button class="row linked" type="button"><i>${icon(a.type==='card'?'card':'bank')}</i><span>${esc(a.name)}<small>Open Finance · locks vault</small></span><b>${esc(a.balance)}</b>${icon('next')}</button>`:''}
      <p>Revealed values hide after 15 seconds. Copied values may stay in clipboard history.</p>
      <div class="buttons"><button type="button" id="remove">Delete</button><button type="button" class="primary" id="edit">Edit details</button></div>`);
    sheet.querySelector('form').onsubmit=e=>e.preventDefault();
    if(a)$('.linked').onclick=()=>send({action:'finance'});
    for(const b of sheet.querySelectorAll('[data-view]')){
      const [key,label]=values[b.dataset.view],span=b.parentNode.querySelector('span'),masked=span.textContent;
      let timer,visible=false;
      function toggle(){
        visible=!visible;
        span.textContent=visible?item[key]:masked;
        b.innerHTML=icon(visible?'hide':'eye');
        b.ariaLabel=(visible?'Hide ':'Reveal ')+label;
        clearTimeout(timer);
        if(visible)timer=setTimeout(toggle,15000);
      }
      b.onclick=toggle;
    }
    for(const b of sheet.querySelectorAll('[data-copy]'))b.onclick=()=>copy(item[values[b.dataset.copy][0]]);
    $('#edit').onclick=()=>edit(item);
    $('#remove').onclick=()=>{
      const form=modal('Delete item?',`<p>Remove ${esc(item.title)} permanently from this vault? Finance accounts and exported backups stay unchanged.</p>`,'Delete item');
      submit(form,async()=>{if(await persist(items.filter(x=>x!==item))){close();home()}});
    };
  }
  function download(){
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(envelope)],{type:'application/json'}));
    link.download='gentle-summer-vault-'+new Date().toISOString().slice(0,10)+'.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    notify('Keep the encrypted file and passphrase separately.');
  }
  function options(){
    const form=modal('Vault settings',`<p>Stored in this browser for ${guest?'this guest profile':'this account'}. Clearing site data removes it. Restore a backup on a device without a vault.</p>
      <button class="text" id="export" type="button">${icon('download')} Save encrypted backup</button>
      <h3>Change passphrase</h3>${field('old','Current passphrase','password','required')}${newPass()}
      <p>Previous backups still need your old passphrase.</p>`,'Change passphrase');
    $('#export').onclick=download;
    submit(form,async f=>{
      if(!validPass(f))return;
      if(f.pass.value===f.old.value)return error('Choose a different passphrase.');
      try{await read(f.old.value,envelope)}catch{return error('Current passphrase did not match.')}
      const salt=random(16);
      if(await persist(items,await derive(f.pass.value,salt),salt)){
        close();notify('Passphrase changed. Save a new backup.');
      }
    });
  }
  gate();
});
