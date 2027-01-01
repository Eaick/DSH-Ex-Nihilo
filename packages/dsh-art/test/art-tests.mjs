import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pkgRoot = path.resolve(here, '..')
const read = (rel) => fs.readFile(path.join(pkgRoot, rel), 'utf8')

// --- package identity: three places must agree (package.json / patch / client module id)
const pkg = JSON.parse(await read('package.json'))
assert.equal(pkg.name, 'dshen-art')
assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
const patch = await read('cordis.patch.yml')
assert.match(patch, /name:\s*['"]dshen-art['"]/)
const client = await read('client.js')
assert.match(client, /__ModuleLoader__\.load\(\{\s*\n\s*id:\s*'dshen-art'/)
console.log('ok   package identity aligned (dshen-art)')

// --- bridge script extracted from client.js must be valid JS and contain runtime features
const marker = 'const BRIDGE_SCRIPT = `'
const start = client.indexOf(marker)
const end = client.indexOf('`\n\n    function addToHead', start)
assert.ok(start > 0 && end > start, 'BRIDGE_SCRIPT block not found')
const bridge = new Function('return `' + client.slice(start + marker.length, end) + '`;')()
new Function(bridge) // parse check
for (const needle of ['dsh-art:diag', 'initToys', 'setupPlotToy', 'setupSmoothToy', 'initCodeCopy', 'initToc', 'renderMath', 'renderCharts']) {
  assert.ok(bridge.includes(needle), 'bridge missing ' + needle)
}
console.log('ok   bridge script parses and exposes Art Kit runtime (' + bridge.length + ' chars)')

// --- Host asset pipeline with an isolated library root
const testHome = path.join(os.tmpdir(), 'dsh-art-test-' + process.pid + '-' + Date.now())
process.env.DSH_ART_HOME = testHome
const mod = await import('../index.js?t=' + Date.now())
const saveItem = mod.__saveItemForTest
assert.equal(typeof saveItem, 'function', 'saveItem test hook missing')

const pngPath = path.join(pkgRoot, 'test', '.art-test-pixel.png')
const pngB64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lZ3DCQAAAABJRU5ErkJggg=='
await fs.writeFile(pngPath, Buffer.from(pngB64, 'base64'))

try {
  const r1 = await saveItem({
    title: 'Assets test',
    html: '<article><h2>图</h2><img src="{{asset:hero}}" alt="hero"><p>v1</p></article>',
    assets: { hero: pngPath },
  })
  const dir = path.join(testHome, 'library', r1.id)
  const page1 = await fs.readFile(path.join(dir, 'page.html'), 'utf8')
  const source1 = await fs.readFile(path.join(dir, 'source.html'), 'utf8')
  assert.ok(page1.includes('data:image/png;base64,'), 'page.html missing inlined data URL')
  assert.ok(source1.includes('{{asset:hero}}'), 'source.html missing placeholder')
  const assetFiles = await fs.readdir(path.join(dir, 'assets'))
  assert.ok(assetFiles.some((f) => f.startsWith('hero.')), 'asset file missing')
  console.log('ok   publish with local image asset inlines data URL and keeps placeholder')

  const r2 = await saveItem({ id: r1.id, html: '<article><h2>图 2</h2><img src="{{asset:hero}}" alt="hero"><p>v2</p></article>' })
  assert.equal(r2.version, 2)
  const page2 = await fs.readFile(path.join(dir, 'page.html'), 'utf8')
  assert.ok(page2.includes('data:image/png;base64,'), 'v2 missing inlined data URL')
  console.log('ok   updating with placeholder only reuses the stored asset (v2)')

  await assert.rejects(
    () => saveItem({ title: 'Missing asset', html: '<article><img src="{{asset:nope}}"></article>' }),
    /missing asset placeholders: nope/,
  )
  console.log('ok   missing placeholder reports a clear error')

  const r3 = await saveItem({
    id: r1.id,
    title: 'Assets test',
    html: '<article><h2>图 2</h2><img src="{{asset:hero}}" alt="hero"><p>v2</p></article>',
    assets: { hero: pngPath },
  })
  assert.equal(r3.deduped, true)
  assert.equal(r3.version, 2)
  console.log('ok   identical republish dedupes without a new version')
} finally {
  await fs.rm(testHome, { recursive: true, force: true })
  await fs.rm(pngPath, { force: true })
}
console.log('all dsh-art tests passed')
