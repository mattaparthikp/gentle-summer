// All balances are integer minor units. An empty name represents the owner.
window.travelCosts=(()=>{
  const paid=p=>!!p.txId||!!(p.payment==='paid'&&p.payer);
  const people=t=>[...new Set(String(t.companions||'').split(',').map(n=>n.trim()).filter(Boolean))];
  // City days are consecutive. Dates are derived, so shifting a trip preserves the route.
  function route(t){
    let first=1;
    return (t.cityStops||[]).map(stop=>{
      const start=first;
      first+=stop.days;
      return {...stop,start,end:first-1};
    });
  }
  function validateRoutes(trips){
    for(const t of trips){
      if(t.cityStops==null)continue;
      const stops=t.cityStops;
      if(!Array.isArray(stops)||stops.length<2||stops.length>366||
        stops.some(s=>!s||typeof s.place!=='string'||!s.place.trim()||s.place.length>100||
          !Number.isInteger(s.days)||s.days<1||!Array.isArray(s.friends)||s.friends.some(n=>
            typeof n!=='string'||!n||n!==n.trim()||n.includes(','))||new Set(s.friends).size!==s.friends.length)||
        stops.reduce((sum,s)=>sum+s.days,0)!==t.days||t.days>366)throw Error('Invalid city itinerary');
      const names=new Set(stops.flatMap(s=>s.friends));
      if(names.size!==people(t).length||people(t).some(n=>!names.has(n)))throw Error('Invalid city companions');
    }
  }
  function party(group,route,day){
    if(!route.length)return group;
    const stop=route.find(s=>s.start<=day&&s.end>=day);
    return group.filter(name=>!name||stop?.friends.includes(name));
  }
  // Reject dangling names before replacing a notebook during import.
  function validate(data){
    const groups=new Map(data.trips.map(t=>[t.id,new Set(['',...people(t)])]));
    for(const p of data.plans){
      if(!p.payer&&p.split==null)continue;
      const group=groups.get(p.parent);
      if(!group?.has(p.payer||'')||(p.payer&&p.txId))throw Error('Invalid payer');
      if(p.split!=null&&(!Array.isArray(p.split)||!p.split.length||new Set(p.split).size!==p.split.length||
        p.split.some(n=>!group.has(n))))throw Error('Invalid participants');
      if(!Number.isSafeInteger(Math.round(p.amount*100))||p.amount<=0)throw Error('Invalid shared amount');
    }
  }
  function calculate(plans,group,route=[]){
    const accounts=new Map(group.map(name=>[name,{name,paid:0,share:0}]));
    let total=0,estimated=0;
    for(const p of plans){
      const amount=Math.round((p.amount||0)*100);
      if(!amount)continue;
      if(!paid(p)){estimated+=amount;continue}
      const payer=p.payer||'';
      accounts.get(payer).paid+=amount;
      total+=amount;
      // Everyone follows the roster. A custom selection stays fixed.
      const participants=p.split||party(group,route,p.day);
      const portion=Math.floor(amount/participants.length);
      const extra=amount%participants.length;
      participants.forEach((name,i)=>accounts.get(name).share+=portion+Number(i<extra));
    }
    const rows=[...accounts.values()].map(a=>({...a,net:a.paid-a.share}));
    const creditors=rows.filter(a=>a.net>0).map(a=>({...a}));
    const transfers=[];
    let i=0;
    for(const debtor of rows.filter(a=>a.net<0)){
      let remaining=-debtor.net;
      while(remaining){
        const creditor=creditors[i];
        const amount=Math.min(remaining,creditor.net);
        transfers.push({from:debtor.name,to:creditor.name,amount});
        remaining-=amount;
        creditor.net-=amount;
        if(!creditor.net)i++;
      }
    }
    return {total,estimated,rows,transfers};
  }
  return {paid,calculate,people,validate,validateRoutes,party,route};
})();
