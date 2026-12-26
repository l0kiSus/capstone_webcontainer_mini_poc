const http = require('node:http')
function get(path) {
  return new Promise((resolve,reject)=>{
    const request = http.get('http://127.0.0.1:3000'+path,response=>{
      let text = ''
      response.setEncoding('utf8')
      response.on('data',chunk=>{text+=chunk})
      response.on('error',reject)
      response.on('end',()=>response.statusCode===200 ? resolve(text) : reject(Error(text)))
    })
    request.on('error',reject)
  })
}

async function watch() {
  let previous
  for (;;) {
    const revision = await get('/revision')
    if (revision && revision !== previous) {
      const bundle = await get('/')
      if (JSON.parse(bundle).revision === revision && await get('/revision') === revision) {
        console.log(Buffer.from(bundle).toString('base64'))
        previous = revision
      }
    }
    await new Promise(resolve=>setTimeout(resolve,350))
  }
}
watch().catch(error=>{console.error(error.message);process.exitCode=1})
