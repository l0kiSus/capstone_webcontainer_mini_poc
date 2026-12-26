import {createIcons, PanelsTopLeft, ChevronRight, Play, Files, ChevronDown, FolderOpen, Terminal, SquareTerminal, Trash2, Monitor, RotateCw, Maximize2, PanelLeft, ShieldCheck, Shield} from 'lucide'
import {createEditor} from './editor.js'
import {startRuntime} from './runtime.js'
import preview from './preview.html'
import './style.css'

const $ = selector=>document.querySelector(selector)
const status = text=>$('#status').textContent=text
let currentLog = 'terminal'
let errors = 0
let shell
let shellFactory
let startingShell = false

async function startShell() {
  if (!shellFactory || startingShell || $('#terminal').clientHeight===0) return
  startingShell=true
  const message = $('#shellStatus')
  try {
    shell ??= await shellFactory($('#shell'))
    message.hidden=true
    const code = await shell.start()
    log('Shell exited with code '+code+'. Open Terminal to restart.')
  } catch (error) {
    log('Shell: '+error.message,'error')
  } finally {
    startingShell=false
    if (currentLog==='terminal') selectOutput('server')
  }
}

function clearConsole() {
  $('#messages').replaceChildren()
  errors=0
  $('#errors').textContent=''
}

function selectOutput(name) {
  currentLog = name
  $('#center').classList.remove('collapsed')
  for (const target of ['terminal','console','server']) {
    $('#'+target).hidden = name!==target
    $('#'+target+'Tab').classList.toggle('active',name===target)
  }
  if (name==='terminal') {
    startShell()
    $('#shell textarea')?.focus()
  } else {
    const panel = name==='console' ? $('#messages') : $('#server')
    panel.scrollTop=panel.scrollHeight
  }
}
function log(text,kind='',target='server') {
  const panel = target==='console' ? $('#messages') : $('#server')
  const line = document.createElement('div')
  line.className=kind
  line.textContent=text
  panel.append(line)
  if (panel.childElementCount>300) panel.firstChild.remove()
  panel.scrollTop=panel.scrollHeight
}

async function authorize() {
  const mode = document.body.dataset.mode
  const security = window.SafeExamBrowser?.security
  if (mode==='js' && security?.updateKeys && !(security.browserExamKey && security.configKey)) {
    await new Promise((resolve,reject)=>{
      const timer = setTimeout(()=>reject(Error('SEB did not return verification data.')),5000)
      security.updateKeys(()=>{clearTimeout(timer);resolve()})
    })
  }
  const evidence = mode==='js' ? {bek:security?.browserExamKey,ck:security?.configKey} : {}
  const response = await fetch(location.pathname,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(evidence)
  })
  if (!response.ok) throw Error(await response.text())
  return response.json()
}

function setupControls() {
  $('#folder').onclick = ()=>{
    $('nav').hidden=!$('nav').hidden
    $('#folder').setAttribute('aria-expanded',String(!$('nav').hidden))
  }
  $('#explorer').onclick=()=>$('#workspace').classList.toggle('hideTree')
  $('#expand').onclick=()=>$('#workspace').classList.toggle('expanded')
  $('#terminalTab').onclick=()=>selectOutput('terminal')
  $('#consoleTab').onclick=()=>selectOutput('console')
  $('#serverTab').onclick=()=>selectOutput('server')
  $('#collapse').onclick=()=>{
    if (!$('#center').classList.toggle('collapsed')) selectOutput(currentLog)
  }
  new ResizeObserver(()=>startShell()).observe($('#shell'))
  $('#clear').onclick=()=>{
    if (currentLog==='console') clearConsole()
    if (currentLog==='server') $('#server').replaceChildren()
    if (currentLog==='terminal') shell?.clear()
  }
}

function createPreview() {
  let frame, bundle, ready=false
  const input = $('#expression')
  $('#prompt').onsubmit=event=>{
    event.preventDefault()
    const expression = input.value.trim()
    if (!expression || !ready) return
    log(expression,'command','console')
    input.value=''
    frame.contentWindow.postMessage({channel:'expression',expression},'*')
  }
  function publish() {
    frame.contentWindow.postMessage({channel:'project',...bundle},'*')
  }
  window.addEventListener('message',event=>{
    if (event.source!==frame?.contentWindow || event.data?.channel!=='preview') return
    const {type,text}=event.data
    if (type==='ready') {
      ready=true
      input.disabled=false
      publish()
      return
    }
    if (type==='clear') return clearConsole()
    if (!['log','info','debug','warn','error','result'].includes(type)) return
    if (type==='error') {
      $('#errors').textContent=String(++errors)
      if (!$('#shell').contains(document.activeElement)) selectOutput('console')
    }
    log(text,type,'console')
  })
  function display(next,force=false) {
    const previous = bundle?.files
    bundle = next
    if (force || !frame || previous['index.html']!==next.files['index.html'] || previous['main.js']!==next.files['main.js']) {
      ready=false
      input.disabled=true
      clearConsole()
      frame=document.createElement('iframe')
      frame.title='Workshop tickets preview'
      frame.sandbox='allow-scripts'
      frame.srcdoc=preview
      $('#screen').replaceChildren(frame)
    } else if (ready) publish()
  }
  $('#refresh').onclick=()=>{if(bundle) display(bundle,true)}
  return display
}

async function openProject() {
  const {starter,mode,dependency,react}=await authorize()
  const verified = mode!=='none'
  $('#verification').classList.toggle('verified',verified)
  $('#verification').innerHTML=verified ? '<i data-lucide="shield-check"></i>SEB verified' : '<i data-lucide="shield"></i>Demo mode'
  createIcons({icons:{PanelsTopLeft,ChevronRight,Play,Files,ChevronDown,FolderOpen,Terminal,SquareTerminal,Trash2,Monitor,RotateCw,Maximize2,PanelLeft,ShieldCheck,Shield}})
  $('#gate').hidden=true
  $('main').hidden=false
  setupControls()
  const display = createPreview()
  const files = {...starter}
  if (react) {
    $('.project strong').textContent='React · Workshop tickets'
    $('#source').textContent='Waiting for Vite'
    $('#run').disabled=true
    selectOutput('server')
  } else display({files:{...files},dependency})
  let sync, debounce, watchdog, failed=false, force=false
  let pending=false, writing=false, live=false
  function fail(error) {
    if (failed) return
    failed=true
    clearTimeout(watchdog)
    status('Runtime stopped · Local preview')
    $('#source').textContent='Local preview'
    if (!shellFactory) $('#shellStatus').textContent='BrowserPod unavailable. See Server for details.'
    selectOutput('server')
    log(error.message || String(error),'error')
    log('Reload the workspace to retry BrowserPod. Copy your changes first.')
    if (react) {
      status('Vite stopped')
      $('#source').textContent='Vite offline'
      $('#run').disabled=true
      return
    }
    $('#run').disabled=false
    display({files:{...files},dependency},true)
  }
  function awaitPreview() {
    clearTimeout(watchdog)
    watchdog=setTimeout(()=>fail(Error('Dev server did not return the preview.')),react ? 120000 : 30000)
  }
  function receive(bundle) {
    if (react && bundle.error) {
      clearTimeout(watchdog)
      log(bundle.error,'error','console')
      selectOutput('console')
      status('Vite error · edit to retry')
      $('#run').disabled=false
      return
    }
    if (failed || pending || Object.keys(bundle.files).some(name=>bundle.files[name]!==files[name])) return
    clearTimeout(watchdog)
    if (react) bundle.runtime=react.runtime
    display(bundle,force || bundle.reason==='full-reload')
    if (react) log('Vite · '+bundle.reason,'success')
    else if (!live || force) log('Preview updated · localhost:3000','success')
    live=true
    force=false
    $('#source').textContent=react?'Vite · :5173 · '+bundle.reason:'BrowserPod · :3000'
    status('Synced to BrowserPod')
    $('#run').disabled=false
  }
  async function flush() {
    if (!sync || writing || failed) return
    writing=true
    try {
      while (pending) {
        pending=false
        status('Syncing files…')
        awaitPreview()
        await sync({...files})
      }
    } catch (error) {fail(error)}
    finally { writing=false }
  }
  function change(name,code) {
    files[name]=code
    pending=true
    clearTimeout(debounce)
    debounce=setTimeout(()=>{
      if (!react && (!live || failed)) display({files:{...files},dependency})
      flush()
    },450)
  }
  function run() {
    if (react && (!sync || failed)) return
    clearTimeout(debounce)
    if (failed || !sync) {
      display({files:{...files},dependency},true)
      log('Reloaded local preview. BrowserPod is '+(failed?'unavailable.':'starting.'))
      return
    }
    $('#run').disabled=true
    log('Running workshop-tickets…')
    force=true
    pending=true
    flush()
  }
  $('#run').onclick=run
  createEditor(files,change,run)
  log('Opening workshop-tickets · '+Object.keys(files).length+' files')
  log('Starting BrowserPod…')
  try {
    sync=await startRuntime({files:{...files},log,status,receive,fail,react,onShellReady:create=>{
      shellFactory=create
      startShell()
    }})
    if (failed) return
    status('Connecting preview…')
    awaitPreview()
    await flush()
  } catch (error) {fail(error)}
}

openProject().catch(error=>{
  $('main').hidden=true
  const gate=$('#gate')
  gate.hidden=false
  gate.textContent='Unable to open workspace · '+error.message+' '
  const link=document.createElement('a')
  link.href='/'
  link.textContent='Retry'
  gate.append(link)
})
