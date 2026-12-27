// Only encrypted envelopes enter this store. Never put the vault in the journal or photo backup.
(()=>{
'use strict';
const frameHTML=/* vault-frame */ null;
function storage(owner,write){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('gentle-summer.private',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('vaults');
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result;
      const tx=db.transaction('vaults',write?'readwrite':'readonly');
      const store=tx.objectStore('vaults'),read=store.get(owner);
      let result;
      read.onsuccess=()=>{
        result=read.result;
        if(!write)return;
        // An older tab must never overwrite a newer vault or passphrase.
        if(result?.revision!==write.previous){result=null;return}
        result={revision:crypto.randomUUID(),envelope:write.envelope};
        store.put(result,owner);
      };
      tx.oncomplete=()=>resolve(result);
      tx.onabort=()=>reject(tx.error);
      db.close();
    };
  });
}
window.mountVault=({main,store,db,cash,save,uid})=>{
  if(!frameHTML||top!==self||!isSecureContext||!crypto.subtle||!crypto.randomUUID){
    main.textContent='Vault requires the standalone site over HTTPS and a modern browser.';
    return;
  }
  let stopped=false,frame,port,timer,picking=false;
  const lifetime=new AbortController();
  const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:lifetime.signal});
  function destroy(){
    clearTimeout(timer);
    picking=false;
    port?.close();
    frame?.remove();
    frame=port=null;
  }
  function lock(){
    destroy();
    if(!stopped&&!document.hidden)open();
  }
  // Share only a lock signal between tabs, never an unlock token or vault contents.
  const locks=window.BroadcastChannel?new BroadcastChannel('gentle-summer.vault.'+store):null;
  if(locks)on(locks,'message',lock);
  on(document,'visibilitychange',()=>{
    // Android's system file picker can background the page during first-time restore.
    if(document.hidden){if(!picking)destroy()}
    else if(!frame)open();
  });
  on(window,'pagehide',destroy);
  on(window,'pageshow',()=>{if(!frame)open()});
  on(document.querySelector('.mast'),'click',lock);
  const accounts=()=>db.accounts.filter(a=>['bank','savings','card'].includes(a.type)).map(a=>({
    id:a.id,name:a.name,type:a.type,balance:cash(a.balance)
  }));
  // A new Finance record gets a neutral name. No private label, number or login crosses the boundary.
  function addAccount({type,balance,id}){
    if(!['bank','card'].includes(type)||!Number.isSafeInteger(Math.round(balance*100))||
       typeof balance!=='number'||id!==nextId||db.accounts.some(a=>a.id===id))return false;
    const now=Date.now(),before=db.accounts;
    const label=type==='card'?'Credit card':'Bank account';
    let n=1;
    while(before.some(a=>a.name===label+' '+n))n++;
    db.accounts=[...before,{id,type,name:label+' '+n,balance,principal:balance,created:now,
      spine:before.length%8,history:[{at:now,balance}]}];
    if(save()===false){db.accounts=before;return false}
    nextId=uid();
    return true;
  }
  let nextId=uid();
  async function open(){
    const el=frame=document.createElement('iframe');
    el.title='Private vault';
    el.className='vault-frame';
    // CSP blocks form destinations. No same-origin access, popups or top navigation.
    el.sandbox='allow-scripts allow-downloads allow-forms';
    el.referrerPolicy='no-referrer';
    const {port1,port2}=new MessageChannel();
    port=port1;
    let record;
    try{record=await storage(store)}
    catch{
      if(frame===el)main.textContent='Vault storage unavailable. Enable browser storage and reopen Vault.';
      return;
    }
    if(frame!==el)return;
    port1.onmessage=async({data})=>{
      if(frame!==el)return;
      if(data.action==='picker'&&!record){picking=data.open===true;return}
      if(data.action==='lock'){locks?.postMessage('lock');return lock()}
      if(data.action==='finance'){location.hash='#/accounts';return}
      if(data.action==='activity'){
        clearTimeout(timer);
        timer=setTimeout(lock,120000);
        return;
      }
      if(data.action!=='write')return;
      try{
        const result=await storage(store,{previous:record?.revision,envelope:data.envelope});
        if(!result)return port1.postMessage({error:'Vault changed in another tab. Lock and reopen before editing.'});
        if(!stopped&&record&&record.envelope.salt!==result.envelope.salt)locks?.postMessage('lock');
        record=result;
        const linked=!data.create||(frame===el&&addAccount(data.create));
        port1.postMessage({saved:true,linked,accounts:accounts(),nextId});
      }catch{
        port1.postMessage({error:'Could not save. Check available device storage.'});
      }
    };
    el.onload=()=>{
      if(frame!==el)return;
      el.onload=null;
      el.contentWindow.postMessage({envelope:record?.envelope,accounts:accounts(),nextId,
        theme:document.documentElement.dataset.theme,guest:store==='marginalia.v1'},'*',[port2]);
    };
    el.srcdoc=frameHTML;
    main.replaceChildren(el);
  }
  main.replaceChildren();
  if(!document.hidden)open();
  return ()=>{stopped=true;lifetime.abort();destroy()};
};
})();
