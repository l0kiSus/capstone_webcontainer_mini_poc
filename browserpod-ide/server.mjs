import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { verify } from '../browserpod-seb/verify.mjs'

const mode = process.env.MODE || 'none'
const port = Number(process.env.PORT || 8787)
const host = '127.0.0.1:' + port
const origin = 'http://' + host
const keys = {bek:process.env.SEB_BEK, ck:process.env.SEB_CK}
if (!['none','headers','js'].includes(mode)) throw Error('Invalid MODE')
if (mode !== 'none' && ![keys.bek,keys.ck].every(key=>/^[a-f0-9]{64}$/i.test(key))) {
  throw Error('Set SEB_BEK and SEB_CK for the selected profile.')
}

const read = name => readFileSync(new URL(name,import.meta.url),'utf8')
const react = process.env.PROJECT==='react' ? await (await import('./react/stage.mjs')).stage() : null
const starter = Object.fromEntries((react ? ['App.jsx','pricing.js','style.css','package.json'] : ['index.html','style.css','main.js','pricing.js','package.json']).map(
  name => [name,read((react && name!=='style.css'?'react/':'starter/')+name)]
))
const html = read('index.html').replace('MODE', mode)
const bundle = await build({
  absWorkingDir: import.meta.dirname,
  entryPoints: {app:'app.js',worker:'monaco-editor/esm/vs/editor/editor.worker.js'},
  bundle:true, minify:true, write:false, outdir:'dist', format:'iife',
  loader:{'.ttf':'dataurl','.woff2':'dataurl','.cjs':'text','.html':'text'}
})
// Use the same permitted paths as the lab. The worker is a dedicated editor worker.
const assets = new Map()
for (const file of bundle.outputFiles) {
  const name = file.path.split(/[\\/]/).pop()
  const path = {'app.js':'/app.js','app.css':'/style.css','worker.js':'/sw.js'}[name]
  if (path) assets.set(path,file.contents)
}

const challenges = new Map()
async function handle(req,res) {
  res.setHeader('Cross-Origin-Opener-Policy','same-origin')
  res.setHeader('Cross-Origin-Embedder-Policy','require-corp')
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('Referrer-Policy','no-referrer')
  function send(status,content,type='text/plain') {
    res.writeHead(status,{'Content-Type':type+'; charset=utf-8'})
    res.end(content)
  }
  if (req.headers.host!==host) return send(400,'Invalid host')
  const path = req.url
  if (req.method==='GET' && assets.has(path)) {
    return send(200,assets.get(path),path.endsWith('.css')?'text/css':'text/javascript')
  }
  if (req.method==='GET' && path==='/') {
    for (const [url,expiry] of challenges) if (expiry<=Date.now()) challenges.delete(url)
    if (challenges.size>=1000) return send(429,'Please try later.')
    const url = '/run/'+randomUUID()
    challenges.set(url,Date.now()+300000)
    res.setHeader('Location',url)
    return send(302,'')
  }
  if (!(challenges.get(path)>Date.now())) return send(404,'Expired session. Reopen the start URL.')
  if (req.method==='GET') return send(200,html,'text/html')
  if (req.method!=='POST' || req.headers.origin!==origin || req.headers['content-type']!=='application/json') {
    return send(403,'Invalid request')
  }
  challenges.delete(path)
  let body = ''
  for await (const chunk of req) {
    body+=chunk
    if (body.length>512) return send(413,'Invalid request')
  }
  if (mode!=='none') {
    const evidence = mode==='headers' ? {
      bek:req.headers['x-safeexambrowser-requesthash'],
      ck:req.headers['x-safeexambrowser-configkeyhash']
    } : JSON.parse(body) || {}
    const result = verify(origin+path,evidence,keys)
    if (result!=='Verified') return send(403,result)
  }
  send(200,JSON.stringify({starter, mode, react, dependency:react ? undefined : read('node_modules/is-number/index.js')}),'application/json')
}

const server = http.createServer((req,res)=>handle(req,res).catch(()=>res.writeHead(400).end()))
server.on('error',error=>{
  console.error(error.code==='EADDRINUSE' ? 'Port in use. Stop the compatibility lab before starting the IDE.' : error.message)
  process.exitCode = 1
})
server.listen(port,'127.0.0.1',()=>console.log('AEGIS IDE · '+origin+'/ · '+mode))

