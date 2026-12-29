// Shared by the offline worker and the paste form. Keep only candidate fields.
globalThis.messageDrafts=(()=>{
  'use strict';
  const secret=/\b(?:otp|o\.t\.p|one[\s-]*time|verification|passcode|password|security code|login code|auth(?:entication)? code|cvv|pin|do not share|never share|reset code|access code)\b/i;
  const skipped=/\b(?:failed|declined|unsuccessful|cancelled|canceled|pending|processing|request(?:ed)?|due date|payment due|will be debited|scheduled debit|credit limit|insufficient|attempted)\b/i;
  const money=/(?:₹|\bINR(?=\s|\d)|\bRs\.?(?=\s|\d))\s*([\d,]+(?:\.\d{1,2})?)/i;
  const clean=s=>(s||'').replace(/https?:\/\/\S+|\S+@\S+|[X*]{2,}\d+|\d{5,}|[<>]/gi,'').replace(/\s+/g,' ').trim().slice(0,80);
  function day(s,now){
    const numeric=s.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})\b/);
    const named=s.match(/\b(\d{1,2})[\s-]+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:[,\s-]+(\d{4}|\d{2})\b(?!:))?/i);
    const iso=s.match(/\b(\d{4})-(\d\d)-(\d\d)\b/);
    const date=numeric||named;
    if(!iso&&!date)return '';
    const y=iso?iso[1]:date[3]||String(now.getFullYear());
    const m=iso?iso[2]:numeric?numeric[2]:'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(named[2].toLowerCase())/3+1;
    const d=iso?iso[3]:date[1];
    const result=[y.length===2?'20'+y:y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
    return Number.isFinite(Date.parse(result))&&new Date(result).toISOString().startsWith(result)?result:'';
  }
  function parse(raw,now=new Date()){
    const s=raw.trim().replace(/\s+/g,' ');
    if(!s||s.length>1800||secret.test(s)||skipped.test(s))return null;
    const movie=/bookmyshow|pvr|inox|cinema|movie|theatre|film\s*:/i.test(s)&&/\btickets?\b|\bbook(?:ing|ed)\b|\bconfirmed\b|show\s*[:\-]/i.test(s);
    const coupon=s.match(/\b(?:coupon|promo|voucher|use)(?:\s+code)?\s*[:\-]?\s*([a-z\d_-]{4,24})\b/i);
    const incoming=/\b(?:credited|received|deposited|refunded|reversed|cashback received)\b/i.test(s);
    const outgoing=/\b(?:debit(?:ed)?|spent|paid|sent|withdrawn|deducted|purchased|transferred|charged|payment successful|payment of|order confirmed)\b/i.test(s);
    const amt=s.split(/\b(?:(?:avl|avail(?:able)?)\.?\s*(?:a\/c\s*)?bal|balance|bal[:.])/i)[0].match(money);
    const amount=amt?Number(amt[1].replaceAll(',','')):0;
    if(!Number.isSafeInteger(Math.round(amount*100)))return null;
    const date=day(s,now);
    const brand=clean(s.match(/\b(swiggy|zomato|uber|ola|amazon|flipkart|myntra|irctc|redbus|zingbus|district|blinkit|zepto|bookmyshow|rapido|bigbasket|ownly|dineout)\b/i)?.[1]);
    if(movie&&!/\b(refund(?:ed)?|reversed)\b/i.test(s)){
      const film=s.match(/(?:\b(?:movie|film|title)\s*[:\-]\s*|\b(?:tickets?|booking|booked|confirmed)\s+(?:confirmed\s+)?for\s+)(.+?)(?=\s+(?:at|on|in)\b|[,;|]|\s+(?:venue|theatre|show|date):|$)/i);
      const venue=s.match(/(?:\b(?:venue|theatre|cinema)\s*[:\-]\s*|\bat\s+(?!\d))(.+?)(?=\s+(?:on|at|show|seat|screen|date|time|paid|amount|tickets?)\b|[;|]|,\s*\d|$)/i);
      const clock=s.match(/\b(\d{1,2}):(\d\d)\s*(am|pm)?\b/i);
      const h=clock?+clock[1]%(clock[3]?12:24)+(/^pm$/i.test(clock[3])?12:0):0;
      const seat=s.match(/\bseats?\s*[:\-]?\s*([a-z]\s?-?\d{1,3}(?:\s*,\s*[a-z]?-?\d{1,3})*)/i);
      return {kind:'movie',name:clean(film?.[1]),venue:clean(venue?.[1]),seat:clean(seat?.[1]),amount,
        show:date,time:clock&&+clock[1]<24&&+clock[2]<60?String(h).padStart(2,'0')+':'+clock[2]:''};
    }
    if(coupon&&!incoming&&!outgoing&&/\b(off|coupon|promo|voucher|discount)\b/i.test(s)&&/[A-Za-z]/.test(coupon[1])){
      return {kind:'voucher',name:brand,code:coupon[1],expiry:date,
        offer:clean(s.match(/(?:₹|Rs\.?|INR)?\s*[\d,]+\s*%?\s*(?:off|discount)/i)?.[0])};
    }
    if(!amount||(!incoming&&!outgoing))return null;
    // UPI alerts often contain both "your account debited" and "recipient credited".
    const credit=incoming&&(!outgoing||!/\bdebited\b/i.test(s));
    const parties=[...s.matchAll(/\b(?:paid to|sent to|at|to|by|from)\s+([a-z][\w .&'-]{1,64}?)(?=\s+(?:on|via|at|by|to|ref|upi|avl|bank|using|for|txn|a\/c|from|inr|rs)\b|[;,@|()]|\. |$)/gi)];
    const counterparty=parties.find(m=>(credit?/^(?:by|from) /i:/^(?:paid to|sent to|to|at) /i).test(m[0])&&!/^(?:your|a\/c|account)\b/i.test(m[1]))?.[1];
    const name=brand||clean(counterparty);
    const category=credit?(/refund|reverse/i.test(s)?'Refund':'Income'):
      /swiggy|zomato|dineout|ownly|restaurant/i.test(s)?'Food':
      /indian oil|petrol|fuel|uber|ola\b|rapido|diesel/i.test(s)?'Transport':
      /irctc|redbus|zingbus|flight|hotel|railway/i.test(s)?'Travel':
      /blinkit|zepto|bigbasket/i.test(s)?'Groceries':
      /amazon|flipkart|myntra/i.test(s)?'Shopping':
      /pvr|inox|bookmyshow/i.test(s)?'Entertainment':'Other';
    return {kind:credit?'income':'expense',category,amount,name,day:date};
  }
  return (raw,batch=false)=>{
    const text=String(raw);
    if(text.length>16000)return [];
    // A share is one message, even if a verification warning is in its own paragraph.
    return (batch?text.split(/\n\s*\n/):[text]).slice(0,20).map(s=>parse(s)).filter(Boolean);
  };
})();
