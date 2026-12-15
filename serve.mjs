import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
createServer((req, res) => {
  if (!['/', '/index.html'].includes(req.url.split('?')[0])) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache',
  })
  createReadStream('dist/index.html')
    .on('error', () => res.end('npm run build'))
    .pipe(res)
}).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173/'))
