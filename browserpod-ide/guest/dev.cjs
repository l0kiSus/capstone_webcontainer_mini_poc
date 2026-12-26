const http = require('node:http')
const fs = require('node:fs')
const read = file => fs.readFileSync(file, 'utf8')

// The runner publishes the revision after writing all edited files.
const dependency = read(require.resolve('is-number'))
http.createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store')
  try {
    const revision = read('.revision')
    if (req.url === '/revision') return res.end(revision)
    if (req.url !== '/') return res.writeHead(404).end()
    const files = {}
    for (const file of ['index.html','style.css','main.js','pricing.js']) files[file] = read(file)
    res.setHeader('Content-Type','application/json')
    res.end(JSON.stringify({revision,files,dependency}))
  } catch (error) {
    res.writeHead(503).end(error.message)
  }
}).listen(3000,'127.0.0.1',()=>console.log('Listening on http://127.0.0.1:3000/'))
