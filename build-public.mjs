import {blogPages,travelTopics,pageNames} from './blog/render.mjs'
// Build only the browser client. No database, exports, appsettings or server files.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const root=fileURLToPath(new URL('.',import.meta.url))
const src=join(root,'Marginalia','wwwroot'), out=join(root,process.env.GS_TEST_BUILD?'dist-cloud-test':'dist')
// Number releases from the Pages parent. Retrying a build before a push is idempotent.
function nextRelease(){
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
  const base=git('rev-parse','--verify','refs/remotes/origin/gh-pages')
  if(base==='f7548f4276fb944ef91a69f1a9672569337a3ce0')return 'v1.0.0' // Last unnumbered release
  if(base==='f2bbb3a64a8528ea3a51baef68509ec9a6288e16')return 'v2.0.0' // Drifted launch
  const previous=git('show',base+':index.html').match(/<meta name="app-version" content="v(\d+\.\d+)\.(\d+)">/)
  assert(previous,'Missing production version. Check origin/gh-pages before releasing.')
  return 'v'+previous[1]+'.'+(Number(previous[2])+1)
}
const args=process.argv.slice(2)
assert(!args.length || (args.length===1 && args[0]==='--release'),'Usage: node build-public.mjs [--release]')
const release=args.length ? nextRelease() : null
let html=readFileSync(join(src,'index.html'),'utf8')
// Only browser-safe Supabase keys belong in the public client.
let accountBundle
const project=process.env.GS_SUPABASE_URL||''
const key=process.env.GS_PUBLISHABLE_KEY||''
if(release)assert(project&&key&&!process.env.GS_TEST_BUILD&&key!=='sb_publishable_testing','Release requires production Supabase settings')
if(project||key){
  assert(/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(project)&&/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key),'Invalid public Supabase config')
  const {buildSync}=await import('esbuild')
  const bundle=buildSync({entryPoints:[join(root,'cloud','account.js')],write:false,bundle:true,minify:true,platform:'browser',loader:{'.css':'text'},
    define:{GS_URL:JSON.stringify(project),GS_KEY:JSON.stringify(key)}})
  // Use a virtual entry to keep unbuilt local clients in guest mode.
  accountBundle=bundle.outputFiles[0].text
  html=html.replace('<script src="journal.js">','<script src="account.js"></script>\n<script src="journal.js">')
}
const files=[...html.matchAll(/(?:href|src)="([\w.-]+\.(?:css|js))(\?[^"]*)?"/g)]
assert.equal(files.length,project?30:29,'Review the web asset list before publishing')
// Ship the viewer and worker locally, including in the offline shell.
const pdfRoot=join(root,'node_modules','pdfjs-dist')
const pdfAssets={'pdf-reader.js':'legacy/build/pdf.min.mjs','pdf-worker.js':'legacy/build/pdf.worker.min.mjs','pdf-license.txt':'LICENSE'}
const extras=[...Object.keys(pdfAssets),'app.webmanifest','icon-180.png','icon-192.png','icon-512.png']
const travelMedia=['travel-source-sans-3.woff2','travel-source-sans-3-license.txt',...['coast','city','sky','hills','lake','palms','peaks','temple','falls','dusk','isle','cloud','fuji','santorini'].map(k=>'travel-'+k+'.webp')]
const allowed=new Set([...pageNames,...extras,...travelMedia,'sw.js','index.html','.nojekyll',...files.map(m=>m[1])])
if(existsSync(out))for(const file of readdirSync(out))assert(allowed.has(file),'Unexpected file in dist: '+file)
mkdirSync(out,{recursive:true})
// Ship a self-contained, network-disabled document in an opaque-origin frame.
function vaultFrame(){
  const script=readFileSync(join(root,'vault','ui.js'),'utf8').replaceAll('\r\n','\n')
  const font=readFileSync(join(src,'travel-source-sans-3.woff2')).toString('base64')
  const style=readFileSync(join(root,'vault','style.css'),'utf8').replaceAll('\r\n','\n').replace('FONT_DATA',font)
  const hash=value=>"'sha256-"+createHash('sha256').update(value).digest('base64')+"'"
  const policy=`default-src 'none'; script-src ${hash(script)}; style-src ${hash(style)}; font-src data:; form-action 'none'; base-uri 'none'`
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><style>${style}</style></head><body><main></main><dialog aria-labelledby="heading"></dialog><div id="notice" role="status"></div><script>${script}</script></body></html>`
}
for(const [,name,suffix=''] of files){
  let data=name==='account.js'?accountBundle:readFileSync(join(src,name),'utf8')
  if(name==='places.js'){
    const license=readFileSync(join(root,'node_modules/leaflet/LICENSE'),'utf8')
    const leaflet=readFileSync(join(root,'node_modules/leaflet/dist/leaflet.js'),'utf8').split('//# sourceMappingURL')[0]
    data='/*! '+license+' */\n'+leaflet+'\n'+data
  }
  if(name==='places.css'){
    // Only divIcon markers and zoom controls are used.
    data=readFileSync(join(root,'node_modules/leaflet/dist/leaflet.css'),'utf8').replace(/url\(images\/[^)]+\)/g,'none')+'\n'+data
  }
  if(name==='private-space.js')data=data.replace('/* vault-frame */ null',()=>JSON.stringify(vaultFrame()))
  if(name==='travel.js')data=data.replace('/* blog-link */ null',()=>JSON.stringify(travelTopics))
  assert(!data.includes('/api/state')&&!data.includes('Ticket Bureau'))
  const hash=createHash('sha256').update(data).digest('hex').slice(0,12)
  html=html.replace('"'+name+suffix+'"','"'+name+'?v='+hash+'"')
  writeFileSync(join(out,name),data)
}
const pages=blogPages(html,project,key)
for(const [file,page] of Object.entries(pages))writeFileSync(join(out,file),page)
const label=release || 'Preview '+createHash('sha256').update(html).update(JSON.stringify(pages)).digest('hex').slice(0,7)
const slot='<small class="app-version">Dev</small>'
assert.equal(html.split(slot).length,2,'Expected one version label in Settings')
html=html.replaceAll(slot,`<small class="app-version">${label}</small>`)
         .replace('</head>',`<meta name="app-version" content="${label}">\n</head>`)
writeFileSync(join(out,'index.html'),html)
for(const asset of extras)writeFileSync(join(out,asset),readFileSync(pdfAssets[asset]?join(pdfRoot,pdfAssets[asset]):join(root,'pwa',asset)))
for(const asset of travelMedia)writeFileSync(join(out,asset),readFileSync(join(src,asset)))
const worker=readFileSync(join(root,'pwa','worker.js'),'utf8')
const precache=['index.html',...pageNames,...extras,...travelMedia,...html.matchAll(/(?:href|src)="([\w.-]+\.(?:css|js)\?v=\w+)"/g)].map(x=>typeof x==='string'?x:x[1])
assert.equal(precache.length,1+pageNames.length+extras.length+travelMedia.length+files.length)
const digest=createHash('sha256').update(worker).update(html)
for(const asset of [...pageNames,...extras,...travelMedia])digest.update(readFileSync(join(out,asset)))
const version=digest.digest('hex').slice(0,16)
writeFileSync(join(out,'sw.js'),`const VERSION='${version}', APP_VERSION='${label}', FILES=${JSON.stringify(precache)};\n`+worker)
writeFileSync(join(out,'.nojekyll'),'')
console.log('Public client '+label+' built in dist, '+allowed.size+' files')
