import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'

const files = new Map([
  ['/', 'text/html'], ['/style.css', 'text/css'], ['/app.js', 'text/javascript'],
  ['/model.js', 'text/javascript'], ['/sample.json', 'application/json']
])
const port = Number(process.env.PORT || 4319)
createServer((req, res) => {
  const type = files.get(req.url)
  if (!type || req.method !== 'GET') return res.writeHead(404).end()
  res.writeHead(200, {
    'Content-Type': type + '; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
  })
  res.end(readFileSync(new URL(req.url === '/' ? 'index.html' : req.url.slice(1), import.meta.url)))
}).listen(port, 'localhost', () => console.log('http://localhost:' + port))
