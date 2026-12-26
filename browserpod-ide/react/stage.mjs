import {readdirSync,readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'

export async function stage() {
  const dir = fileURLToPath(new URL('.',import.meta.url))
  const data = {}
  function visit(path) {
    for (const entry of readdirSync(dir+path,{withFileTypes:true})) {
      const name=path+'/'+entry.name
      if (entry.name.startsWith('.') || /\.(map|md|d\.ts)$/.test(name)) continue
      if (entry.isDirectory()) visit(name)
      else if (entry.isFile()) data[name]=readFileSync(dir+name).toString('base64')
    }
  }
  visit('node_modules')
  const runtime = await build({
    stdin:{contents:`window.Refresh=require('react-refresh/runtime')
      Refresh.injectIntoGlobalHook(window)
      window.React=require('react')
      window.createRoot=require('react-dom/client').createRoot`,resolveDir:dir},
    define:{'process.env.NODE_ENV':'"development"'},bundle:true,write:false,minify:true
  })
  const read = name=>readFileSync(dir+name,'utf8')
  return {packages:gzipSync(JSON.stringify(data)).toString('base64'),
    runtime:runtime.outputFiles[0].text,unpack:read('unpack.cjs'),dev:read('dev.mjs')}
}
