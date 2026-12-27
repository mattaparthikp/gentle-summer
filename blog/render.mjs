import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const posts=JSON.parse(read('posts.json'))
const path=p=>'blog-'+p.slug+'.html'
const checked=p=>new Date(p.checked+'T00:00Z').toLocaleDateString('en-GB',{dateStyle:'medium',timeZone:'UTC'})
const labels=p=>`<div class="labels"><b>${escape(p.type)}</b> · ${p.topics.map(escape).join(' · ')}</div>`
const art=p=>p.art?read(p.art+'.svg'):''
for(const p of posts){
  if(p.topics.includes('Travel')){
    assert(p.question?.trim().endsWith('?'),'Start with a question about the traveller’s plans')
  }
  if(p.question)p.title=p.question+' '+p.title
  assert(/^[a-z0-9-]+$/.test(p.slug)&&(!p.art||/^[a-z0-9-]+$/.test(p.art)))
  assert(['Offer','Referral','Guide'].includes(p.type))
  assert(p.type!=='Referral'||p.disclosure?.trim(),'Explain the publisher benefit')
  assert(p.sources.every(([,url])=>new URL(url).protocol==='https:'))
}
assert.equal(new Set(posts.map(p=>p.slug)).size,posts.length)

// Public topic listings double as offline destinations for the trip switcher.
export const travelTopics=[
  ['bus','Travelling by bus?','ride','Bus tickets','Bus offers',['bus','bus ticket','bus tickets']],
  ['hotels','Staying at a hotel?','hotel','Hotels','Stay offers',['hotels','hotel','stay','stays']],
  ['movies','Seeing a movie?','movie','Movies','Movie offers',['movies','movie','movie tickets','cinema']],
  ['dining','Dining out?','food','Dining','Dining offers',['food','dining','dining out','restaurants']],
  ['activities','Planning an activity?','activity','Activities','Activity offers',['activities','activity','experiences']]
].map(([slug,question,icon,label,link,tags])=>({href:'offers-'+slug+'.html',question,icon,label,link,tags}))
const topicTitle=t=>'Offers for '+t.label.toLowerCase()
export const pageNames=['seats.html','blog.html',...posts.map(path),...travelTopics.map(t=>t.href)]
assert.equal(new Set(pageNames).size,pageNames.length)

function listing(topic){
  const items=topic?posts.filter(p=>p.topics.some(t=>topic.tags.includes(t.trim().toLowerCase()))):posts
  const links=[{href:'blog.html',label:'All'},...travelTopics].map(t=>
    `<a href="${t.href}" ${t.href===(topic?.href||'blog.html')?'aria-current="page"':''}>${escape(t.label)}</a>`).join('')
  return `<h1>${topic?escape(topicTitle(topic)):'Offers &amp; guides'}</h1>
    <nav class="topics" aria-label="Offer categories">${links}</nav>
    <div class="stories">${items.map(card).join('')||'<section class="no-posts"><h2>No offers here yet</h2><p>New posts in this category will appear here.</p><a href="blog.html">Browse all offers →</a></section>'}</div>`
}

function card(p){
  return `<a class="story" href="${path(p)}">${art(p)}
    <div class="copy">${labels(p)}<h2>${escape(p.title)}</h2>
    <p>${escape(p.summary)}</p><div class="byline"><span>Read post →</span><time datetime="${p.checked}">${checked(p)}</time></div></div></a>`
}
function article(p){
  return `<nav><a href="blog.html">← All posts</a><time datetime="${p.checked}">Checked ${checked(p)}</time></nav>
    <article>${art(p)}<div class="body">${labels(p)}
    <h1>${escape(p.title)}</h1>
    <p>${escape(p.benefit||p.summary)}</p>
    ${p.disclosure?`<p class="disclosure"><strong>What we get</strong> ${escape(p.disclosure)}</p>`:''}
    ${p.code?`<div class="ticket"><div><small>${escape(p.type)} code</small><code>${escape(p.code)}</code></div>
      <button type="button" hidden aria-live="polite">Copy code</button></div>`:''}
    <ol>${p.steps.map(([title,detail])=>`<li><h2>${escape(title)}</h2><p>${escape(detail)}</p></li>`).join('')}</ol>
    <p class="note">${escape(p.note)}</p>
    <footer>Sources ${p.sources.map(([name,url])=>`<a href="${escape(url)}" rel="noopener noreferrer">${escape(name)}</a>`).join('')}</footer>
    </div></article>`
}

// Render pages independently of the private notebook, sign-in and client-side routing.
export function blogPages(shell,project,key){
  const brand=shell.match(/<header class="mast">[\s\S]*?<\/header>/)[0]
    .replace('#/travel/all','./#/travel')
    .replace('<small>Travel</small>','<small>Public</small>').replace('</header>','<a href="./#/travel/all">Personal →</a></header>')
  const tabs=seats=>`<nav id="sectionNav" aria-label="Public">
    <a href="blog.html" ${seats?'':'aria-current="page"'}>Blog</a>
    <a href="seats.html" ${seats?'aria-current="page"':''}>Spare Seats</a></nav>`
  const theme=`<script>try{if(localStorage.getItem('marginalia.theme')==='dark')document.documentElement.dataset.theme='dark'}catch{}</script>`
  const pages={}
  for(const filename of pageNames){
    if(filename==='seats.html'){
      const asset=name=>shell.split('\n').find(line=>line.includes('"'+name+'?v='))
      pages[filename]=`<!doctype html><html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<title>Spare Seats · Gentle Summer</title>
<link rel="icon" href="icon-192.png">
${project?`<meta name="seat-feed" content="${project}/rest/v1/rpc/gs_seats" data-key="${key}">`:''}
${['drift.css','travel.css','summer-controls.css','spare-seats.css','places.css'].map(asset).join('\n')}
<style>
body:has(.ss) .mast,body:has(.ss) #sectionNav,.ss{max-width:620px}
.mast>a:last-child{color:var(--sun);font-weight:600;min-height:44px;margin:0}
.ss{padding-bottom:max(env(safe-area-inset-bottom),24px)}
</style>
${theme}</head><body>${brand}${tabs(true)}
<main></main><div id="notice" role="status"></div>
${asset('summer-controls.js')}
${asset('spare-seats.js')}
<script>${read('board.js')}</script></body></html>`
      continue
    }
    const p=posts.find(post=>path(post)===filename)
    const topic=travelTopics.find(t=>t.href===filename)
    const title=escape(p?.title||(topic?topicTitle(topic):'Blog'))+' · Gentle Summer'
    const description=escape(p?.summary||'Travel offers, referral codes and guides from Gentle Summer.')
    const url='https://gentlesummer.com/'+filename
    pages[filename]=`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title><meta name="description" content="${description}">
<link rel="canonical" href="${url}"><meta property="og:title" content="${title}">
<meta property="og:url" content="${url}"><meta property="og:description" content="${description}">
<meta property="og:type" content="${p?'article':'website'}">
${p?[p.type,...p.topics].map(tag=>`<meta property="article:tag" content="${escape(tag)}">`).join('\n'):''}
<link rel="icon" href="icon-192.png">
${shell.match(/<link rel="stylesheet" href="drift.css[^"]*">/)[0]}
<style>${read('style.css')}</style>
${theme}</head><body>${brand}${tabs(false)}<main>
${p?article(p):listing(topic)}
</main>
<script>
const button=document.querySelector('.ticket button')
if(button){
  button.hidden=false
  const code=document.querySelector('code')
  button.onclick=async()=>{
    try{await navigator.clipboard.writeText(code.textContent);button.textContent='Copied'}
    catch{getSelection().selectAllChildren(code);button.textContent='Select & copy'}
    setTimeout(()=>button.textContent='Copy code',2400)
  }
}
</script></body></html>`
  }
  return pages
}
