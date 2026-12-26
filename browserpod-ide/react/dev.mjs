import {createServer} from 'vite'
import {transform} from 'sucrase'
import {WebSocket} from 'ws'
import fs from 'node:fs'

const files = ['App.jsx','pricing.js','style.css']
const read = name=>fs.readFileSync(name,'utf8')
const server = await createServer({
  configFile:false, envFile:false, publicDir:false, esbuild:false,
  optimizeDeps:{noDiscovery:true,include:[]},
  server:{host:'127.0.0.1',port:5173,strictPort:true,watch:null},
  plugins:[{
    name:'aegis-jsx',
    transform(code,id) {
      if (!id.endsWith('/App.jsx')) return
      return transform(code,{transforms:['jsx'],production:true}).code+
        '\nif (import.meta.hot) import.meta.hot.accept()'
    }
  }]
})
await server.listen()
console.log('Vite listening on 127.0.0.1:5173')
const socket = new WebSocket('ws://127.0.0.1:5173/?token='+server.config.webSocketToken,'vite-hmr')
const emit = value=>console.log('AEGIS:'+Buffer.from(JSON.stringify(value)).toString('base64'))
let previous = {}
let revision
let queue = Promise.resolve()
async function publish(reason) {
  try {
    const code = async path=>(await server.transformRequest('/'+path)).code
    const app=await code('App.jsx')
    const pricing=await code('pricing.js')
    const css=await code('style.css?direct')
    emit({revision,files:previous,app,pricing,css,reason})
  } catch (error) { emit({revision,error:error.message}) }
}
socket.on('message',raw=>{
  const event=JSON.parse(raw)
  if (event.type==='connected') {
    console.log('Vite HMR connected')
    setInterval(()=>{
      const next=read('.revision')
      if (!next || next===revision) return
      revision=next
      const snapshot=Object.fromEntries(files.map(name=>[name,read(name)]))
      const changed=files.filter(name=>previous[name]!==snapshot[name])
      const initial=!previous['App.jsx']
      previous=snapshot
      if (initial || !changed.length) queue=queue.then(()=>publish(initial?'initial':'run'))
      else for (const name of changed) server.watcher.emit('change',process.cwd()+'/'+name)
    },250)
  } else if (event.type==='update' || event.type==='full-reload') {
    const paths=event.updates?.map(item=>item.path).join(', ')
    console.log('Vite '+event.type+' '+(paths||''))
    queue=queue.then(()=>publish(event.type))
  } else if (event.type==='error') emit({revision,error:event.err.message})
})
socket.on('close',()=>process.exit(1))
