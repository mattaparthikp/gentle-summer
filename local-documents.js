// File bodies and names never enter the notebook, photo store, form data or sync queue.
// The notebook only knows random IDs. IndexedDB keys are scoped to the current account.
window.localDocs=(()=>{
'use strict';
let owner;
const ids=record=>record?.localDocIds||[];
const clip='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m8 13 7-7a2.2 2.2 0 0 1 3 3l-9 9a4 4 0 0 1-6-6l10-10m-8 18a6 6 0 0 0 8 0l9-9"/></svg>';
function transaction(mode,op){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('gentle-summer.local-documents',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('files');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      let tx;
      try{
        tx=db.transaction('files',mode);
        tx.onabort=()=>reject(tx.error);
        const result=op(tx.objectStore('files'));
        tx.oncomplete=()=>resolve(result?.result);
      }catch(e){tx?.abort();reject(e)}
      finally{db.close()}
    };
  });
}
async function moveGuest(data,guest,account){
  const keys=[...data.trips,...data.plans,...data.txns].flatMap(ids);
  if(!keys.length)return;
  await transaction('readwrite',store=>{
    for(const id of keys){
      const read=store.get([guest,id]);
      read.onsuccess=()=>{
        if(!read.result)return;
        store.put(read.result,[account,id]);
        store.delete([guest,id]);
      };
    }
  });
}
async function remove(keys){
  if(!keys.length)return;
  await transaction('readwrite',store=>{for(const id of keys)store.delete([owner,id])});
}
async function fileRecord(file){
  if(!file.size||file.size>20*1024*1024)throw Error('Choose a nonempty file up to 20 MB.');
  const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const signature=String.fromCharCode(...bytes);
  const type=signature.startsWith('%PDF-')?'application/pdf':
    signature.startsWith('\x89PNG\r\n\x1a\n')?'image/png':
    signature.startsWith('\xff\xd8\xff')?'image/jpeg':
    signature.startsWith('RIFF')&&signature.slice(8)==='WEBP'?'image/webp':'';
  if(!type)throw Error('Choose a PDF, JPEG, PNG or WebP file.');
  // Snapshot the file so the original can be moved after saving.
  return {name:file.name,blob:new Blob([await file.arrayBuffer()],{type})};
}
function preview(record){
  const {blob,name}=record;
  const dlg=document.createElement('dialog');
  dlg.className='tr-sheet doc-view';
  dlg.setAttribute('aria-label','Document preview');
  dlg.innerHTML=`<header><h2></h2><button aria-label="Close"></button></header>
    <div class="doc-stage"><p role="status">Opening…</p></div>
    <footer><button aria-label="Previous page" disabled>←</button><span aria-live="polite"></span>
    <button aria-label="Next page" disabled>→</button><button class="doc-zoom" aria-pressed="false" disabled>Zoom</button><a>Save a copy</a></footer>`;
  const url=URL.createObjectURL(blob);
  const stage=dlg.querySelector('.doc-stage'),notice=stage.querySelector('p');
  const [close,prev,next]=dlg.querySelectorAll('button');
  const counter=dlg.querySelector('span'),zoom=dlg.querySelector('.doc-zoom');
  zoom.onclick=()=>{
    const enlarged=stage.classList.toggle('enlarged');
    zoom.setAttribute('aria-pressed',String(enlarged));
    zoom.textContent=enlarged?'Fit':'Zoom';
    stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;
  };
  dlg.querySelector('h2').textContent=name;
  Object.assign(dlg.querySelector('a'),{href:url,download:name});
  let task;
  const dismiss=()=>dlg.close();
  close.onclick=dismiss;
  addEventListener('hashchange',dismiss);
  dlg.onclose=()=>{
    removeEventListener('hashchange',dismiss);
    task?.destroy().catch(()=>{});
    URL.revokeObjectURL(url);dlg.remove();
  };
  document.body.append(dlg);
  dlg.showModal();
  const fail=()=>{zoom.disabled=true;notice.textContent='Preview unavailable. Save a copy to open in your device’s viewer.';stage.replaceChildren(notice)};
  if(blob.type!=='application/pdf'){
    prev.hidden=next.hidden=true;
    const image=new Image();
    image.onload=()=>{zoom.disabled=false};
    image.alt=name;image.onerror=fail;image.src=url;
    stage.replaceChildren(image);
    return;
  }
  async function load(){
    const pdf=await import('./pdf-reader.js');
    pdf.GlobalWorkerOptions.workerSrc=new URL('pdf-worker.js',document.baseURI).href;
    const data=new Uint8Array(await blob.arrayBuffer());
    if(!dlg.open)return;
    task=pdf.getDocument({data,useWorkerFetch:false,useWasm:false,enableXfa:false,isEvalSupported:false});
    const doc=await task.promise;
    let current=1;
    async function show(pageNo){
      prev.disabled=next.disabled=true;
      try{
        const page=await doc.getPage(pageNo);
        const base=page.getViewport({scale:1});
        const scale=Math.min(1600/base.width,Math.sqrt(5000000/(base.width*base.height)));
        const viewport=page.getViewport({scale});
        const canvas=document.createElement('canvas');
        canvas.width=viewport.width;canvas.height=viewport.height;
        await page.render({canvas,viewport,annotationMode:pdf.AnnotationMode.ENABLE}).promise;
        page.cleanup();
        canvas.setAttribute('aria-label','Page '+pageNo);
        stage.replaceChildren(canvas);stage.scrollTop=0;zoom.disabled=false;
        current=pageNo;
        counter.textContent=current+' / '+doc.numPages;
      }catch{fail()}
      prev.disabled=current===1;next.disabled=current===doc.numPages;
    }
    prev.onclick=()=>show(current-1);
    next.onclick=()=>show(current+1);
    await show(1);
  }
  load().catch(fail);
}
function bind(box,record,{readOnly=false}={}){
  const existing=ids(record);
  const order=existing.slice(),files=new Map(),pending=new Map();
  const dialog=box.closest('dialog');
  box.classList.add('local-docs');
  box.innerHTML=readOnly?'<div class="doc-list"></div>':`
    <label class="doc-add">${clip} Attach ticket or receipt
      <input type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp" aria-label="Attach ticket or receipt">
    </label>
    <small>PDF, JPG, PNG or WebP · 20 MB each. Saved only in this browser. Keep the originals. Clearing site data removes these copies.</small>
    <div class="doc-list"></div><small role="status"></small>`;
  const list=box.querySelector('.doc-list'),picker=box.querySelector('input'),status=box.querySelector('[role=status]');
  let busy=false;
  function draw(){
    list.replaceChildren();
    for(const id of order){
      const file=pending.get(id)||files.get(id);
      const row=document.createElement('div');
      if(!file){
        const msg=document.createElement('small');
        msg.textContent=!files.has(id)?'Checking this browser…':files.get(id)===null?
          'Local storage unavailable. Check your browser settings.':
          'File unavailable here. Tickets and receipts stay in the browser where you attached them. Open the original device to view this file.';
        row.append(msg);
      }else{
        const open=document.createElement('button');
        open.type='button';open.className='doc-open';
        open.innerHTML='<b></b><span></span>';
        open.firstChild.textContent=file.blob.type.split('/')[1].toUpperCase();
        open.lastChild.textContent=file.name;
        open.onclick=()=>preview(file);
        row.append(open);
        if(!readOnly){
          const drop=document.createElement('button');
          drop.type='button';drop.textContent='Remove';
          drop.setAttribute('aria-label','Remove '+file.name);
          drop.onclick=()=>{
            order.splice(order.indexOf(id),1);pending.delete(id);draw();
            status.textContent='Save to apply changes.';
          };
          row.append(drop);
        }
      }
      list.append(row);
    }
  }
  draw();
  for(const id of existing){
    transaction('readonly',store=>store.get([owner,id])).catch(()=>null).then(file=>{
      files.set(id,file);draw();
    });
  }
  if(readOnly)return;
  picker.onchange=async()=>{
    const chosen=[...picker.files];
    picker.value='';
    if(!chosen.length||busy)return;
    busy=true;picker.disabled=true;
    status.textContent='Preparing local files…';
    try{
      for(const file of chosen){
        const item=await fileRecord(file);
        if(!box.isConnected||!dialog.open)return;
        const id=crypto.randomUUID();
        order.push(id);pending.set(id,item);
      }
      status.textContent='Save to keep these files on this device.';
    }catch(e){status.textContent=e.message||'Unable to read file.'}
    finally{busy=false;picker.disabled=false;draw()}
  };
  // Write new blobs first, then commit the notebook. Only remove replaced files after success.
  return async function save(next,commit){
    if(busy){status.textContent='Please wait for the files to finish.';return false}
    if(order.length)next.localDocIds=order.slice();else delete next.localDocIds;
    const removed=existing.filter(id=>!order.includes(id));
    if(!pending.size&&!removed.length)return commit();
    busy=true;dialog.inert=true;
    let written=false,ok=false;
    try{
      if(pending.size){
        await transaction('readwrite',store=>{for(const [id,item] of pending)store.add(item,[owner,id])});
        written=true;
      }
      if(!box.isConnected||!dialog.open)return false;
      ok=commit();
      if(ok)remove(removed).catch(()=>{});
      return ok;
    }catch{
      status.textContent='Unable to save. Check free space and browser storage permissions.';
      return false;
    }finally{
      if(written&&!ok)remove([...pending.keys()]).catch(()=>{});
      busy=false;dialog.inert=false;
    }
  };
}
return {bind,clip,ids,remove,moveGuest,setOwner:value=>{owner=value}};
})();
