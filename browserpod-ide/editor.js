import * as monaco from 'monaco-editor/esm/vs/editor/edcore.main.js'
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js'
import 'monaco-editor/esm/vs/basic-languages/html/html.contribution.js'
import 'monaco-editor/esm/vs/basic-languages/css/css.contribution.js'

window.MonacoEnvironment = {
  getWorker:()=>new Worker('/sw.js')
}

const languages = {jsx:'javascript',js:'javascript',html:'html',css:'css',json:'javascript'}
const labels = {jsx:'⚛',js:'JS',html:'<>',css:'#',json:'{}'}
const extension = name=>name.split('.').pop()

function fileButton(name) {
  const button = document.createElement('button')
  const icon = document.createElement('span')
  icon.className = 'fileIcon '+extension(name)
  icon.textContent = labels[extension(name)]
  button.append(icon,name)
  return button
}

export function createEditor(files,onChange,onRun) {
  const models = new Map()
  const views = new Map()
  const buttons = new Map()
  const tabs = document.querySelector('#tabs')
  const nav = document.querySelector('nav')
  const open = new Set(files['App.jsx'] ? ['App.jsx','pricing.js','style.css'] : ['main.js','index.html','style.css'])
  let active
  monaco.editor.defineTheme('aegis',{
    base:'vs-dark',inherit:true,
    rules:[
      {token:'keyword',foreground:'C298FF'},
      {token:'string',foreground:'A5DCAB'},
      {token:'number',foreground:'FAB889'},
      {token:'comment',foreground:'828B9F',fontStyle:'italic'},
      {token:'identifier',foreground:'A2D6FF'},
      {token:'delimiter',foreground:'DCD9EC'},
      {token:'tag',foreground:'FF9C96'}
    ],
    colors:{
      'editor.background':'#111319','editor.foreground':'#DADDED',
      'editorLineNumber.foreground':'#676D81','editorLineNumber.activeForeground':'#DED9F8',
      'editor.lineHighlightBackground':'#1C1F29','editor.lineHighlightBorder':'#00000000',
      'editorCursor.foreground':'#C1A1FF','editor.selectionBackground':'#473A70'
    }
  })
  const editor = monaco.editor.create(document.querySelector('#editor'),{
    model:null,theme:'aegis',automaticLayout:true,minimap:{enabled:false},
    fontFamily:'JetBrains, monospace',fontSize:14,lineHeight:23,tabSize:2,
    lineNumbersMinChars:3,padding:{top:15},scrollBeyondLastLine:false,
    stickyScroll:{enabled:false},overviewRulerLanes:0,hideCursorInOverviewRuler:true,
    occurrencesHighlight:'off',
    scrollbar:{verticalScrollbarSize:9,horizontalScrollbarSize:9},
    wordWrap:'on',folding:true,contextmenu:false
  })
  function cursor() {
    const position = editor.getPosition()
    if (position) document.querySelector('#cursor').textContent = 'Ln '+position.lineNumber+', Col '+position.column
  }
  function select(name) {
    if (active) views.set(active,editor.saveViewState())
    active = name
    open.add(name)
    editor.setModel(models.get(name))
    editor.updateOptions({readOnly:name==='package.json'})
    if (views.has(name)) editor.restoreViewState(views.get(name))
    document.querySelector('#language').textContent = name==='package.json' ? 'JSON · Read only' : ({jsx:'React JSX',js:'JavaScript',css:'CSS',html:'HTML'})[extension(name)]
    for (const [file,button] of buttons) button.classList.toggle('active',file===name)
    tabs.replaceChildren()
    for (const file of open) {
      const tab = document.createElement('div')
      tab.className = 'tab'+(file===active?' active':'')
      const button = fileButton(file)
      button.onclick = ()=>select(file)
      tab.append(button)
      if (open.size>1) {
        const close = document.createElement('button')
        close.className='close'
        close.textContent='×'
        close.setAttribute('aria-label','Close '+file)
        close.onclick=()=>{
          open.delete(file)
          select(file===active ? [...open].at(-1) : active)
        }
        tab.append(close)
      }
      tabs.append(tab)
    }
    tabs.querySelector('.active').scrollIntoView({inline:'nearest',block:'nearest'})
    cursor()
    editor.focus()
  }
  for (const [name,code] of Object.entries(files)) {
    const model = monaco.editor.createModel(code,languages[extension(name)],monaco.Uri.file('/workshop-tickets/'+name))
    model.updateOptions({tabSize:2,insertSpaces:true})
    model.onDidChangeContent(()=>onChange(name,model.getValue()))
    models.set(name,model)
    const button = fileButton(name)
    button.onclick=()=>select(name)
    buttons.set(name,button)
    nav.append(button)
  }
  editor.onDidChangeCursorPosition(cursor)
  editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,onRun)
  editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS,onRun)
  document.fonts.ready.then(()=>monaco.editor.remeasureFonts())
  select([...open][0])
}
