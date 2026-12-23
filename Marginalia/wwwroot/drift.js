// Only photo references live in the shared document. Wait for IDB commit before
// saving references and release replaced photos only after the document saves.
window.travelPhotos=(()=>{
  const refs=trips=>trips.flatMap(t=>(t.journal||[]).flatMap(n=>n.photos));
  const valid=value=>typeof value==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(value);
  function batch(ids,op,mode='readonly'){
    if(!ids.length)return Promise.resolve([]);
    return new Promise((resolve,reject)=>{
      const open=indexedDB.open('gentle-summer.travel',1);
      open.onupgradeneeded=()=>open.result.createObjectStore('photos');
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const db=open.result;
        try{
          const tx=db.transaction('photos',mode);
          tx.onabort=()=>reject(tx.error);
          const store=tx.objectStore('photos');
          const requests=ids.map(id=>op(store,id));
          tx.oncomplete=()=>resolve(requests.map(r=>r.result));
        }catch(e){reject(e)}
        finally{db.close()}
      };
    });
  }
  const load=ids=>batch(ids,(store,id)=>store.get(id));
  const save=map=>batch([...map.keys()],(store,id)=>store.add(map.get(id),id),'readwrite');
  const remove=ids=>batch(ids,(store,id)=>store.delete(id),'readwrite').catch(()=>{});
  async function resize(file){
    const image=new Image(),url=URL.createObjectURL(file);
    try{
      image.src=url;
      await image.decode();
      const ratio=Math.min(1,1440/Math.max(image.naturalWidth,image.naturalHeight));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const value=canvas.toDataURL('image/jpeg',.82);
      if(!valid(value))throw Error();
      return value;
    }finally{URL.revokeObjectURL(url)}
  }
  async function display(root){
    const images=[...root.querySelectorAll('img[data-photo]')];
    const values=await load(images.map(el=>el.dataset.photo)).catch(()=>[]);
    images.forEach((el,i)=>{
      if(valid(values[i]))el.src=values[i];
      else if(!el.hasAttribute('src'))el.alt='Photo unavailable';
    });
  }
  async function backup(db){
    const copy=JSON.parse(JSON.stringify(db)),ids=refs(copy.trips);
    const values=await load(ids);
    if(!values.every(valid))throw Error();
    return {...copy,travelMedia:Object.fromEntries(ids.map((id,i)=>[id,values[i]]))};
  }
  async function restore(data){
    const photos=new Map();
    for(const t of data.trips){
      if(t.journal!=null&&!Array.isArray(t.journal))throw Error('Invalid journal');
      for(const entry of t.journal||[]){
        if(!Number.isInteger(entry.day)||entry.day<1||entry.day>366||!Array.isArray(entry.photos))throw Error('Invalid entry');
        entry.photos=entry.photos.map(id=>{
          const value=data.travelMedia?.[id];
          if(!valid(value))throw Error('Invalid photo');
          const fresh=crypto.randomUUID();
          if(t.coverPhoto===id)t.coverPhoto=fresh;
          photos.set(fresh,value);
          return fresh;
        });
      }
    }
    delete data.travelMedia;
    await save(photos);
  }
  return {save,remove,resize,display,backup,restore,discard:trips=>remove(refs(trips))};
})();
