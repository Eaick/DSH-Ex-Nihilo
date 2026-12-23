import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (relative) => readFileSync(path.join(root, relative), 'utf8')
const manifest = JSON.parse(read('package.json'))

test('manifest: bundle, client, engines, files, and exports describe the shipped plugin', () => {
  assert.equal(manifest.name, 'dshen-edit-resend')
  assert.equal(manifest.type, 'module')
  assert.equal(manifest.main, 'index.js')
  assert.equal(manifest.license, 'MIT')
  assert.equal(manifest.author, 'Eaick')
  assert.equal(manifest.repository.directory, 'packages/dsh-edit-resend')
  assert.equal(manifest.private, undefined)
  assert.deepEqual(manifest.exports['.'], './index.js')
  assert.deepEqual(manifest.exports['./client'], './client.js')
  assert.equal(manifest.exports['./icon'], './icon.svg')
  assert.equal(manifest.exports['./locale/*.json'], './locale/*.json')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.equal(manifest.dsh.client.immediately, true)
  assert.deepEqual(manifest.dsh.client.inject, ['@deepseek-ai/dsh-client-ui-conversation'])
  assert.equal(manifest.engines.dsh, '^0.3.0-rc.4')
  assert.equal(manifest.engines.node, '>=24.9.0')
  for (const required of [
    'index.js', 'lib', 'client.js', 'cordis.patch.yml', 'locale/*.json', 'README.md', 'LICENSE', 'icon.svg',
  ]) {
    assert.equal(manifest.files.includes(required), true, `${required} must be listed in files`)
  }
})

test('patch: inserts one uniquely named Host row without mutating config', () => {
  const patch = read('cordis.patch.yml')
  assert.match(patch, /^- insert:\s*$/m)
  assert.match(patch, /^\s+- id: edit-resend\s*$/m)
  assert.match(patch, /^\s+name: 'dshen-edit-resend'\s*$/m)
  assert.match(patch, /^\s+config: \{\}\s*$/m)
})

test('locale metadata: Chinese and English titles, descriptions, and no dangling detail document', () => {
  for (const language of ['zh', 'en']) {
    const locale = JSON.parse(read(`locale/${language}.json`))
    assert.equal(typeof locale.meta.title, 'string')
    assert.equal(locale.meta.title.trim() !== '', true)
    assert.equal(typeof locale.meta.description, 'string')
    assert.equal(locale.meta.description.length > 40, true)
    assert.equal('detail' in locale.meta, false)
  }
  const zh = JSON.parse(read('locale/zh.json'))
  const en = JSON.parse(read('locale/en.json'))
  assert.equal(zh.meta.title, '编辑并重发')
  assert.equal(en.meta.title, 'Edit and resend')
  assert.match(zh.meta.description, /原会话完整保留/)
  assert.match(zh.meta.description, /暂不支持文件附件/)
  assert.match(en.meta.description, /original conversation intact/)
  assert.match(en.meta.description, /file attachments are not supported/)
})

test('icon: self-contained recognizable SVG within the size and artwork limits', () => {
  const icon = read('icon.svg')
  assert.ok(statSync(path.join(root, 'icon.svg')).size < 256 * 1024)
  assert.match(icon, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="36" height="36" viewBox="0 0 36 36"/)
  assert.match(icon, /aria-label="Edit and resend"/)
  assert.doesNotMatch(icon, /<script|<style|<image|<foreignObject|\son[a-z]+\s*=/i)
  assert.doesNotMatch(icon, /https?:\/\/(?!www\.w3\.org\/2000\/svg)/)
  assert.match(icon, /fill="#4F7CFF"/)
  assert.match(icon, /stroke="#4F7CFF"/)
  assert.match(icon, /fill="#FFFFFF"/)
})

test('runtime files: only React is required by the Client; CSS uses theme tokens instead of literal colors', () => {
  const client = read('client.js')
  const requires = [...client.matchAll(/require\(['"]([^'"]+)['"]\)/g)].map((match) => match[1])
  assert.deepEqual([...new Set(requires)], ['react'])
  assert.doesNotMatch(client, /@deepseek-ai\/dsh-client-ui-primitives/)
  const cssStart = client.indexOf('const STYLE_TEXT = `')
  const cssEnd = client.indexOf('`;', cssStart)
  assert.ok(cssStart > 0 && cssEnd > cssStart)
  const css = client.slice(cssStart, cssEnd)
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i, 'no literal hex colors in plugin CSS')
  assert.doesNotMatch(css, /\b(?:rgb|rgba|hsl|hsla)\s*\(/i, 'no literal functional colors in plugin CSS')
  assert.match(css, /var\(--dsw-alias-label-primary\)/)
  assert.match(css, /var\(--dsw-alias-label-secondary\)/)
  assert.match(css, /var\(--dsw-alias-bg-layer-2\)/)
  assert.match(css, /var\(--dsw-alias-state-error-primary\)/)
  assert.match(css, /var\(--dsw-alias-brand-primary\)/)
  assert.match(css, /color-mix\(in srgb, var\(--dsw-alias-/)
  assert.match(css, /\.dshen-er-dialog\s*\{[\s\S]*?backdrop-filter:\s*blur\(38px\)\s*saturate\(180%\)/)
  assert.match(css, /\.dshen-er-dialog\s*\{[\s\S]*?border-radius:\s*28px/)
  assert.match(css, /\.dshen-er-dialog::before\s*\{[\s\S]*?linear-gradient\(136deg/)
  assert.match(css, /\.dshen-er-dialog\s*\{[\s\S]*?radial-gradient\(105% 88% at 6% 0%/)
  assert.match(css, /\.dshen-er-content\s*\{[\s\S]*?padding:\s*8px 24px 16px/)
  assert.match(css, /\.dshen-er-textarea\s*\{[\s\S]*?min-height:\s*112px/)
  assert.match(css, /\.dshen-er-textarea\s*\{[\s\S]*?max-height:\s*42vh/)
  assert.match(css, /\.dshen-er-textarea\s*\{[\s\S]*?height:\s*auto/)
  assert.match(css, /\.dshen-er-textarea\s*\{[\s\S]*?resize:\s*none/)
  assert.match(css, /\.dshen-er-textarea\s*\{[\s\S]*?overflow-y:\s*auto/)
  assert.match(css, /\.dshen-er-textarea:focus\s*\{[\s\S]*?0 0 0 4px color-mix/)
  assert.match(css, /\.dshen-er-kbd\s*\{/)
  assert.match(css, /@media \(max-height: 560px\)/)
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/)
  assert.match(css, /@media \(max-width: 520px\)/)
  // The redesign is limited to the dialog itself: the surrounding mask stays
  // the host's ordinary dim/blur layer, without ambient orbs or animations.
  const maskRule = /\.dshen-er-mask\s*\{([\s\S]*?)\}/.exec(css)?.[1] ?? ''
  assert.match(maskRule, /var\(--dsw-alias-bg-mask-1/)
  assert.match(maskRule, /backdrop-filter:\s*var\(--dsw-mask-blur, blur\(8px\)\)/)
  assert.doesNotMatch(css, /dshen-er-mask::(?:before|after)|dshenErLiquid|vmax/)
  assert.doesNotMatch(css, /dshen-er-mark/, 'the decorative header icon tile was removed')
  assert.match(client, /function fitTextarea\(element\)/)
  assert.match(client, /style\.height = 'auto'/)
  assert.match(client, /element\.scrollHeight/)
  assert.match(client, /style\.height = `\$\{contentHeight \+ 2\}px`/)
  assert.match(client, /React\.useLayoutEffect\(\(\) => \{[\s\S]*?fitTextarea\(textarea\)/)
  assert.match(client, /view\.addEventListener\('resize', fit\)/)
  assert.doesNotMatch(client, /dshen-er-mark/)
})

test('README and entry files exist and explain the branch semantics and image/file limits', () => {
  for (const file of ['index.js', 'client.js', 'README.md', 'LICENSE', 'icon.svg', 'cordis.patch.yml', 'lib/rewrite.js', 'lib/api.js']) {
    assert.equal(existsSync(path.join(root, file)), true, `${file} must exist`)
  }
  const readme = read('README.md')
  assert.match(readme, /编辑并重发/)
  assert.match(readme, /原会话/)
  assert.match(readme, /图片/)
  assert.match(readme, /文件附件/)
  assert.match(readme, /dshen-rewind/)
})
