import { readFile, writeFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { build } from 'vite'

const project = path.resolve(import.meta.dirname, '..')
const dist = path.join(project, 'work', 'standalone-dist')
await build({ root: project, base: '/', build: { outDir: dist, emptyOutDir: true, rolldownOptions: { output: { codeSplitting: false } } } })
const destination = process.argv[2] || path.join(project, 'standalone.html')
const read = filename => readFile(path.join(dist, filename), 'utf8')
const dataURL = async (filename, mime) => `data:${mime};base64,${(await readFile(path.join(dist, filename))).toString('base64')}`
const safeScript = text => text.replaceAll('</script', '<\\/script')

let html = await read('index.html')
let fonts = await read('assets/fonts.css')
for (const match of fonts.matchAll(/url\(\.\/([^)]*)\)/g)) fonts = fonts.replace(match[0], `url(${await dataURL(`assets/${match[1]}`, match[1].endsWith('.woff2') ? 'font/woff2' : 'font/ttf')})`)
html = html.replace('<link rel="stylesheet" href="/assets/fonts.css"/>', () => `<style>${fonts}</style>`)
html = html.replace('href="/assets/favicon.png"', `href="${await dataURL('assets/favicon.png', 'image/png')}"`)

const styles = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/g)]
for (const match of styles) {
  const css = await read(match[1].replace(/^\//, ''))
  html = html.replace(match[0], () => `<style>${css}</style>`)
}

const assets = {}
const imageMime = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' }
for (const name of await readdir(path.join(dist, 'assets'))) {
  const mime = imageMime[path.extname(name).toLowerCase()]
  if (mime) assets[name] = await dataURL(`assets/${name}`, mime)
}
const embedded = `<script type="application/json" id="embedded-assets">${JSON.stringify(assets)}</script><script type="application/json" id="embedded-geography">${(await read('assets/world.geojson')).replaceAll('</', '<\\/')}</script>`
html = html.replace('</head>', () => `${embedded}</head>`)

for (const match of [...html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/g)]) {
  if (/^(?:https?:)?\/\//.test(match[1])) continue
  let script = await read(match[1].replace(/^\//, ''))
  script = script.replaceAll('/assets/LIEFLAT-LICENSE.txt', 'https://github.com/larashero3-dotcom/lieflat-charts/blob/main/LICENSE').replaceAll('/assets/ECHARTS-LICENSE.txt', 'https://github.com/apache/echarts/blob/master/LICENSE')
  html = html.replace(match[0], () => `<script type="module">${safeScript(script)}</script>`)
}
await writeFile(destination, html)
console.log(`Standalone React website exported to ${destination}`)
