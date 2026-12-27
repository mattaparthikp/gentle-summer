// Server only. No live access by default. Run on an approved private scheduler.
import {pathToFileURL} from 'node:url'
const hour=3600000
const pilot=['hyderabad','bengaluru']
const clean=s=>s.replace(/\s+/g,' ').trim()
const normal=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const languages=['Telugu','Hindi','English','Kannada','Tamil','Malayalam']
const formats=['IMAX','4DX','Dolby Cinema','3D','2D']
const day=ts=>new Date(ts+5.5*hour).toISOString().slice(0,10)
const int=(s,re)=>Number(s.match(re)?.[1])
function showtime(text,posted){
  const tm=text.match(/\b(0?[1-9]|1[012])(?:[:.]([0-5]\d))?\s*(am|pm)\b/i)
  if(!tm)return
  let date
  const iso=text.match(/\b20\d\d-\d\d-\d\d\b/)
  if(iso)date=iso[0]
  else if(/\b(tomorrow|tmrw|tomoro)\b/i.test(text))date=day(posted+24*hour)
  else if(/\b(today|tonight)\b/i.test(text))date=day(posted)
  else {
    const m=text.match(/\b([012]?\d|3[01])(?:st|nd|rd|th)?[ -]+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i)
    if(!m)return
    const mm='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(m[2].toLowerCase())+1
    const year=Number(day(posted).slice(0,4))+(mm===1&&day(posted).slice(5,7)==='12'?1:0)
    date=year+'-'+String(mm).padStart(2,'0')+'-'+m[1].padStart(2,'0')
  }
  const ts=Date.parse(date+'T'+String(Number(tm[1])%12+(/pm/i.test(tm[3])?12:0)).padStart(2,'0')+':'+(tm[2]||'00')+':00+05:30')
  if(Number.isFinite(ts)&&day(ts)===date)return ts
}

// Accept labelled sale posts and common short forms. Skip ambiguous records.
export function parse(item,now=Date.now()){
  const d=item.data
  if(!d||!['t1','t3'].includes(item.kind)||d.removed_by_category||d.banned_by||d.over_18||
    !/^[\w-]{3,20}$/.test(d.author||'')||!/^t[13]_[a-z0-9]{1,15}$/.test(d.name))return
  const path=d.permalink
  if(!/^\/r\/\w+\/comments\/[a-z0-9]+\/[\w-]*\/([a-z0-9]+\/?)?$/.test(path))return
  const posted=d.created_utc*1000
  if(!(posted>now-96*hour&&posted<=now))return
  const text=[d.title,d.selftext,d.body,d.link_flair_text].filter(Boolean).join('\n')
  if(/\b(sold|closed|expired|wtb|looking for|buying|concert|cricket|ipl|wanted|need tickets|no longer available)\b|\[(removed|deleted)\]/i.test(text)||
     !/\b(selling|sell|wts|for sale|giving away|giveaway|available)\b/i.test(text))return
  const field=key=>clean(text.match(new RegExp('(?:^|[\\n|,])\\s*(?:'+key+')\\s*[:–-]\\s*([^|,\\n]+)','i'))?.[1]||'')
  const venue=field('theatre|theater|cinema|venue|location')||text.match(/\b(AMB(?: Cinemas)?|Prasads(?: PCX)?|Allu Cinemas|PVR Nexus Koramangala|VR Bengaluru)\b/i)?.[1]
  const movie=field('movie|film')||text.match(/^(?:selling|wts)\s+(?:\d{1,2}\s+)?(.{1,60}?)\s+(?:movie\s+)?(?:tickets?|tix)\b/im)?.[1]
  if(!movie||!venue||movie.length>80||venue.length>100||/https?[:/]|www\.|@|[0-9]{9}|[<>]|\b(extra tickets|movie tickets)\b/i.test(movie+' '+venue))return
  if(/^(?:my|two|extra|for|a|these|movie|film|the)\b$/i.test(movie)||/^\d+$/.test(movie))return
  const cityFlags=[/\b(hyd|hyderabad|gachibowli|prasads|allu cinemas|amb cinemas)\b/i,/\b(blr|bangalore|bengaluru|koramangala)\b/i].map(re=>re.test(text))
  if(cityFlags[0]===cityFlags[1])return
  const city=pilot[cityFlags.indexOf(true)]
  const ts=showtime(text,posted)
  const qty=int(text,/\b(\d{1,2})\s*(?:tickets?|tix|seats?)\b/i)||int(text,/(?:tickets|qty|quantity|seats)\s*[:–-]\s*(\d+)/i)||int(text,/(?:selling|wts)\s+(\d+)\b/i)
  if(!(ts>now&&ts<now+31*24*hour&&qty>=1&&qty<=20))return
  const amounts=text.replace(/(\d),(?=\d{3}\b)/g,'$1')
  const each=int(amounts,/(?:asking|selling(?: for)?|price)\s*[:–-]?\s*(?:rs\.?|₹)?\s*(\d+)\s*(?:each|per ticket)\b/i)
  const total=int(amounts,/(?:asking|selling for|giving both for|total)\s*[:–-]?\s*(?:rs\.?|₹)?\s*(\d+)(?=\s*(?:total|for both|$|[|!]|[.](?!\d)))/im)
  const original=int(amounts,/(?:original|face value)\s*[:–-]?\s*(?:rs\.?|₹)?\s*(\d+)\s*(?:each|per ticket)\b/i)||null
  const price=Number.isFinite(each)?each:Number.isFinite(total)&&total%qty===0&&(!/\bboth\b/i.test(text)||qty===2)?total/qty:null
  if(price>50000||original>50000||(original!=null&&price>original))return
  const find=values=>values.find(v=>new RegExp('\\b'+v+'\\b','i').test(text))||''
  return {key:d.name,path,handle:d.author,city,movie:clean(movie),theatre:clean(venue),language:find(languages),format:find(formats),
    show:new Date(ts).toISOString(),posted:new Date(posted).toISOString(),qty,price,original}
}

export async function collect(sources,read,now=Date.now()){
  const offers=new Map()
  for(const source of sources){
    const [sub,thread]=source.split('/')
    if(!/^\w{2,30}(\/[a-z0-9]+)?$/.test(source))throw Error('Invalid source')
    let after=''
    for(let i=0;i<10;i++){
      const page=await read('/r/'+sub+(thread?'/comments/'+thread+'?sort=new&depth=1':'/new?')+'&limit=100&raw_json=1'+after)
      const listing=thread?page[1]:page
      if(!Array.isArray(listing?.data?.children))throw Error('Unexpected listing format')
      const items=listing.data.children
      for(const item of items){
        if(item.data?.subreddit?.toLowerCase()!==sub.toLowerCase())continue
        const r=parse(item,now)
        if(!r)continue
        const id=[r.handle.toLowerCase(),r.city,normal(r.movie),normal(r.theatre),r.show].join('|')
        if(!offers.has(id)||offers.get(id).posted<r.posted)offers.set(id,r)
      }
      if(thread||!listing.data.after||items.at(-1)?.data.created_utc*1000<now-96*hour)break
      after='&after='+encodeURIComponent(listing.data.after)
    }
  }
  return [...offers.values()]
}

async function run(env){
  const {REDDIT_APPROVED,REDDIT_SOURCES,REDDIT_AGENT,REDDIT_CLIENT_ID,REDDIT_CLIENT_SECRET,GS_SUPABASE_URL,GS_SERVICE_KEY}=env
  if(REDDIT_APPROVED!=='yes'||![REDDIT_SOURCES,REDDIT_AGENT,REDDIT_CLIENT_ID,REDDIT_CLIENT_SECRET,GS_SERVICE_KEY].every(Boolean)||
     !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(GS_SUPABASE_URL))throw Error('Reddit importer disabled. See cloud/SEATS.md.')
  async function request(url,options){
    const response=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(15000)})
    if(!response.ok)throw Error('Feed request failed with status '+response.status)
    return response
  }
  const headers={'User-Agent':REDDIT_AGENT}
  const auth=await request('https://www.reddit.com/api/v1/access_token',{method:'POST',
    headers:{...headers,Authorization:'Basic '+Buffer.from(REDDIT_CLIENT_ID+':'+REDDIT_CLIENT_SECRET).toString('base64')},
    body:new URLSearchParams({grant_type:'client_credentials'})})
  const token=(await auth.json()).access_token
  if(!token)throw Error('Missing OAuth token')
  const items=await collect(REDDIT_SOURCES.split(',').map(s=>s.trim()),async path=>{
    await new Promise(r=>setTimeout(r,1200))
    const res=await request('https://oauth.reddit.com'+path,{headers:{...headers,Authorization:'Bearer '+token}})
    if(Number(res.headers.get('x-ratelimit-remaining')??10)<2)throw Error('Rate limit reached')
    return res.json()
  })
  await request(GS_SUPABASE_URL+'/rest/v1/rpc/gs_seats_refresh',{method:'POST',headers:{apikey:GS_SERVICE_KEY,
    ...(GS_SERVICE_KEY.startsWith('eyJ')?{Authorization:'Bearer '+GS_SERVICE_KEY}:{}),'Content-Type':'application/json'},body:JSON.stringify({items})})
  console.log('Refreshed '+items.length+' listings')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run(process.env)
