// Keep form values, constraints and change events on the original fields.
(()=>{
'use strict';
// Keep the parent sheet and any edits in place while the user decides.
window.summerConfirm=(title,detail,action)=>new Promise(resolve=>{
  const dlg=document.createElement('dialog');
  dlg.className='tr-sheet summer-confirm';
  dlg.setAttribute('aria-labelledby','confirm-title');
  dlg.setAttribute('aria-describedby','confirm-detail');
  dlg.innerHTML='<header><h2 id="confirm-title"></h2><button aria-label="Close"></button></header>'+
    '<p id="confirm-detail"></p><footer><button autofocus>Cancel</button><button class="tr-primary"></button></footer>';
  dlg.querySelector('h2').textContent=title;
  dlg.querySelector('p').textContent=detail;
  const [dismiss,cancel,accept]=dlg.querySelectorAll('button');
  accept.textContent=action;
  const decline=()=>dlg.close();
  dismiss.onclick=cancel.onclick=decline;
  accept.onclick=()=>dlg.close('accepted');
  dlg.onclose=()=>{
    removeEventListener('hashchange',decline);
    dlg.remove();
    resolve(dlg.returnValue==='accepted');
  };
  document.body.append(dlg);
  addEventListener('hashchange',decline);
  dlg.showModal();
});

// Keep constraint validation, presenting the first invalid field inside its form.
let reporting=false;
document.addEventListener('invalid',event=>{
  const input=event.target,form=input.form;
  if(!form||input._summer)return;
  const message=form.querySelector('[role=alert]')||form.closest('.gs-panel')?.querySelector('[role=status]');
  if(!message)return;
  event.preventDefault();
  if(reporting)return;
  reporting=true;
  queueMicrotask(()=>{reporting=false});
  const text=input.validationMessage;
  message.hidden=false;
  message.textContent=text;
  input.setAttribute('aria-invalid','true');
  input.focus();
  input.addEventListener('input',()=>{
    input.removeAttribute('aria-invalid');
    if(message.textContent===text)message.textContent='';
  },{once:true});
},true);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
const clock=(h,m)=>`${h%12||12}:${pad(m)} ${h>=12?'PM':'AM'}`;
const icon=p=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${p}"/></svg>`;
const glyph={date:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4',time:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',select:'m6 9 6 6 6-6'};
const picker=document.createElement('dialog');
picker.className='summer-picker';
picker.setAttribute('aria-labelledby','pick-title');
document.body.append(picker);
const q=s=>picker.querySelector(s);
const close=()=>picker.close();
addEventListener('hashchange',close);
picker.addEventListener('click',e=>{
  const r=picker.getBoundingClientRect();
  if(e.target===picker&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close();
});
let active;
function label(el){
  const l=el.closest('label')?.cloneNode(true);
  l?.querySelectorAll('select,button,input,small').forEach(n=>n.remove());
  return el.getAttribute('aria-label')||l?.textContent.trim()||el.name;
}
function open(el,btn){
  const type=el.type;
  active=el;
  const set=value=>{
    close();
    if(!el.isConnected||el.disabled||el.value===value)return;
    el.value=value;
    for(const ev of ['input','change'])el.dispatchEvent(new Event(ev,{bubbles:true}));
    sync();
  };
  picker.innerHTML=`<header><h2 id="pick-title"></h2><button aria-label="Cancel">${icon('M6 6l12 12M6 18 18 6')}</button></header><div class="pick-body"></div>`;
  q('h2').textContent=label(el);
  q('header button').onclick=close;
  const body=q('.pick-body');
  btn.setAttribute('aria-expanded','true');
  picker.onclose=()=>{btn.setAttribute('aria-expanded','false');active=null;if(btn.isConnected)btn.focus({preventScroll:true})};
  if(type==='date')calendar(el,body,set);
  else if(type==='time')time(el,body,set);
  else choices(el,body,set);
  picker.showModal();
  picker.scrollTop=0;
  const selected=q('.pick-list [aria-pressed=true]');
  selected?.focus({preventScroll:true});
  selected?.scrollIntoView({block:'center'});
}
function choices(el,body,set){
  const options=Array.from(el.options);
  body.innerHTML=(options.length>9?'<input class="pick-search" type="search" placeholder="Filter options" aria-label="Filter options">':'')+'<div class="pick-list"></div><p hidden>No matches</p>';
  const list=q('.pick-list');
  options.forEach(o=>{
    if(o.hidden)return;
    const row=document.createElement('button');
    row.disabled=o.disabled||!!o.closest('optgroup:disabled');
    row.setAttribute('aria-pressed',o.selected);
    row.textContent=o.label;
    if(o.selected)row.insertAdjacentHTML('beforeend',icon('m5 12 5 5L20 6'));
    row.onclick=()=>set(o.value);
    list.append(row);
  });
  const search=q('.pick-search');
  if(search)search.oninput=()=>{
    for(const row of list.children)row.hidden=!row.textContent.toLowerCase().includes(search.value.trim().toLowerCase());
    q('p').hidden=!!list.querySelector('button:not([hidden])');
  };
  list.onkeydown=e=>{
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    e.preventDefault();
    const rows=[...list.querySelectorAll('button:enabled:not([hidden])')];
    const i=rows.indexOf(e.target);
    rows[e.key==='Home'?0:e.key==='End'?rows.length-1:i+(e.key==='ArrowDown'?1:-1)]?.focus();
  };
}
function actions(el,body,set,title,action){
  const footer=document.createElement('footer');
  footer.innerHTML='<button class="reset">Clear</button><button class="tr-primary"></button>';
  footer.firstChild.hidden=el.required;
  footer.firstChild.onclick=()=>set('');
  footer.lastChild.textContent=title;
  footer.lastChild.onclick=action;
  body.append(footer);
  return footer.lastChild;
}
function calendar(el,body,set){
  const now=new Date(),today=iso(now);
  const start=el.value||today;
  const d=new Date(start.slice(0,7)+'-01T12:00');
  const valid=v=>(!el.min||el.min<=v)&&(!el.max||el.max>=v);
  body.innerHTML=`<div class="pick-month"><button aria-label="Previous month">${icon('m15 5-7 7 7 7')}</button><button></button><button aria-label="Next month">${icon('m9 5 7 7-7 7')}</button></div><div class="pick-days"></div>`;
  const [prev,title,next]=q('.pick-month').children;
  const grid=q('.pick-days');
  let months=false;
  function draw(){
    const m=d.getMonth(),y=d.getFullYear();
    title.textContent=months?String(y):d.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
    prev.ariaLabel=months?'Previous year':'Previous month';
    next.ariaLabel=months?'Next year':'Next month';
    prev.disabled=y<=1000&&(months||m===0);
    next.disabled=y>=9999&&(months||m===11);
    grid.classList.toggle('months',months);
    grid.replaceChildren();
    if(!months)for(const day of 'MTWTFSS'){
      const tag=document.createElement('small');tag.textContent=day;grid.append(tag);
    }
    const n=months?12:new Date(y,m+1,0).getDate();
    for(let i=1;i<=n;i++){
      const b=document.createElement('button');
      if(months){
        b.textContent=new Date(y,i-1,1).toLocaleDateString('en-GB',{month:'short'});
        b.setAttribute('aria-pressed',m===i-1);
        b.onclick=()=>{d.setMonth(i-1);months=false;draw();title.focus()};
      }else{
        const date=new Date(y,m,i),v=iso(date);
        if(i===1)b.style.gridColumnStart=(d.getDay()+6)%7+1;
        b.textContent=i;b.disabled=!valid(v);
        b.setAttribute('aria-pressed',el.value===v);
        b.ariaLabel=date.toLocaleDateString('en-GB',{dateStyle:'full'});
        if(v===today)b.setAttribute('aria-current','date');
        b.onclick=()=>set(v);
      }
      grid.append(b);
    }
  }
  const move=n=>{d.setMonth(d.getMonth()+n*(months?12:1));draw()};
  prev.onclick=()=>move(-1);next.onclick=()=>move(1);
  title.onclick=()=>{months=!months;draw()};
  draw();
  actions(el,body,set,'Today',()=>set(today)).disabled=!valid(today);
}
function time(el,body,set){
  const now=new Date();
  const [h,m]=el.value?el.value.split(':').map(Number):[now.getHours(),now.getMinutes()];
  let pm=h>=12;
  body.innerHTML=`<div class="pick-clock"><label>Hour<input inputmode="numeric" maxlength="2" value="${pad(h%12||12)}"></label><b>:</b><label>Minute<input inputmode="numeric" maxlength="2" value="${pad(m)}"></label><div><button>AM</button><button>PM</button></div></div><div class="pick-quick"></div><p hidden>Enter an hour from 1 to 12 and minutes from 00 to 59.</p>`;
  const [hour,min]=body.querySelectorAll('input');
  // Keep the soft keyboard and sheet position stable while using time shortcuts.
  // Leave click activation and keyboard navigation intact.
  const keepTyping=e=>{
    if((document.activeElement===hour||document.activeElement===min)&&
       e.target.closest('.pick-clock button,.pick-quick button'))e.preventDefault();
  };
  body.onpointerdown=body.onmousedown=keepTyping;
  const refresh=()=>q('.pick-clock div').childNodes.forEach((b,i)=>b.setAttribute('aria-pressed',!!i===pm));
  q('.pick-clock div').onclick=e=>{if(e.target.matches('button')){pm=e.target.textContent==='PM';refresh()}};
  refresh();
  for(const field of [hour,min]){
    field.onfocus=field.onclick=()=>field.select();
    field.oninput=()=>{
      field.value=field.value.replace(/\D/g,'');
      if(field===hour&&field.value.length===2)min.focus();
    };
  }
  for(let i=0;i<60;i+=5){
    const b=document.createElement('button');b.textContent=':'+pad(i);
    b.onclick=()=>{min.value=pad(i);min.dispatchEvent(new Event('input'))};
    q('.pick-quick').append(b);
  }
  min.addEventListener('input',()=>{for(const b of q('.pick-quick').children)b.setAttribute('aria-pressed',min.value!==''&&+min.value===+b.textContent.slice(1))});
  min.dispatchEvent(new Event('input'));
  const save=()=>{
    if(!(+hour.value>=1&&+hour.value<=12&&min.value!==''&&+min.value<=59)){q('p').hidden=false;return}
    set(pad(+hour.value%12+(pm?12:0))+':'+pad(+min.value));
  };
  actions(el,body,set,'Set time',save);
  body.onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('input'))save()};
}
function sync(){
  if(active&&!active.isConnected)close();
  for(const el of document.querySelectorAll('select:not([multiple]),input[type=date],input[type=time]')){
    const kind=el.tagName==='SELECT'?'select':el.type;
    let b=el._summer;
    if(!b){
      el.classList.add('pick-original');
      el.tabIndex=-1;el.setAttribute('aria-hidden','true');
      b=el._summer=document.createElement('button');
      b.type='button';b.className='pick-trigger';b.setAttribute('aria-haspopup','dialog');
      b.innerHTML='<span></span>'+icon(glyph[kind]);
      el.after(b);
      b.onclick=()=>open(el,b);
      el.onclick=e=>{e.preventDefault();if(!el.disabled)b.click()};
      el.addEventListener('invalid',e=>{e.preventDefault();if(!picker.open)b.click()});
    }
    const value=kind==='select'?el.selectedOptions[0]?.label:!el.value?'':kind==='date'?new Date(el.value+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):clock(...el.value.split(':').map(Number));
    const display=value||('Choose '+kind);
    if(b.firstChild.textContent!==display)b.firstChild.textContent=display;
    b.disabled=el.disabled;
    b.setAttribute('aria-label',label(el)+', '+display);
  }
}
new MutationObserver(records=>{
  if(records.some(r=>!picker.contains(r.target)&&!r.target.closest?.('.pick-trigger')&&!(r.target.matches?.('button')&&r.type==='attributes')))sync();
}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','required','open','selected']});
for(const ev of ['input','change','reset'])document.addEventListener(ev,()=>queueMicrotask(sync));
})();
