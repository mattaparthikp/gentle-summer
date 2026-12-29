// Daily shares the active notebook, including its offline save and export paths.
window.daily=(()=>{
  'use strict';
  const due=db=>(db?.reminders||[]).filter(r=>!r.done&&r.at!=null&&r.at<=Date.now());
  const validText=v=>typeof v==='string'&&v.trim();
  function validate(db){
    for(const key of ['checklists','reminders','reminderProjects','projectSteps']){
      db[key]??=[];
      if(!Array.isArray(db[key]))throw Error('Invalid '+key);
    }
    const valid=x=>validText(x?.id)&&validText(x.title);
    const unique=items=>new Set(items.map(x=>x.id)).size===items.length;
    if(!db.notebooks.every(b=>validText(b?.id)&&validText(b.name))||!unique(db.notebooks)||
       !db.notes.every(n=>validText(n?.id)&&typeof n.body==='string')||!unique(db.notes))throw Error('Invalid notes');
    const bookIds=new Set(db.notebooks.map(b=>b.id));
    db.notebooks.forEach((b,i)=>{if(b.cover==null)b.cover=i%6});
    for(const n of db.notes){
      if(bookIds.has(n.notebookId))continue;
      let loose=db.notebooks.find(b=>b.name==='Unfiled');
      if(!loose){
        let id='unfiled';
        while(bookIds.has(id))id+='-';
        loose={id,name:'Unfiled'};
        db.notebooks.push(loose);
        bookIds.add(id);
      }
      n.notebookId=loose.id;
    }
    for(const list of db.checklists){
      if(!valid(list)||!Array.isArray(list.items)||!list.items.every(i=>valid(i)&&typeof i.done==='boolean')||!unique(list.items))throw Error('Invalid checklist');
    }
    if(!db.reminderProjects.every(valid)||!unique(db.reminderProjects))throw Error('Invalid projects');
    const step=r=>valid(r)&&typeof r.done==='boolean';
    if(!db.reminders.every(r=>step(r)&&Number.isSafeInteger(r.at)&&Number.isFinite(+new Date(r.at)))||
       !db.projectSteps.every(r=>step(r)&&r.at===null&&db.reminderProjects.some(p=>p.id===r.projectId))||
       !unique(db.checklists)||!unique([...db.reminders,...db.projectSteps]))throw Error('Invalid reminders');
  }
  const paths={
    plus:'M12 5v14M5 12h14',edit:'m4 16 12-12 4 4L8 20l-5 1ZM14 6l4 4',
    check:'m5 12 4 4 10-10',close:'m6 6 12 12M6 18 18 6',
    clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
    pin:'m9 4 11 11m-8-8 4-4 5 5-4 4m-8-8-1 5-4 3 8 8 3-4 5-1M8 16l-5 5',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
    reset:'M4 12a8 8 0 1 1 2 5M4 5v7h7'
  };
  const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
  const stamp=at=>new Date(at).toLocaleString([], {month:'short',day:'numeric',year:new Date(at).getFullYear()===new Date().getFullYear()?undefined:'numeric',hour:'numeric',minute:'2-digit'});
  const day=d=>new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
  const time=d=>d.toTimeString().slice(0,5);
  const order=rs=>rs.slice().sort((a,b)=>Number(a.done)-Number(b.done)||(a.at??Infinity)-(b.at??Infinity));
  function create({main,store,esc,uid,today,toast,save,read,inbox}){
    const android=window.summerAndroid;
    const key='gs.daily.'+store;
    let view,root,modal,listId,query='',bookId,projectId,section,clockTimer,timer,dueKey,scheduled,permission;
    const $=s=>root.querySelector(s);
    const lists=()=>read().checklists;
    // Keep undated steps outside the alarm queue so older clients can still read the notebook.
    const reminders=()=>[...read().reminders,...read().projectSteps];
    const list=()=>lists().find(l=>l.id===listId)||lists()[0]||{title:'Groceries',items:[]};
    const action=(op,label,i='',cls='')=>`<button type="button" class="${cls}" data-dy="${op}" data-index="${i}">${label}</button>`;
    function sync(){
      clearTimeout(timer);
      const now=Date.now(),future=order(read().reminders.filter(r=>!r.done&&r.at>now));
      const open=android?read().reminders.filter(r=>!r.done&&r.at!=null).map(({id,at,title})=>({id,at,title})):null;
      const snapshot=JSON.stringify(open);
      if(android&&snapshot!==scheduled){
        scheduled=snapshot;
        android.reminders(open);
      }
      const ids=JSON.stringify(due(read()).map(r=>[r.id,r.at]));
      if(ids!==dueKey){
        dueKey=ids;
        inbox.refresh();
        if(view==='reminders')drawReminders();
      }
      if(future.length)timer=setTimeout(()=>{notify();sync()},Math.min(2147483000,Math.max(1,future[0].at-Date.now()+20)));
    }
    function notify(){
      if(location.pathname.endsWith('seats.html')||document.body.matches('.landing,.public-board'))return;
      let seen={};
      try{seen=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
      const pending=due(read()),fresh=pending.filter(r=>seen?.[r.id]!==r.at);
      if(fresh.length){
        toast(fresh.length===1?'Reminder · '+fresh[0].title:fresh.length+' reminders due','',[{label:'Open',fn:()=>location.hash='#/daily/reminders'}],9000);
        if(!android&&window.Notification?.permission==='granted'&&navigator.serviceWorker){
          navigator.serviceWorker.getRegistration().then(reg=>reg?.showNotification('Gentle Summer',{
            body:fresh.length===1?fresh[0].title:fresh.length+' reminders due',tag:'daily',data:{daily:true}
          })).catch(()=>{});
        }
      }
      try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(pending.map(r=>[r.id,r.at]))))}catch{}
    }
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){notify();sync();clock()}});
    window.addEventListener('summer-reminders',e=>{
      permission=e.detail;
      if(view==='reminders')status();
    });
    function commit(patch){
      const db=read(),prior={};
      for(const k of Object.keys(patch)){prior[k]=db[k];db[k]=patch[k]}
      if(!save()){
        Object.assign(db,prior);
        const msg='Couldn’t save. Check device storage and try again.';
        if(modal?.open)modal.querySelector('[role=alert]').textContent=msg;else toast(msg);
        return false;
      }
      sync();
      return true;
    }
    function leave(){
      clearTimeout(clockTimer);
      modal?.close();modal?.remove();
      modal=root=view=null;
    }
    function editor(title,html,submit,onSave,remove,extra=''){
      modal?.remove();
      const d=modal=document.createElement('dialog');
      d.className='tr-sheet dy-modal';
      d.setAttribute('aria-label',title);
      d.innerHTML=`<header><h2>${title}</h2><button type="button" aria-label="Close"></button></header>
        <form autocomplete="off">${html}<p role="alert"></p>
        <footer>${remove?'<button type="button" class="tr-remove">Delete</button>':''}${extra}<button type="submit" class="tr-primary">${submit}</button></footer></form>`;
      root.append(d);
      const form=d.querySelector('form');
      const db=read();
      d.querySelector('header button').onclick=()=>d.close();
      form.onsubmit=e=>{
        e.preventDefault();
        if(db!==read())return;
        const result=onSave(Object.fromEntries(new FormData(form)),form);
        if(typeof result==='string')d.querySelector('[role=alert]').textContent=result;
        else if(result)d.close();
      };
      if(remove)d.querySelector('.tr-remove').onclick=async()=>{
        if(await summerConfirm('Delete this entry?','This removes it from your notebook.','Delete')&&db===read()&&d.open&&remove())d.close();
      };
      d.onclose=()=>d.remove();
      d.showModal();
      return form;
    }
    const field=(label,name,value='',max=160)=>`<label>${label}<input name="${name}" value="${esc(value)}" maxlength="${max}" required></label>`;
    const projects=()=>read().reminderProjects;
    const project=()=>projects().find(p=>p.id===projectId);
    const projectFor=r=>projects().find(p=>p.id===r.projectId);
    const steps=id=>reminders().filter(r=>r.projectId===id);
    const book=()=>books().find(b=>b.id===bookId);
    const go=path=>{location.hash='#/daily/'+view+(path?'/'+path:'')};
    function clock(){
      clearTimeout(clockTimer);
      if(view!=='reminders')return;
      const now=new Date(),mins=now.getMinutes();
      $('.dy-hour')?.setAttribute('transform',`rotate(${now.getHours()*30+mins/2} 133 89)`);
      $('.dy-minute')?.setAttribute('transform',`rotate(${mins*6} 133 89)`);
      clockTimer=setTimeout(clock,60030-Date.now()%60000);
    }
    function open(tab,path=''){
      view=tab;
      query='';
      bookId=tab==='notes'?books().find(b=>encodeURIComponent(b.id)===path)?.id:null;
      projectId=tab==='reminders'?projects().find(p=>'p-'+encodeURIComponent(p.id)===path)?.id:null;
      section=project()?'projects':['upcoming','projects','done'].includes(path)?path:'today';
      const [title,caption,add]={
        lists:['Checklists','For the next run.','New list'],
        reminders:['Reminders','One step at a time.',section==='projects'?'New project':'Remind me'],
        notes:['Notebooks',books().length?`${books().length} ${books().length===1?'book':'books'} · ${notes().length} ${notes().length===1?'note':'notes'}`:'A place for your ideas.','New notebook']
      }[tab];
      const current=book()||project();
      const head=current?`<header class="dy-detail"><a href="#/daily/${view}${project()?'/projects':''}">‹ ${project()?'Projects':'Notebooks'}</a>
        <div class="dy-line"><h1>${esc(current.name||current.title)}</h1>
        <button data-dy="rename" aria-label="Edit ${book()?'notebook':'project'}">${icon('edit')}</button></div></header>`:
        `<header class="dy-head">${window.dailyArt(tab)}<div><h1>${title}</h1><p>${caption}</p>
        ${action('new',icon('plus')+add,'','dy-primary')}</div></header>`;
      main.innerHTML=`<section class="dy dy-${tab}">${head}<div class="dy-body"></div></section>`;
      root=main.firstChild;
      root.onclick=handle;
      if(view==='lists')drawList();
      if(view==='reminders'){
        clock();drawReminders();
        root.addEventListener('daychange',drawReminders);
      }
      if(view==='notes')drawNotes();
    }
    function updateList(change,focus=false){
      const current=list(),next={...current,id:current.id||uid(),...change};
      if(!commit({checklists:current.id?lists().map(l=>l===current?next:l):[next]}))return false;
      listId=next.id;
      drawList();
      if(focus)$('.dy-add input').focus();
      return true;
    }
    function drawList(){
      const current=list(),items=current.items;
      const checked=items.filter(i=>i.done).length,remaining=items.length-checked;
      const rows=done=>items.map((item,i)=>item.done!==done?'':`<div class="dy-item ${done?'is-done':''}">
        <button type="button" data-dy="tick" data-index="${i}" role="checkbox" aria-checked="${done}" aria-label="${esc(item.title)}"><i>${done?icon('check'):''}</i></button>
        ${action('entry',esc(item.title),i,'dy-name')}<button type="button" data-dy="drop" data-index="${i}" aria-label="Remove ${esc(item.title)}">${icon('close')}</button>
        </div>`).join('');
      const draft=$('.dy-add input')?.value||'';
      $('.dy-body').innerHTML=`<section class="dy-paper">
        <div class="dy-line"><label class="dy-choose"><select aria-label="Checklist">${(lists().length?lists():[current]).map((l,i)=>`<option value="${i}" ${l===current?'selected':''}>${esc(l.title)}</option>`).join('')}</select></label>
        <button type="button" data-dy="rename" aria-label="Edit list">${icon('edit')}</button></div>
        <div class="dy-line dy-meter"><span>${items.length?(remaining?remaining+' left':'All done'):'Ready for your first item'}</span><span>${checked} / ${items.length}</span></div>
        <progress max="${items.length||1}" value="${checked}"></progress>
        <form class="dy-add"><input aria-label="Add item" placeholder="Add an item" autocomplete="off" maxlength="300" required>
        <button type="submit" aria-label="Add item">${icon('plus')}</button></form>
        ${rows(false)}
        ${checked?`<div class="dy-line dy-finished"><strong>Checked · ${checked}</strong>${action('reset',icon('reset')+'Reuse list')}</div>${rows(true)}`:''}
        ${items.length?'':'<p class="dy-hint">Press Enter after each item, or paste several lines at once.</p>'}
        </section>`;
      const input=$('.dy-add input');
      input.value=draft;
      $('.dy-choose select').onchange=e=>{input.value='';listId=lists()[e.target.value]?.id;drawList()};
      function add(text){
        const extra=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
        if(!extra.length)return;
        const prev=input.value;
        input.value='';
        if(!updateList({items:items.concat(extra.map(title=>({id:uid(),title,done:false})))},true))input.value=prev;
      }
      input.onpaste=e=>{
        const text=e.clipboardData?.getData('text/plain');
        if(text?.includes('\n')&&!input.value){e.preventDefault();add(text)}
      };
      $('.dy-add').onsubmit=e=>{e.preventDefault();add(input.value)};
    }
    function changeReminder(r,patch){
      const next=patch?{...r,id:r?.id||uid(),...patch}:null;
      const rs=r?reminders().map(x=>x===r?next:x).filter(Boolean):[...reminders(),next];
      if(!commit({reminders:rs.filter(x=>x.at!=null),projectSteps:rs.filter(x=>x.at==null)}))return false;
      drawReminders();
      return true;
    }
    function reminderEditor(r,schedule=false){
      const d=new Date(r?.at||Math.ceil((Date.now()+1800000)/300000)*300000);
      const parent=projectFor(r)||project();
      const past=r?.at!=null&&r.at<Date.now();
      const choices=projects().map(p=>`<option value="${esc(p.id)}" ${parent===p?'selected':''}>${esc(p.title)}</option>`).join('');
      const form=editor(r?.at===null?'Edit step':r?'Edit reminder':'New reminder',
        field('Remind me to','title',r?.title,Math.max(160,r?.title.length||0))+
        (choices?`<label>Project<select name="projectId"><option value="">No project</option>${choices}</select></label>
        <button type="button" class="dy-time-toggle dy-text"></button>`:'')+`<div class="dy-time"><div class="tr-pair">
        <label>Date<input name="day" type="date" min="${past?day(d):today()}" value="${day(d)}" required></label>
        <label>Time<input name="time" type="time" value="${time(d)}" required></label></div>
        <div class="dy-chips">${[15,60,1440].map((m,i)=>action('later',['In 15 min','In an hour','Tomorrow'][i],m)).join('')}</div>
        <small>Local time · ${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}</small></div>`,
        r?'Save changes':'Set reminder',data=>{
          const at=new Date(data.day+'T'+data.time);
          if(!data.title.trim())return 'Add a reminder.';
          const same=!!r&&day(d)===data.day&&time(d)===data.time&&r.at!=null;
          const timed=!form.querySelector('.dy-time').hidden;
          if(timed&&!same&&(!(+at>Date.now())||time(at)!==data.time||day(at)!==data.day))return 'Choose a valid time in the future.';
          const when=timed?(same?r.at:+at):null;
          const picked=projects().find(x=>x.id===data.projectId);
          if(!timed&&!picked)return 'Select a project or add a time.';
          const done=!!r?.done&&(same||!timed);
          const ok=changeReminder(r,{title:data.title.trim(),at:when,projectId:picked?.id||null,done,doneAt:done?r.doneAt:null});
          if(ok){
            if(timed&&!done&&android&&!permission?.enabled&&!permission?.asked)android.allowReminders();
            if(!timed||project()){
              if(picked&&project()!==picked)location.hash=linkProject(picked);
              else if(!picked)go(done?'done':sectionFor(when));
            }else if(!done&&sectionFor(when)!==section)go(sectionFor(when));
            toast(!timed?'Step saved':done||same?'Changes saved':'Reminder set · '+stamp(when));
          }
          return ok;
        },r&&(()=>changeReminder(r,null)));
      const toggle=form.querySelector('.dy-time-toggle');
      if(toggle){
        let timed=schedule||r?.at!==null;
        function timeMode(){
          const allow=!!form.elements.projectId.value;
          toggle.hidden=!allow;
          if(!allow)timed=true;
          form.querySelector('footer [type=submit]').textContent=timed?(r?'Save changes':'Set reminder'):'Save step';
          toggle.textContent=timed?'Remove time':'Set a reminder time';
          form.querySelector('.dy-time').hidden=!timed;
          form.elements.day.disabled=form.elements.time.disabled=!timed;
        }
        toggle.onclick=()=>{timed=!timed;timeMode()};
        form.elements.projectId.onchange=timeMode;
        timeMode();
      }
      form.querySelector('.dy-chips').onclick=e=>{
        const b=e.target.closest('button');
        if(!b)return;
        const mins=+b.dataset.index,date=new Date();
        if(mins===1440){
          date.setDate(date.getDate()+1);
          date.setHours(...form.elements.time.value.split(':').map(Number));
        }else date.setTime(+date+mins*60000);
        form.elements.day.value=day(date);form.elements.time.value=time(date);
        form.elements.day.dispatchEvent(new Event('change',{bubbles:true}));
        form.elements.time.dispatchEvent(new Event('change',{bubbles:true}));
      };
    }
    function status(){
      const el=$('.dy-status');
      if(!el)return;
      if(android){
        el.innerHTML=!permission?'Checking phone alerts…':!permission.enabled?
          'Phone alerts are off. '+action('permission','Enable alerts'):!permission.exact?
          'Android may delay alerts. '+action('precise','Allow precise timing'):'Phone alerts on · Exact timing allowed';
      }else{
        el.innerHTML='For alerts with the app closed, add the reminder to your calendar.'+
          (window.Notification?.permission==='default'&&navigator.serviceWorker?action('permission','Enable open-app alerts'):'');
      }
    }
    function calendar(r){
      const utc=t=>new Date(t).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
      const summary=r.title.replace(/\\/g,'\\\\').replace(/[;,]/g,'\\$&').replace(/[\r\n]+/g,' ');
      const event=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Gentle Summer//Daily//EN','BEGIN:VEVENT',
        'UID:'+encodeURIComponent(r.id)+'@gentlesummer.com','DTSTAMP:'+utc(Date.now()),'DTSTART:'+utc(r.at),'DTEND:'+utc(r.at+900000),
        'SUMMARY:'+summary,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+summary,'TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR',''];
      const a=document.createElement('a');
      a.download='gentle-summer.ics';
      a.href=URL.createObjectURL(new Blob([event.join('\r\n')],{type:'text/calendar;charset=utf-8'}));a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }
    const linkProject=p=>'#/daily/reminders/p-'+encodeURIComponent(p.id);
    const addSteps=(text,projectId)=>text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
      .map(title=>({id:uid(),title,projectId,done:false,at:null}));
    function projectEditor(p){
      const total=p?steps(p.id).length:0;
      editor(p?'Edit project':'New project',
        field('Project name','title',p?.title,80)+(p?
          (total?'<small>Move or remove all steps before deleting a project.</small>':''):
          '<label>Steps · optional<textarea name="steps" rows="5" placeholder="One step per line"></textarea></label><small>You can add a time to any step later.</small>'),
        p?'Save changes':'Create project',data=>{
          const title=data.title.trim();
          if(!title||projects().some(x=>x!==p&&x.title.toLowerCase()===title.toLowerCase()))return 'Choose a unique project name.';
          const next={...p,id:p?.id||uid(),title};
          const patch={reminderProjects:p?projects().map(x=>x===p?next:x):[next,...projects()]};
          if(!p)patch.projectSteps=[...read().projectSteps,...addSteps(data.steps,next.id)];
          if(!commit(patch))return false;
          if(p)open(view,'p-'+encodeURIComponent(p.id));else location.hash=linkProject(next);
          return true;
        },p&&!total&&(()=>{
          if(!commit({reminderProjects:projects().filter(x=>x!==p)}))return false;
          go('projects');return true;
        }));
    }
    const sectionFor=at=>day(new Date(at))>today()?'upcoming':'today';
    function progress(p){
      const items=steps(p.id),count=items.filter(x=>x.done).length,total=items.length;
      const percent=total?Math.min(count===total?100:99,Math.round(count/total*100)):0;
      const next=order(items).find(x=>!x.done);
      return `<span class="dy-gauge"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/>
        <circle cx="22" cy="22" r="19" pathLength="100" stroke-dasharray="${percent} 100"/></svg>${percent}%</span>
        <span class="dy-summary"><strong>${project()?(percent===100?'All steps complete':'Your progress'):esc(p.title)}</strong>
        <small>${count} of ${total} steps complete</small>
        ${!project()&&next?`<span>Next · ${esc(next.title)}</span>`:''}</span>`;
    }
    function drawReminders(){
      const current=project(),all=reminders(),rs=order(all),now=Date.now(),date=today();
      const open=rs.filter(r=>!r.done&&r.at!=null);
      const agenda=open.filter(r=>sectionFor(r.at)==='today');
      const later=open.filter(r=>sectionFor(r.at)==='upcoming');
      const finished=rs.filter(r=>r.done).sort((a,b)=>(b.doneAt||b.at)-(a.doneAt||a.at));
      const group=(name,items)=>items.length?`<h2>${name}</h2>${items.map(r=>{
        const i=all.indexOf(r),late=r.at!=null&&r.at<=now&&!r.done,p=projectFor(r);
        const when=r.at==null?'Add a time':stamp(r.at);
        return `<article class="dy-paper dy-rem ${late?'dy-late':''} ${r.done?'is-done':''}">
          <div class="dy-item"><button type="button" data-dy="tick" data-index="${i}" role="checkbox" aria-checked="${r.done}" aria-label="${esc(r.title)}"><i>${r.done?icon('check'):''}</i></button>
            ${action('entry',`<strong>${esc(r.title)}</strong>${r.done&&r.at==null?'':`<small>${icon('clock')}${when}</small>`}`,i,'dy-name')}
            <button type="button" data-dy="entry" data-index="${i}" aria-label="Edit reminder">${icon('edit')}</button></div>
          ${p&&!current?`<a class="dy-jump" href="${linkProject(p)}">${esc(p.title)} ›</a>`:''}
          ${late?`<div class="dy-chips">${action('snooze','Snooze 10 min',i)}${action('tick','Done',i)}</div>`:!android&&!r.done&&r.at!=null?action('calendar','Add to calendar',i,'dy-text'):''}
        </article>`;
      }).join('')}`:'';
      const blank=text=>`<p class="dy-blank">${text}</p>`;
      const tabs=`<nav class="dy-switch" aria-label="Reminder views">${['Today','Upcoming','Projects','Done'].map(label=>{
        const key=label.toLowerCase();
        return `<a href="#/daily/reminders${key==='today'?'':'/'+key}" ${section===key?'aria-current="page"':''}>${label}</a>`;
      }).join('')}</nav>`;
      let content;
      if(current){
        const matches=rs.filter(r=>r.projectId===current.id);
        const input=$('.dy-add input'),draft=input?.value||'',typing=input===document.activeElement;
        $('.dy-body').innerHTML=`<div class="dy-paper"><div class="dy-progress">${progress(current)}
          ${action('new',icon('clock')+'Remind me','','dy-text')}</div>
          <form class="dy-add"><input placeholder="Add a step" aria-label="Add a step" maxlength="160" required>
          <button type="submit" aria-label="Add a step">${icon('plus')}</button></form></div>
          ${group('To do',matches.filter(r=>!r.done))}${group('Completed',matches.filter(r=>r.done))}
          ${matches.length?'':blank('Add your first step, or set a reminder for a specific time.')}<div class="dy-status"></div>`;
        const next=$('.dy-add input');
        next.value=draft;
        if(typing)next.focus({preventScroll:true});
        $('.dy-add').onsubmit=e=>{
          e.preventDefault();
          const extra=addSteps(next.value,current.id);
          if(!extra.length||!commit({projectSteps:[...read().projectSteps,...extra]}))return;
          next.value='';drawReminders();$('.dy-add input').focus();
        };
      }else{
        if(section==='projects'){
          content=projects().map(p=>`<a class="dy-progress dy-paper" href="${linkProject(p)}">${progress(p)}<b>›</b></a>`).join('')||
            blank('Create a project, add steps and see how far you’ve come. Only steps with a time send an alert.');
        }else if(section==='done'){
          content=group('Completed',finished)||blank('Your completed steps and reminders will appear here.');
        }else if(section==='upcoming'){
          const dates=new Map();
          for(const r of later){
            const key=day(new Date(r.at));
            if(!dates.has(key))dates.set(key,[]);
            dates.get(key).push(r);
          }
          content=Array.from(dates.values(),items=>group(new Date(items[0].at).toLocaleDateString([],{weekday:'long',month:'short',day:'numeric'}),items)).join('')||blank('Nothing planned beyond today.');
        }else{
          const done=finished.filter(r=>r.doneAt?day(new Date(r.doneAt))===date:r.at&&day(new Date(r.at))===date);
          const total=done.length+agenda.length;
          content=`<div class="dy-paper dy-today"><div class="dy-line"><strong>${new Date().toLocaleDateString([],{weekday:'long',month:'short',day:'numeric'})}</strong>
            <small>${total?done.length+' of '+total+' done':'All clear'}</small></div>
            ${total?`<progress max="${total}" value="${done.length}"></progress>`:''}</div>`+
            group('Due now',agenda.filter(r=>r.at<=now))+group('Later today',agenda.filter(r=>r.at>now))+
            (agenda.length?'':blank(later.length?`Next · <a href="#/daily/reminders/upcoming">${esc(later[0].title)} · ${stamp(later[0].at)} ›</a>`:'Nothing else due today.'))+
            group('Finished today',done);
        }
        $('.dy-body').innerHTML=tabs+content+(['today','upcoming'].includes(section)?'<p class="dy-status"></p>':'');
      }
      status();
    }
    const draftKey='gs.noteDraft.'+store;
    function draft(){
      try{return JSON.parse(localStorage.getItem(draftKey))}catch{return null}
    }
    const books=()=>read().notebooks;
    const notes=()=>read().notes;
    const inBook=b=>notes().filter(n=>n.notebookId===b.id);
    const colours=['Juniper','Persimmon','Dusk','Honey','Lagoon','Rose'];
    const tone=b=>Number.isInteger(b.cover)&&colours[b.cover]?b.cover:0;
    function bookRow(b,count){
      return `<a class="dy-book dy-tone-${tone(b)}" href="#/daily/notes/${encodeURIComponent(b.id)}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V5a2 2 0 0 1 2-2h12v15H7a2 2 0 0 0 0 4h12m-1-4v4"/>
          <path fill="var(--mark)" stroke="none" d="M10 3h5v10l-2.5-2L10 13Z"/></svg>
        <span>${esc(b.name)}</span><small>${count} ${count===1?'note':'notes'}</small>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a>`;
    }
    function bookEditor(b){
      const selected=b?tone(b):books().length%colours.length;
      const names=colours.map((label,i)=>`<label class="dy-tone-${i}"><input type="radio" name="cover" aria-label="${label}" value="${i}" ${i===selected?'checked':''}><span></span></label>`).join('');
      const count=b?inBook(b).length:0;
      editor(b?'Edit notebook':'New notebook',field('Notebook name','title',b?.name,60)+
        `<fieldset><legend>Bookmark colour</legend><div class="dy-swatches">${names}</div></fieldset>`+
        (count?'<small>Only empty notebooks can be deleted. Move your notes first.</small>':''),
        b?'Save changes':'Create notebook',data=>{
          const name=data.title.trim();
          if(!name||books().some(x=>x!==b&&x.name.toLowerCase()===name.toLowerCase()))return 'Choose a unique notebook name.';
          const next={id:uid(),created:Date.now(),...b,name,cover:+data.cover};
          if(!commit({notebooks:b?books().map(x=>x===b?next:x):[...books(),next]}))return false;
          if(b)open(view,encodeURIComponent(b.id));else go(encodeURIComponent(next.id));
          return true;
        },b&&!count&&(()=>{
          if(!commit({notebooks:books().filter(x=>x!==b)}))return false;
          go('');return true;
        }));
    }
    function drawNotes(){
      const current=book(),pending=draft();
      $('.dy-body').innerHTML=`${pending?`<div class="dy-line dy-resume">${action('draft','Resume draft · '+esc(pending.title||'Untitled'))}${action('discard','Discard')}</div>`:''}
        ${current?`<div class="dy-line"><strong>${inBook(current).length} ${inBook(current).length===1?'note':'notes'}</strong>${action('new',icon('plus')+'New note','','dy-primary')}</div>`:''}
        <label class="dy-find">${icon('search')}<input type="search" aria-label="Search notes" placeholder="${current?'Search this notebook':'Search notebooks and notes'}" value="${esc(query)}"></label>
        <div class="dy-results"></div>`;
      const input=$('.dy-find input');
      const index=new Map(books().map(b=>[b.id,{name:b.name,count:0}]));
      for(const n of notes())index.get(n.notebookId).count++;
      const folder=n=>index.get(n.notebookId).name;
      const sorted=current?[]:books().slice().sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:'base'}));
      input.oninput=()=>{query=input.value;results()};
      function results(){
        const term=query.trim().toLowerCase();
        const rows=sorted.filter(b=>b.name.toLowerCase().includes(term))
          .map(b=>bookRow(b,index.get(b.id).count)).join('');
        const matched=[];
        if(current||term)notes().forEach((n,i)=>{
          if(current&&n.notebookId!==current.id)return;
          if(term&&![n.title,n.body,current?'':folder(n)].some(text=>text?.toLowerCase().includes(term)))return;
          matched.push({n,i});
        });
        matched.sort((a,b)=>Number(!!b.n.pinned)-Number(!!a.n.pinned)||b.n.updated-a.n.updated);
        const cards=matched.map(({n,i})=>{
          return `<article class="dy-paper dy-note">
            <div class="dy-line"><small>${current?(n.pinned?'Pinned':n.updated?stamp(n.updated):'Note'):esc(folder(n))}</small><button type="button" data-dy="pin" data-index="${i}" aria-pressed="${!!n.pinned}" aria-label="Pin note">${icon('pin')}</button></div>
            ${action('entry',`<strong>${esc(n.title||'Untitled')}</strong><span>${esc(n.body.slice(0,320))}</span>`,i,'dy-name')}</article>`;
        }).join('');
        $('.dy-results').innerHTML=(rows?`<div class="dy-books">${rows}</div>`:'')+
          (cards&&!current?'<h2>Matching notes</h2>':'')+cards||
          `<p class="dy-blank">${term?'Nothing found.':current?'Open a fresh page with New note.':'Create your first notebook for ideas, plans or anything worth keeping.'}</p>`;
      }
      results();
    }
    function noteEditor(n,resume){
      const pending=draft();
      if(!resume&&pending&&(!n||pending.id!==n.id)){
        toast('Resume or discard your current draft first.');return;
      }
      const data=pending||{title:n?.title||'',body:n?.body||''};
      const target=books().find(b=>b.id===data.notebookId||b.name===data.group)||
        books().find(b=>b.id===n?.notebookId)||book()||books()[0];
      const choices=books().map(b=>`<option value="${esc(b.id)}" ${target===b?'selected':''}>${esc(b.name)}</option>`).join('');
      const clear=()=>{try{localStorage.removeItem(draftKey)}catch{}};
      const form=editor(n?'Edit note':'New note',field('Title','title',data.title)+
        `<label>Notebook<select name="notebookId" required>${choices||'<option value="loose">Unfiled</option>'}</select></label>
        <label>Note<textarea rows="11" name="body" placeholder="Start writing…">${esc(data.body)}</textarea></label><small class="dy-count"></small>`,
        'Save note',d=>{
          if(!d.title.trim())return 'Give your note a title.';
          const dest=books().find(b=>b.id===d.notebookId)||{id:uid(),name:'Unfiled'};
          const next={id:uid(),created:Date.now(),tags:[],pinned:false,...n,notebookId:dest.id,
            title:d.title.trim(),body:d.body,updated:Date.now()};
          if(!commit({notes:[next,...notes().filter(x=>x!==n)],notebooks:books().includes(dest)?books():[...books(),dest]}))return false;
          clear();query='';
          if(book()===dest)drawNotes();else go(encodeURIComponent(dest.id));
          return true;
        },n&&(()=>{
          if(!commit({notes:notes().filter(x=>x!==n)}))return false;
          clear();drawNotes();return true;
        }));
      form.closest('dialog').addEventListener('close',()=>{if(view==='notes')drawNotes()});
      form.oninput=()=>{
        const d=Object.fromEntries(new FormData(form));
        const count=d.body.match(/\S+/g)?.length||0;
        try{
          localStorage.setItem(draftKey,JSON.stringify({...d,id:n?.id||''}));
          form.querySelector('.dy-count').textContent=count+' words · Draft saved on this device';
        }catch{form.querySelector('.dy-count').textContent='Draft unavailable. Save before closing.'}
      };
    }
    async function handle(e){
      const b=e.target.closest('[data-dy]');
      if(!b)return;
      const op=b.dataset.dy,i=Number(b.dataset.index),db=read();
      if(view==='lists'){
        const current=list(),items=current.items,item=items[i];
        if(op==='new'||op==='rename'){
          const fresh=op==='new';
          editor(fresh?'New checklist':'Edit checklist',field('List name','title',fresh?'':current.title,80),fresh?'Create list':'Save changes',d=>{
            const title=d.title.trim();
            if(!title||lists().some(l=>(fresh||l!==current)&&l.title.toLowerCase()===title.toLowerCase()))return 'Choose a unique list name.';
            if(!fresh)return updateList({title});
            const next={title,id:uid(),items:[]};
            if(!commit({checklists:[...lists(),next]}))return false;
            listId=next.id;$('.dy-add input').value='';drawList();return true;
          },!fresh&&current.id&&(()=>{
            if(!commit({checklists:lists().filter(l=>l!==current)}))return false;
            listId=null;drawList();return true;
          }));
        }
        if(op==='entry')editor('Edit item',field('Item','title',item.title,Math.max(300,item.title.length)),'Save changes',
          d=>d.title.trim()?updateList({items:items.map(x=>x===item?{...item,title:d.title.trim()}:x)}):'Enter an item.');
        if(op==='tick')updateList({items:items.map(x=>x===item?{...item,done:!item.done}:x)});
        if(op==='reset')updateList({items:items.map(x=>({...x,done:false}))});
        if(op==='drop'&&updateList({items:items.filter(x=>x!==item)})){
          const id=listId;
          toast('Item removed','',[{label:'Undo',fn:()=>{
            if(read()!==db||id!==list().id||view!=='lists')return;
            const restored=[...list().items];restored.splice(i,0,item);
            updateList({items:restored});
          }}],5000);
        }
      }else if(view==='reminders'){
        const r=reminders()[i];
        if(op==='rename'||(op==='new'&&section==='projects'&&!project()))return projectEditor(project());
        if(op==='new'||op==='entry')reminderEditor(op==='new'?null:r,e.target.closest('small')!==null);
        if(op==='tick')changeReminder(r,{done:!r.done,doneAt:r.done?null:Date.now()});
        if(op==='snooze'){
          const at=Date.now()+600000;
          if(changeReminder(r,{at})&&!project()&&sectionFor(at)!==section)go(sectionFor(at));
        }
        if(op==='calendar')calendar(r);
        if(op==='permission'){
          if(android)android.allowReminders();
          else{await Notification.requestPermission();if(view==='reminders')status()}
        }
        if(op==='precise')android.exactReminders();
      }else if(view==='notes'){
        const n=notes()[i];
        if(op==='rename'||(op==='new'&&!book()))return bookEditor(book());
        if(op==='entry'||op==='new')noteEditor(op==='entry'?n:null);
        if(op==='draft')noteEditor(notes().find(x=>x.id===draft().id),true);
        if(op==='discard'&&await summerConfirm('Discard draft?','Your saved notes will stay as they are.','Discard')){
          localStorage.removeItem(draftKey);if(view==='notes')drawNotes();
        }
        if(op==='pin'&&commit({notes:notes().map(x=>x===n?{...x,pinned:!n.pinned}:x)}))drawNotes();
      }
    }
    return {sync,open,leave};
  }
  return {create,due,validate};
})();
