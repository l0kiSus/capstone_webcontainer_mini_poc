const fs = require('node:fs')
const compressed = Buffer.from(fs.readFileSync('packages.txt','ascii'),'base64')
const data = JSON.parse(require('node:zlib').gunzipSync(compressed))
for (const [name,bytes] of Object.entries(data)) {
  fs.mkdirSync(require('node:path').dirname(name),{recursive:true})
  fs.writeFileSync(name,Buffer.from(bytes,'base64'))
}
fs.unlinkSync('packages.txt')
console.log('Restored '+Object.keys(data).length+' npm files')
