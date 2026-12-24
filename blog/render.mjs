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
    assert(['ride','hotel','place','activity','plane'].includes(p.icon),'Choose a matching travel icon')
  }
  if(p.question)p.title=p.question+' '+p.title
  assert(/^[a-z0-9-]+$/.test(p.slug)&&(!p.art||/^[a-z0-9-]+$/.test(p.art)))
  assert(['Offer','Referral','Guide'].includes(p.type))
  assert(p.type!=='Referral'||p.disclosure?.trim(),'Explain the publisher benefit')
  assert(p.sources.every(([,url])=>new URL(url).protocol==='https:'))
}
assert.equal(new Set(posts.map(p=>p.slug)).size,posts.length)

export const pageNames=['blog.html',...posts.map(path)]
const travel=posts.find(p=>p.topics.includes('Travel'))
export const travelLink=travel&&{href:path(travel),icon:travel.icon,text:travel.linkText?travel.question+' '+travel.linkText:travel.title}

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
export function blogPages(shell){
  const brand=shell.match(/<header class="mast">[\s\S]*?<\/header>/)[0]
    .replace('#/travel/all','blog.html').replace('Gentle Summer home','Blog home')
    .replace('<small>Travel</small>','<small>Blog</small>').replace('</header>','<a href="./#/travel/all">Travel →</a></header>')
  const pages={}
  for(const p of [null,...posts]){
    const filename=p?path(p):'blog.html'
    const title=escape(p?.title||'Blog')+' · Gentle Summer'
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
</head><body>${brand}<main>
${p?article(p):`<h1>Offers &amp; guides</h1><div class="stories">${posts.map(card).join('')}</div>`}
</main>
<script>
try{if(localStorage.getItem('marginalia.theme')==='dark')document.documentElement.dataset.theme='dark'}catch{}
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
