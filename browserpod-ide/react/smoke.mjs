import {chromium} from '../../browserpod-seb/node_modules/playwright/index.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1366,height:850}})
const frame=page.frameLocator('#screen iframe')
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
async function edit(name,code) {
  await page.locator('nav button').filter({hasText:name}).click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText(code)
}
page.on('pageerror',error=>console.log(error.message))
try {
  await page.goto('http://127.0.0.1:8792/')
  await page.locator('#source').filter({hasText:/Vite ·|offline/}).waitFor({timeout:270000})
  console.log(await page.innerText('#server'))
  await frame.locator('#more').click({timeout:8000})
  await frame.locator('#more').click()
  const original=await frame.locator('body').elementHandle()
  await edit('App.jsx',read('App.jsx').replace('Creative Coding','React Lab'))
  await frame.getByText('React Lab').waitFor({timeout:20000})
  assert.equal(await frame.locator('#count').innerText(),'3')
  await edit('pricing.js','export const price = 18')
  await frame.getByText('$54').waitFor({timeout:20000})
  await edit('style.css',read('../starter/style.css')+'\n#total { color: red }')
  await original.ownerFrame().then(f=>f.waitForFunction(()=>getComputedStyle(document.querySelector('#total')).color==='rgb(255, 0, 0)',null,{timeout:20000}))
  assert.ok(await original.evaluate(body=>body===document.body))
  assert.equal(await frame.locator('#count').innerText(),'3')
  console.log('PASS: same document, 3 tickets, $54, red total',await page.innerText('#server'))
  await page.click('#run')
  await frame.getByText('$18').waitFor({timeout:20000})
  console.log('PASS: explicit Run resets state')
  await edit('App.jsx','export default function App() { return <broken')
  await page.locator('#status').filter({hasText:'Vite error'}).waitFor({timeout:15000})
  await edit('App.jsx',read('App.jsx').replace('Creative Coding','Recovered'))
  await frame.getByText('Recovered').waitFor({timeout:20000})
  console.log('PASS: JSX error recovery')
} finally {
  console.log(await page.innerText('#server'),await page.innerText('#messages'))
  await browser.close()
}
