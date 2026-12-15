import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
createServer((req, res) => {
  const path = req.url.split('?')[0]
  const image = /^\/art\/[a-z]+\.webp$/.test(path)
  if (!image && !['/', '/index.html'].includes(path)) {
    res.writeHead(404).end()
    return
  }
  const file = 'dist/site' + (image ? path : '/index.html')
  const info = statSync(file, { throwIfNoEntry: false })
  if (!info?.isFile()) {
    res.writeHead(404).end('npm run build')
    return
  }
  res.writeHead(200, {
    'Content-Type': image ? 'image/webp' : 'text/html; charset=utf-8',
    'Content-Length': info.size,
    'Cache-Control': 'no-cache',
  })
  createReadStream(file)
    .on('error', () => res.destroy())
    .pipe(res)
}).listen(Number(process.env.PORT || 4173), '127.0.0.1', function () {
  console.log('http://127.0.0.1:' + this.address().port + '/')
})
