import dev from './guest/dev.cjs'
import watcher from './guest/watch.cjs'

function timeout(task,ms,stage) {
  let timer
  const deadline = new Promise((_,reject)=>{
    timer = setTimeout(()=>reject(Error(stage+' timed out. Reload to retry.')),ms)
  })
  return Promise.race([task,deadline]).finally(()=>clearTimeout(timer))
}

export async function startRuntime({files,log,status,receive,fail,onShellReady,react}) {
  if (!crossOriginIsolated || !window.SharedArrayBuffer || !WebAssembly.Memory.prototype.toResizableBuffer) {
    throw Error('Shared WebAssembly memory is unavailable. Check isolation and browser version.')
  }
  status('Starting BrowserPod')
  const {BrowserPod} = await timeout(import('https://rt.browserpod.io/5.0.0/browserpod.js'),45000,'SDK import')
  const network = await BrowserPod.createFetchNetwork({fetch:BrowserPod.opinionatedFetch})
  const pod = await timeout(BrowserPod.boot({network}),90000,'BrowserPod')
  log('BrowserPod ready · Node.js 22','success')
  async function write(name,text) {
    const file = await pod.createFile('/home/user/'+name,'utf-8')
    try { await file.write(text) } finally { await file.close() }
  }
  let revision = 0
  async function sync(snapshot) {
    for (const [name,code] of Object.entries(snapshot)) await write(name,code)
    await write('.revision',String(++revision))
  }
  if (react) {
    status('Staging npm packages')
    await write('dev.mjs',react.dev)
    await write('unpack.cjs',react.unpack)
    await write('packages.txt',react.packages)
  } else {
    await write('dev.cjs',dev)
    await write('watch.cjs',watcher)
  }
  await sync(files)
  onShellReady(async container=>{
    const terminal = await pod.createDefaultTerminal(container)
    return {
      start:()=>Promise.resolve(pod.run('bash',['--noprofile','--norc','-i'],{
        terminal,echo:false,env:['PS1=\\w $ ']
      })),
      clear:()=>{
        // BrowserPod 5 exposes xterm. Keep the active prompt and unfinished command.
        terminal.xterm.clear()
        terminal.xterm.focus()
      }
    }
  })
  function terminal(onLine) {
    let partial = ''
    const decoder = new TextDecoder()
    return pod.createCustomTerminal({cols:160,rows:30,onOutput(bytes) {
      partial += decoder.decode(bytes.slice(),{stream:true})
      const lines = partial.split('\n')
      partial = lines.pop()
      for (const line of lines) {
        const clean = line.replace(/\x1b\[[0-9;?]*[a-zA-Z]/g,'').trim()
        if (clean) onLine(clean)
      }
    }})
  }
  if (react) {
    log('Restoring pinned React and Vite packages…')
    const output=await terminal(line=>log(line))
    const unpack=pod.run('node',['unpack.cjs'],{terminal:output,echo:false})
    if (await timeout(Promise.resolve(unpack),120000,'Package restore')) throw Error('Package restore failed')
    status('Starting Vite')
    log('npm run dev','command')
    const channel=await terminal(line=>{
      if (!line.startsWith('AEGIS:')) return log(line)
      try {
        const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(line.slice(6)),c=>c.charCodeAt(0))))
        if (Number(data.revision)===revision) receive(data)
      } catch (error) {fail(error)}
    })
    supervise(pod.run('npm',['--offline','--update-notifier=false','run','dev'],{terminal:channel,echo:false}),'Vite')
    return sync
  }
  status('Installing packages')
  log('npm install','command')
  const output = await terminal(line=>log(line))
  const install = pod.run('npm',['install','--no-audit','--no-fund','--ignore-scripts','--fetch-retries=0','--no-progress','--update-notifier=false'],{terminal:output,echo:false})
  const code = await timeout(Promise.resolve(install),120000,'npm install')
  if (code!==0) throw Error('npm install failed with exit code '+code)
  status('Starting server')
  log('npm run dev','command')
  let ready
  const listening = new Promise(resolve=>{ready=resolve})
  const server = await terminal(line=>{
    log(line)
    if (line.startsWith('Listening on ')) ready()
  })
  function supervise(process,name) {
    Promise.resolve(process).then(code=>fail(Error(name+' stopped with exit code '+code)),fail)
  }
  supervise(pod.run('npm',['--offline','--update-notifier=false','run','dev'],{terminal:server,echo:false}),'Dev server')
  await timeout(listening,45000,'Dev server')
  const bridge = await terminal(line=>{
    try {
      const bytes = Uint8Array.from(atob(line),c=>c.charCodeAt(0))
      const bundle = JSON.parse(new TextDecoder().decode(bytes))
      if (Number(bundle.revision)===revision) receive(bundle)
    } catch (error) {
      log('Preview bridge: '+error.message+' '+line.slice(0,100),'error')
    }
  })
  supervise(pod.run('node',['watch.cjs'],{terminal:bridge,echo:false}),'Preview bridge')
  return sync
}
