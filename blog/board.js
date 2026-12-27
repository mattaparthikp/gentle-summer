// This page loads no account bundle or personal notebook.
const api=document.querySelector('meta[name=seat-feed]');
const main=document.querySelector('main');
const notice=document.querySelector('#notice');
function esc(value){
  const el=document.createElement('span');
  el.textContent=value??'';
  return el.innerHTML.replaceAll('"','&quot;').replaceAll("'",'&#39;');
}
function toast(message){
  notice.textContent=message;
  clearTimeout(toast.timer);
  toast.timer=setTimeout(()=>notice.textContent='',2600);
}
const feed=api&&{
  async call(action,city){
    if(action!=='browse')throw Error('Read only');
    const res=await fetch(api.content,{
      method:'POST',cache:'no-store',credentials:'omit',
      headers:{apikey:api.dataset.key,'Content-Type':'application/json'},
      body:JSON.stringify({action,city_key:city,payload:{}}),signal:AbortSignal.timeout(15000)
    });
    if(!res.ok)throw Error('Feed unavailable');
    return res.json();
  }
};
let leave;
function show(){
  leave?.();
  const [,section,city,listing]=location.hash.split('/');
  leave=window.mountSeats({main,esc,toast,api:feed,city,listing:section==='seats'?listing:null,
    openPersonal:(city,offer)=>location.assign('./#/seats/'+city+'/'+(offer||'new'))});
}
addEventListener('hashchange',show);
show();
