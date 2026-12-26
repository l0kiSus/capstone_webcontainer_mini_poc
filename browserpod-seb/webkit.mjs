import { webkit } from 'playwright'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { release, platform } from 'node:os'
import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

const origin = 'http://127.0.0.1:8787'
const controlsOnly = process.argv.includes('--controls')
const browser = await webkit.launch()
const report = {
  os: platform() + ' ' + release(),
  playwright: createRequire(import.meta.url)('playwright/package.json').version,
  webkit: browser.version(),
  runs: {}
}
console.log(report)

async function run(suite, mode, profile='temporary') {
  const context = profile==='persistent' ? await webkit.launchPersistentContext('') : await browser.newContext()
  const page = context.pages()[0] || await context.newPage()
  const name = [suite,mode,profile].join('-')
  const run = report.runs[name] = {errors:[]}
  page.on('pageerror', error=>run.errors.push(error.message))
  page.on('console', message=>{
    if (message.type()==='error') run.errors.push(message.text().replace(/\/run\/[a-f0-9-]+/g,'/run/[id]').slice(0,350))
  })
  page.on('requestfailed', request=>{
    const url = new URL(request.url())
    run.errors.push(url.origin + url.pathname.replace(/\/run\/.*/, '/run/[id]') + ' ' + request.failure()?.errorText)
  })
  page.on('response',response=>{
    if (response.request().method()==='POST' && response.url().startsWith(origin+'/run/')) run.verificationHTTP=response.status()
  })
  try {
    if (profile==='simulated-no-opfs') {
      // Test-only feature absence control. This does not change the SDK or lab.
      await page.addInitScript(()=>{delete StorageManager.prototype.getDirectory})
    }
    await page.goto(origin)
    const phase = page.locator('#phase')
    await page.locator('#go:enabled').waitFor({timeout:90000})
    await page.selectOption('#suite',suite)
    await page.click('#go')
    await phase.filter({hasText:/^(Complete|Stopped at|Verification blocked)/}).waitFor({timeout:360000})
    run.phase = await phase.innerText()
    if (suite==='frontend' && run.phase==='Complete') {
      const app = page.frameLocator('iframe.live')
      const total = app.locator('#total')
      run.totals = [await total.innerText()]
      for (const [control,expected] of [[app.locator('#more'),'$72'],[page.locator('#edit'),'$48'],[app.locator('#less'),'$36']]) {
        await control.click({timeout:8000})
        await total.filter({hasText:expected}).waitFor({timeout:10000})
        run.totals.push(await total.innerText())
      }
    }
  } catch (error) {
    run.errors.push(error.message.slice(0,500))
  } finally {
    try {
      run.dashboard = JSON.parse(await page.locator('textarea').inputValue({timeout:3000}))
      for (const [test,result] of Object.entries(run.dashboard.results)) {
        if (result.status!=='Supported' && result.status!=='Not tested') console.log(test,result.status,result.details.slice(0,200))
      }
    } catch (error) {run.errors.push(error.message.slice(0,250))}
    console.log(name,run.phase,run.verificationHTTP,run.totals,run.errors.slice(0,4))
    await context.close()
  }
}

try {
  for (const mode of controlsOnly ? ['none'] : ['none','js']) {
    const server = spawn(process.execPath,['server.mjs'],{
      cwd:new URL('.',import.meta.url),stdio:['ignore','pipe','inherit'],
      env:{...process.env,MODE:mode,ORIGIN:origin,BIND:'127.0.0.1',
        SEB_BEK:randomBytes(32).toString('hex'),SEB_CK:randomBytes(32).toString('hex')}
    })
    try {
      const started = await Promise.race([once(server.stdout,'data').then(()=>true),once(server,'exit').then(()=>false)])
      if (!started) throw Error('Lab failed to start. Check port 8787.')
      if (controlsOnly) {
        await Promise.all(['baseline','frontend'].map(suite=>run(suite,mode,'simulated-no-opfs')))
      } else if (mode==='none') {
        await Promise.all([run('baseline',mode),run('frontend',mode),run('frontend',mode,'persistent')])
        await run('frontend',mode,'simulated-no-opfs')
      } else await run('frontend',mode)
    } finally {
      if (server.exitCode===null && server.signalCode===null) {
        const stopped = once(server,'exit')
        server.kill()
        await stopped
      }
    }
  }
  const filename = controlsOnly ? 'webkit-controls.json' : 'webkit-results.json'
  await writeFile(new URL(filename,import.meta.url),JSON.stringify(report,null,2)+'\n')
} finally {
  await browser.close()
}
