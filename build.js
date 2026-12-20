import { build } from 'esbuild'
import fs from 'node:fs'
import { createServer } from 'node:http'
const read = (path) => fs.readFileSync(path, 'utf8')
const data = (path) => fs.readFileSync(path).toString('base64')
async function bundle() {
  const result = await build({
    entryPoints: ['src/main.js'],
    bundle: true,
    minify: true,
    write: false,
    format: 'iife',
    target: 'es2021',
    legalComments: 'inline',
  })
  const html = read('shell.html')
    .replace('/*style*/', () => read('style.css'))
    .replace('<!--logo-->', () => read('assets/logo.svg'))
    .replace(/asset\((.*?)\)/g, (_, path) => data(path))
    .replace('/*code*/', () => result.outputFiles[0].text.replaceAll('</script', '<\\/script'))
  fs.mkdirSync('dist', { recursive: true })
  fs.writeFileSync('dist/Lab Rats.html', html)
  fs.writeFileSync('index.html', html)
  const licenses = [
    'three',
    'cannon-es',
    '@fontsource/lilita-one',
    '@fontsource-variable/fredoka',
    'peerjs',
    'peerjs-js-binarypack',
    'eventemitter3',
    'sdp',
    'webrtc-adapter',
    '@msgpack/msgpack',
  ]
    .map((p) => p + '\n' + read('node_modules/' + p + (p === 'webrtc-adapter' ? '/LICENSE.md' : '/LICENSE')))
    .join('\n\n')
  fs.writeFileSync('LICENSES.txt', licenses)
  fs.writeFileSync('dist/LICENSES.txt', licenses)
  console.log('Built standalone Lab Rats (' + (html.length / 1e6).toFixed(2) + ' MB)')
}
await bundle()
if (process.argv.includes('--serve'))
  createServer(async (req, res) => {
    try {
      if (req.url === '/favicon.ico') {
        res.writeHead(204)
        res.end()
        return
      }
      await bundle()
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(read('index.html'))
    } catch (e) {
      res.writeHead(500)
      res.end(String(e))
    }
  }).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173'))
