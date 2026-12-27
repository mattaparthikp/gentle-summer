// Private place tools. Network requests start only on a search, map or route action.
window.summerMaps=(()=>{
'use strict';
const pinOK=p=>Array.isArray(p)&&p.length===2&&p.every((x,i)=>Number.isFinite(x)&&Math.abs(x)<=(i?180:90));
const OSM='<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';
const maps='https://www.google.com/maps/';
const search=q=>maps+'search/?'+new URLSearchParams({api:'1',query:String(q)});
const anchor=(url,label)=>`<a class="gs-link" target="_blank" rel="noopener noreferrer" href="${url.replaceAll('&','&amp;')}">${label} ↗</a>`;
const link=(query,label='Google Maps')=>anchor(search(query),label);
function directions(stops){
  // Three waypoints per mobile URL. Repeat the boundary stop so no leg is lost.
  const links=[];
  for(let i=0;i<stops.length-1;){
    let j=Math.min(i+4,stops.length-1),url;
    for(;j>i;j--){
      const params=new URLSearchParams({api:'1',origin:stops[i],destination:stops[j],travelmode:'driving'});
      if(j>i+1)params.set('waypoints',stops.slice(i+1,j).join('|'));
      url=maps+'dir/?'+params;
      if(url.length<=2048)break;
    }
    if(j===i)return '<small>Pin these stops to shorten the directions link.</small>';
    links.push(anchor(url,'Google Maps'+(i||j<stops.length-1?' · '+(i+1)+'–'+(j+1):'')));
    i=j;
  }
  return links.join('');
}
const searchCache=new Map();
let nextSearch=0,nextDrive=0;
async function lookup(query){
  if(searchCache.has(query))return searchCache.get(query);
  if(Date.now()<nextSearch)throw Error('Please wait a moment before searching again.');
  nextSearch=Date.now()+1200;
  const res=await fetch('https://photon.komoot.io/api/?'+new URLSearchParams({q:query,limit:'5',lang:'en'}),{signal:AbortSignal.timeout(10000)});
  if(!res.ok)throw Error();
  const items=(await res.json()).features.map(({properties:p,geometry:g})=>{
    const name=p.name||p.street||p.city;
    const area=[...new Set([p.locality,p.district,p.city,p.state,p.country].filter(x=>x&&x!==name))];
    return {name,country:p.country,area:area.slice(0,2).join(', '),address:[...new Set([p.housenumber,p.street,...area].filter(x=>x&&x!==name))].join(', '),pin:[g.coordinates[1],g.coordinates[0]]};
  }).filter(x=>x.name&&pinOK(x.pin));
  if(searchCache.size>=40)searchCache.delete(searchCache.keys().next().value);
  searchCache.set(query,items);
  return items;
}
// Reusable inline finder. Keep its text out of the parent form's saved data.
function finder(host,getQuery,choose,label='Find a place'){
  host.classList.add('gs-finder');
  host.innerHTML=`<button type="button" class="gs-find" aria-expanded="false">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg></button>
    <div hidden class="gs-lookup"><div><input type="search" autocomplete="off" maxlength="240" aria-label="Search places" placeholder="Name and area">
      <button type="button">Search</button></div>
    <small>Search sends this text to Photon · ${OSM}</small>
    <div class="gs-results" aria-live="polite"></div></div>`;
  const button=host.firstElementChild,panel=button.nextElementSibling,input=panel.querySelector('input'),go=panel.querySelector('button'),box=panel.lastElementChild;
  button.append(label);
  const external=document.createElement('a');
  external.className='gs-link';external.target='_blank';external.rel='noopener noreferrer';external.textContent='Google Maps ↗';
  host.insertBefore(external,panel);
  let revision=0;
  function sync(){
    const q=(panel.hidden?getQuery():input.value).trim();
    external.hidden=!q;
    external.href=search(q);
  }
  function toggle(open){
    revision++;panel.hidden=!open;button.setAttribute('aria-expanded',String(open));box.replaceChildren();
    if(open){input.value=getQuery();input.focus()}
    sync();
  }
  button.onclick=()=>toggle(panel.hidden);
  const form=host.closest('form');
  form.addEventListener('input',sync);
  form.addEventListener('click',()=>queueMicrotask(sync));
  input.oninput=()=>{revision++;box.replaceChildren()};
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go.click()}};
  go.onclick=async()=>{
    const q=input.value.trim(),token=++revision;
    if(!q){input.focus();return}
    go.disabled=true;box.textContent='Searching…';
    try{
      const hits=await lookup(q);
      if(token!==revision||!host.isConnected)return;
      box.textContent=hits.length?'':'No match. Try another name or area.';
      for(const hit of hits){
        const option=document.createElement('button'),detail=document.createElement('small');
        option.type='button';detail.textContent=hit.address;
        option.append(hit.name,detail);
        option.onclick=()=>{choose(hit);toggle(false)};
        box.append(option);
      }
    }catch(err){if(token===revision)box.textContent=err.message.startsWith('Please wait')?err.message:'Search unavailable. You can still enter the name yourself.'}
    finally{go.disabled=false}
  };
  sync();
  return ()=>toggle(false);
}
async function drive(pins){
  if(pins.length<2||pins.length>25||!pins.every(pinOK))throw Error('Check your map pins.');
  if(Date.now()<nextDrive)throw Error('Please wait a moment before routing again.');
  nextDrive=Date.now()+1100;
  const path=pins.map(([lat,lon])=>lon+','+lat).join(';');
  const r=await fetch('https://router.project-osrm.org/route/v1/driving/'+path+'?overview=simplified&geometries=geojson',{signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error();
  const route=(await r.json()).routes?.[0];
  const segments=route?.legs||(pins.length===2?[route]:[]);
  if(segments.length!==pins.length-1||segments.some(s=>!Number.isFinite(s?.distance)||s.distance<0))throw Error();
  const legs=segments.map(s=>({km:s.distance/1000,seconds:Number.isFinite(s.duration)&&s.duration>=0?s.duration:undefined}));
  const line=route.geometry?.coordinates?.map(([x,y])=>[y,x]);
  return {legs,line:line?.every(pinOK)?line:null};
}
function duration(sec){
  if(sec===0)return '0 min';
  const mins=Math.max(1,Math.round(sec/60)),h=Math.floor(mins/60);
  return h?h+' hr'+(mins%60?' '+mins%60+' min':''):mins+' min';
}
function draw(el,stops){
  const pins=stops.map(s=>s.pin).filter(pinOK);
  if(!pins.length||!window.L){el.hidden=true;return}
  const L=window.L;
  const map=L.map(el,{scrollWheelZoom:false,preferCanvas:true,fadeAnimation:false,attributionControl:false,zoomAnimation:false,maxZoom:19});
  const credit=L.control.attribution({prefix:false}).addTo(map);
  credit.addAttribution(OSM);
  const note=document.createElement('span');
  note.className='gs-map-note';el.append(note);
  const offline=()=>{note.textContent='Map tiles unavailable'};
  if(navigator.onLine){
    const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,keepBuffer:0}).addTo(map);
    tiles.on('tileerror',offline);
  }else offline();
  const style={color:'#b5441b',weight:3,dashArray:'5 7',opacity:.95};
  const trace=L.polyline([],style).addTo(map);
  const sections=[];
  stops.forEach((s,i)=>{
    if(!pinOK(s.pin))return;
    if(i&&pinOK(stops[i-1].pin))sections.push([stops[i-1].pin,s.pin]);
    const icon=L.divIcon({className:'gs-number',html:String(i+1),iconSize:[26,26]});
    L.marker(s.pin,{icon,title:s.place}).addTo(map).bindTooltip(document.createTextNode(s.place));
  });
  trace.setLatLngs(sections);
  map.fitBounds(pins,{padding:[30,34],maxZoom:15,animate:false});
  const resize=new ResizeObserver(()=>map.invalidateSize({pan:false}));
  resize.observe(el);
  const dialog=el.closest('dialog');
  const watch=new MutationObserver(()=>{
    if(el.isConnected&&dialog.open)return;
    watch.disconnect();resize.disconnect();map.remove();
  });
  watch.observe(dialog,{attributes:true,attributeFilter:['open'],childList:true});
  watch.observe(document.querySelector('main'),{childList:true});
  return line=>{
    if(!line?.length)return;
    trace.setLatLngs(line).setStyle({dashArray:null,weight:4});
    map.fitBounds(trace.getBounds(),{padding:[28,30],maxZoom:15,animate:false});
  };
}
return {finder,link,directions,drive,duration,draw,pinOK};
})();
