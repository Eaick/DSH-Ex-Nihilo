/**
 * dshen-art — Host half
 * Routes are registered on ctx.connection.fetch so they work identically over
 * Electron's shell transport and Web HTTP, with DSH browser-peer authentication.
 * Storage: ~/.dsh/dsh-art/library/<id>/{page.html, meta.json, versions/NNNN.html}
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'

const ROOT = process.env.DSH_ART_HOME || path.join(os.homedir(), '.dsh', 'dsh-art')
const LIB_DIR = path.join(ROOT, 'library')
const TRASH_DIR = path.join(ROOT, 'trash')
const MAX_HTML_BYTES = 8 * 1024 * 1024
const MAX_ASSET_BYTES = 1.5 * 1024 * 1024
const MAX_VERSIONS = 30
const ID_RE = /^[a-zA-Z0-9_-]{1,64}$/

const locks = new Map()
const diagEvents = []

function withLock(key, fn) {
  const prev = locks.get(key) || Promise.resolve()
  const next = prev.catch(() => {}).then(fn)
  // A handled tail keeps the lock queue alive without creating an unhandled
  // rejection when the caller's operation fails.
  const settled = next.then(() => undefined, () => undefined)
  locks.set(key, settled)
  settled.then(() => { if (locks.get(key) === settled) locks.delete(key) })
  return next
}

async function ensureDirs() {
  await fs.mkdir(LIB_DIR, { recursive: true })
  await fs.mkdir(TRASH_DIR, { recursive: true })
}

function sha1(s) {
  return crypto.createHash('sha1').update(s).digest('hex')
}

function cleanId(id) {
  if (typeof id !== 'string') return null
  const t = id.trim()
  return ID_RE.test(t) ? t : null
}

async function readJson(file, fallback = null) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'))
  } catch {
    return fallback
  }
}

async function writeAtomic(file, data) {
  const tmp = file + '.tmp-' + process.pid + '-' + Math.random().toString(36).slice(2, 7)
  await fs.writeFile(tmp, data, 'utf8')
  await fs.rename(tmp, file)
}

function cleanTags(tags) {
  if (!Array.isArray(tags)) return undefined
  return [...new Set(tags.filter(t => typeof t === 'string' && t.trim()).map(t => t.trim().slice(0, 32)))].slice(0, 12)
}

const ASSET_MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
}
const ASSET_EXT_BY_MIME = {
  'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif', 'image/svg+xml': '.svg',
}

function safeAssetName(name) {
  const n = String(name || '').replace(/[^a-zA-Z0-9_-]/g, '_').replace(/^_+|_+$/g, '').slice(0, 40)
  return n || 'asset'
}

function cleanSources(sources) {
  if (!Array.isArray(sources)) return undefined
  const out = []
  for (const s of sources.slice(0, 30)) {
    if (typeof s === 'string' && s.trim()) {
      out.push({ title: s.trim().slice(0, 160), url: /^https?:\/\//i.test(s.trim()) ? s.trim() : '' })
      continue
    }
    if (!s || typeof s !== 'object') continue
    out.push({
      title: String(s.title || '').slice(0, 160),
      url: typeof s.url === 'string' && /^https?:\/\//i.test(s.url) ? s.url.slice(0, 500) : '',
      date: String(s.date || '').slice(0, 40),
      note: String(s.note || '').slice(0, 200),
    })
  }
  return out
}

async function loadAssetSource(src) {
  if (/^https?:\/\//i.test(src)) {
    const opts = {}
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') opts.signal = AbortSignal.timeout(20000)
    const res = await fetch(src, { redirect: 'follow', ...opts })
    if (!res.ok) throw new Error('asset download failed: HTTP ' + res.status)
    const ct = String(res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
    const mime = ASSET_EXT_BY_MIME[ct] ? ct : (ct === 'image/jpg' ? 'image/jpeg' : null)
    if (!mime || !ASSET_EXT_BY_MIME[mime]) throw new Error('URL is not a supported image type: ' + (ct || 'unknown'))
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length > MAX_ASSET_BYTES) throw new Error('image exceeds 1.5 MiB limit')
    return { buf, mime, ext: ASSET_EXT_BY_MIME[mime] }
  }
  const p = path.resolve(src)
  const ext = path.extname(p).toLowerCase()
  const mime = ASSET_MIME[ext]
  if (!mime) throw new Error('unsupported image extension: ' + ext)
  const buf = await fs.readFile(p)
  if (buf.length > MAX_ASSET_BYTES) throw new Error('image exceeds 1.5 MiB limit')
  return { buf, mime, ext }
}

async function loadExistingAsset(assetsDir, name) {
  const files = await fs.readdir(assetsDir).catch(() => [])
  const hit = files.find(f => f.startsWith(name + '.') && ASSET_MIME[path.extname(f).toLowerCase()])
  if (!hit) return null
  const ext = path.extname(hit).toLowerCase()
  const buf = await fs.readFile(path.join(assetsDir, hit))
  return { buf, mime: ASSET_MIME[ext], ext }
}

function inlineAssetPlaceholders(html, assets) {
  let out = html
  for (const [name, a] of Object.entries(assets || {})) {
    out = out.split('{{asset:' + name + '}}').join('data:' + a.mime + ';base64,' + a.buf.toString('base64'))
  }
  return out
}

function itemDir(id) {
  return path.join(LIB_DIR, id)
}

async function listItems() {
  await ensureDirs()
  const entries = await fs.readdir(LIB_DIR, { withFileTypes: true }).catch(() => [])
  const out = []
  for (const e of entries) {
    if (!e.isDirectory() || !ID_RE.test(e.name)) continue
    const meta = await readJson(path.join(LIB_DIR, e.name, 'meta.json'))
    if (meta && meta.id) out.push(meta)
  }
  out.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
  return out
}

async function saveItem(input) {
  const sourceHtml = typeof input.html === 'string' ? input.html : ''
  if (!sourceHtml.trim()) throw new Error('html must be a non-empty string')

  await ensureDirs()
  // Load supplied media (local absolute path or https URL). Each becomes a
  // data URL so the sandboxed iframe and exported HTML stay self-contained.
  const supplied = {}
  if (input.assets && typeof input.assets === 'object') {
    for (const [rawName, src] of Object.entries(input.assets).slice(0, 12)) {
      if (typeof src !== 'string' || !src.trim()) continue
      supplied[safeAssetName(rawName)] = await loadAssetSource(src.trim())
    }
  }

  let id = cleanId(input.id)
  if (!id) {
    // Anonymous inline cards derive a deterministic id from source + supplied media
    // bytes so re-rendering chat history dedupes instead of duplicating entries.
    const h = crypto.createHash('sha1').update(sourceHtml)
    for (const name of Object.keys(supplied).sort()) {
      h.update('\0' + name + '\0')
      h.update(supplied[name].buf)
    }
    id = 'art-' + h.digest('hex').slice(0, 12)
  }

  return withLock(id, async () => {
    const dir = itemDir(id)
    const assetsDir = path.join(dir, 'assets')
    const metaPath = path.join(dir, 'meta.json')
    const prev = await readJson(metaPath, null)

    const allAssets = { ...supplied }
    const placeholders = [...sourceHtml.matchAll(/\{\{asset:([a-zA-Z0-9_-]+)\}\}/g)].map(m => m[1])
    for (const name of placeholders) {
      if (allAssets[name]) continue
      const existing = await loadExistingAsset(assetsDir, name)
      if (existing) allAssets[name] = existing
    }
    const html = inlineAssetPlaceholders(sourceHtml, allAssets)
    const unresolved = [...new Set([...html.matchAll(/\{\{asset:([^}]+)\}\}/g)].map(m => m[1]))]
    if (unresolved.length) {
      throw new Error('missing asset placeholders: ' + unresolved.join(', ') + ' — pass them via assets {name: absolutePath|httpsUrl}')
    }
    if (Buffer.byteLength(html, 'utf8') > MAX_HTML_BYTES) throw new Error('html exceeds 8 MiB limit after inlining assets')

    const digest = sha1(html)
    const now = new Date().toISOString()
    const tags = cleanTags(input.tags)
    const sources = cleanSources(input.sources)
    const sessionIds = new Set(prev?.sessionIds || [])
    if (typeof input.sessionId === 'string' && input.sessionId) sessionIds.add(input.sessionId)

    if (prev && prev.sha1 === digest) {
      if (input.title) prev.title = String(input.title).slice(0, 200)
      if (typeof input.summary === 'string' && input.summary) prev.summary = String(input.summary).slice(0, 400)
      if (tags && tags.length) prev.tags = tags
      if (sources) prev.sources = sources
      prev.sessionIds = [...sessionIds]
      if (typeof input.sessionId === 'string' && input.sessionId) prev.lastSessionId = input.sessionId
      prev.updatedAt = now
      await writeAtomic(metaPath, JSON.stringify(prev, null, 2))
      return { id, version: prev.version, deduped: true, title: prev.title }
    }

    await fs.mkdir(path.join(dir, 'versions'), { recursive: true })
    const suppliedNames = Object.keys(supplied)
    if (suppliedNames.length) await fs.mkdir(assetsDir, { recursive: true })
    for (const name of suppliedNames) {
      const a = supplied[name]
      const files = await fs.readdir(assetsDir).catch(() => [])
      for (const f of files) {
        if (f.startsWith(name + '.')) await fs.unlink(path.join(assetsDir, f)).catch(() => {})
      }
      await fs.writeFile(path.join(assetsDir, name + a.ext), a.buf)
    }
    const assetNames = Object.keys(allAssets)
    if (assetNames.length) await writeAtomic(path.join(dir, 'source.html'), sourceHtml)
    else await fs.unlink(path.join(dir, 'source.html')).catch(() => {})

    const nextVersion = (prev?.version || 0) + 1
    const vName = String(nextVersion).padStart(4, '0') + '.html'
    await fs.writeFile(path.join(dir, 'versions', vName), html, 'utf8')
    await writeAtomic(path.join(dir, 'page.html'), html)
    const meta = {
      id,
      title: String(input.title || prev?.title || '未命名作品').slice(0, 200),
      summary: String(input.summary ?? prev?.summary ?? '').slice(0, 400),
      tags: tags || prev?.tags || [],
      note: prev?.note || '',
      favorite: Boolean(prev?.favorite),
      sessionIds: [...sessionIds],
      lastSessionId: (typeof input.sessionId === 'string' && input.sessionId)
        ? input.sessionId
        : (prev?.lastSessionId || undefined),
      assets: assetNames,
      sources: sources || prev?.sources || [],
      version: nextVersion,
      sha1: digest,
      createdAt: prev?.createdAt || now,
      updatedAt: now,
    }
    await writeAtomic(metaPath, JSON.stringify(meta, null, 2))

    const versions = await fs.readdir(path.join(dir, 'versions')).catch(() => [])
    const sorted = versions.filter(n => /^\d{4,}\.html$/.test(n)).sort()
    while (sorted.length > MAX_VERSIONS) {
      const victim = sorted.shift()
      await fs.unlink(path.join(dir, 'versions', victim)).catch(() => {})
    }
    return { id, version: nextVersion, deduped: false, title: meta.title }
  })
}

function jsonResponse(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

async function readJsonBody(request) {
  const raw = await request.text()
  return raw ? JSON.parse(raw) : {}
}

function fetchRoute(pathname, methods, run) {
  return {
    path: pathname,
    methods,
    requestBody: 'buffered',
    async fetch(request) {
      try {
        const u = new URL(request.url, 'http://localhost')
        return await run(u, request)
      } catch (err) {
        return jsonResponse(500, { error: String(err?.message || err) })
      }
    },
  }
}

const API_ROUTES = [
  fetchRoute('/api/dsh-art/list', ['GET'], async () => jsonResponse(200, { items: await listItems() })),
  fetchRoute('/api/dsh-art/diag', ['GET', 'POST'], async (_u, request) => {
    if (request.method === 'GET') return jsonResponse(200, { events: diagEvents })
    const body = await readJsonBody(request)
    const entry = { ...body, at: new Date().toISOString() }
    diagEvents.push(entry)
    if (diagEvents.length > 120) diagEvents.shift()
    await ensureDirs()
    await fs.appendFile(path.join(ROOT, 'diag.log'), JSON.stringify(entry) + '\n', 'utf8').catch(() => {})
    return jsonResponse(200, { ok: true })
  }),
  fetchRoute('/api/dsh-art/item', ['GET'], async (u) => {
    const id = cleanId(u.searchParams.get('id') || '')
    if (!id) return jsonResponse(400, { error: 'invalid id' })
    const meta = await readJson(path.join(itemDir(id), 'meta.json'))
    if (!meta) return jsonResponse(404, { error: 'not found' })
    const vParam = Number(u.searchParams.get('version') || 0)
    const file = vParam > 0
      ? path.join(itemDir(id), 'versions', String(vParam).padStart(4, '0') + '.html')
      : path.join(itemDir(id), 'page.html')
    const html = await fs.readFile(file, 'utf8')
    const vFiles = await fs.readdir(path.join(itemDir(id), 'versions')).catch(() => [])
    const versions = []
    for (const name of vFiles) {
      const m = /^(\d+)\.html$/.exec(name)
      if (!m) continue
      const st = await fs.stat(path.join(itemDir(id), 'versions', name)).catch(() => null)
      versions.push({ version: Number(m[1]), size: st?.size || 0, mtime: st?.mtime?.toISOString() || '' })
    }
    versions.sort((a, b) => b.version - a.version)
    return jsonResponse(200, { meta, html, versions })
  }),
  fetchRoute('/api/dsh-art/save', ['POST'], async (_u, request) => {
    const r = await saveItem(await readJsonBody(request))
    return jsonResponse(200, r)
  }),
  fetchRoute('/api/dsh-art/meta', ['POST'], async (_u, request) => {
    const body = await readJsonBody(request)
    const id = cleanId(body.id || '')
    if (!id) return jsonResponse(400, { error: 'invalid id' })
    const metaPath = path.join(itemDir(id), 'meta.json')
    const meta = await readJson(metaPath)
    if (!meta) return jsonResponse(404, { error: 'not found' })
    if (typeof body.favorite === 'boolean') meta.favorite = body.favorite
    if (typeof body.title === 'string' && body.title.trim()) meta.title = body.title.trim().slice(0, 200)
    if (typeof body.note === 'string') meta.note = body.note.slice(0, 1000)
    const tags = cleanTags(body.tags)
    if (tags) meta.tags = tags
    if (typeof body.sessionId === 'string' && body.sessionId) {
      meta.sessionIds = [...new Set([...(meta.sessionIds || []), body.sessionId])]
      meta.lastSessionId = body.sessionId
    }
    await writeAtomic(metaPath, JSON.stringify(meta, null, 2))
    return jsonResponse(200, { meta })
  }),
  fetchRoute('/api/dsh-art/restore', ['POST'], async (_u, request) => {
    const body = await readJsonBody(request)
    const id = cleanId(body.id || '')
    const v = Number(body.version || 0)
    if (!id || !(v > 0)) return jsonResponse(400, { error: 'invalid restore target' })
    const html = await fs.readFile(path.join(itemDir(id), 'versions', String(v).padStart(4, '0') + '.html'), 'utf8')
    const r = await saveItem({ id, html })
    return jsonResponse(200, r)
  }),
  fetchRoute('/api/dsh-art/trash', ['POST'], async (_u, request) => {
    const body = await readJsonBody(request)
    const id = cleanId(body.id || '')
    if (!id) return jsonResponse(400, { error: 'invalid id' })
    await fs.mkdir(TRASH_DIR, { recursive: true })
    await fs.rename(itemDir(id), path.join(TRASH_DIR, id + '-' + Date.now()))
    return jsonResponse(200, { ok: true })
  }),
]

const PROMPT_TEXT = `## DSH Art — 可交互网页作品（Art Kit）

面对**调查/研究报告、教学讲解、交互演示、数据可视化、参数仿真**，或用户要求"做成网页/做成能点的卡片/像文章一样漂亮地呈现"时，用 DSH Art 在回复中嵌入一个 \`\`\`dsh-art 围栏。普通简短问答保持普通文本，不要滥用。

### 围栏格式（首行 JSON 元数据 + 换行后原生 HTML）
\`\`\`dsh-art
{"title":"标题","summary":"一句话摘要","tags":["标签1","标签2"]}
<article>…</article>
\`\`\`
- 支持 \`{"ref":"作品id"}\` 引用已入库作品（不重复贴 HTML，省上下文）；首行可加可选 \`"id":"..."\` 指定/更新同一作品。
- **长作品（约 >8KB）优先先调用 \`art_publish({title, summary, tags, html})\` 存库，再用 \`{"ref":"id"}\` 围栏展示**，不要把整篇 HTML 输出到对话。
- 用户消息以 \`[来自 Art 作品《...》（id=...）的互动]\` 或 \`[Art 渲染修复]\` 开头时：\`art_get({id})\` 读原文 → 按要求修改/修错 → \`art_publish({id, title, html})\` 存新版本 → 用 \`{"ref":"id"}\` 展示（旧卡片会自动刷新到最新版）。

### Art Kit 内置组件（CSS 自动注入，优先使用，不要再手写一套样式）
- **Hero**：\`<section class="art-hero"><span class="art-kicker">RESEARCH</span><h1>标题</h1><p class="art-lead">导语</p><div class="art-chip-row"><span class="art-badge green">原生</span>…</div></section>\`
- **布局**：\`<div class="art-grid">\` 自适应网格（可加 cols-2/cols-3/cols-4）；\`<div class="art-cols">\` 两栏；\`<section class="art-section"><h2 class="art-section-title">…</h2>\`。
- **卡片**：\`<div class="art-card">\`（tone 可加 blue/green/amber/red/purple）；**KPI**：\`<div class="art-card art-kpi"><span class="label">指标</span><span class="value">42%</span><span class="delta">↑ 12%</span></div>\`。
- **高亮**：\`<div class="art-callout info|warn|success|danger">\`；**步骤**：\`<ol class="art-steps"><li>…</li></ol>\`；**流程**：\`<div class="art-flow"><span class="art-node">A</span><span class="art-arrow">→</span><span class="art-node">B</span></div>\`。
- **标签页**（自动切换）：\`<div class="art-tabs" data-art-tabs><div class="art-tabbar"><button class="art-tab is-active" data-art-tab="a">讲解</button><button class="art-tab" data-art-tab="b">练习</button></div><div class="art-panel is-active" data-art-panel="a">…</div><div class="art-panel" data-art-panel="b">…</div></div>\`
- **测验/折叠答案**：\`<details class="art-quiz"><summary>问题…</summary><div class="art-quiz-answer">答案…</div></details>\`；**目录**（按 h2/h3 自动生成）：\`<nav class="art-toc" data-art-toc="目录"></nav>\`。
- **按钮**：\`<button class="art-btn" data-art-send="…">主操作</button>\`（可有 ghost/secondary/danger 变体）；行容器 \`art-btn-row\`。**data-art-send 内不要写未转义英文双引号或 {"..."} JSON**（会截断指令）。
- **表格**：\`<div class="art-table-wrap"><table class="art-table">…</table></div>\`；**图**：\`<figure class="art-figure"><img src="https://…"><figcaption>…</figcaption></figure>\` 或内联 SVG。
- **仿真控件**：\`<div class="art-sim"><label>参数 <span>值</span></label><input type="range" …><div class="art-readout">…</div><canvas …></canvas></div>\`，select/数字输入已自带样式。
- **内置互动实验台（玩具，零 JS，自动渲染）**：
  * **函数实验台（plot）**：\`<div data-art-toy="plot" data-art-config='{"title":"函数实验台","x":{"min":-6.28,"max":6.28,"samples":240},"vars":[{"name":"a","label":"振幅 a","min":0,"max":2,"step":0.05,"value":1}],"funcs":[{"name":"y = a·sin(x)","expr":"a*sin(x)","color":"#0a84ff"}],"readout":[{"label":"峰值","expr":"a"}]}'></div>\`（vars 自动生成滑块；funcs 画曲线；readout 实时读数；expr 可用 sin/cos/tan/exp/log/sqrt/abs/pow/min/max/PI/E 与变量名、x、t、i）。
  * **信号平滑实验台（smooth）**：\`<div data-art-toy="smooth" data-art-config='{"title":"信号平滑实验台","alpha":0.35,"noise":4,"samples":64,"height":260}'></div>\`（自动生成 α 滑块 + 观测噪声滑块，实时画真实/观测/稳定轨迹并显示轨迹抖动、平均残差、综合代价；可加 "truth":"sin(x*6.283*2.2)*28 + x*18"）。
  * 教学与仿真优先用这些“玩具/实验器材”；需要更专属的交互时再写普通 \`<script>\`。
- 自定义 CSS 仅在必要时用，类名加 \`.a-\` 前缀；不要外部字体。

### 自动能力（直接写标记，不要重复引库）
- **数学公式（KaTeX 自动加载）**：行内 \`<span class="art-math" data-art-math="E = mc^2"></span>\`；块级 \`<div class="art-math art-math-block" data-art-math="\\int_0^1 x^2 dx = 1/3" data-art-display></div>\`。
- **图表（Chart.js 自动加载）**：\`<canvas data-art-chart='{"type":"bar","data":{"labels":["A","B"],"datasets":[{"label":"系列","data":[3,7]}]},"options":{"responsive":true}}' width="720" height="340"></canvas>\`。⚠ 属性外层用**单引号**、JSON 内用双引号；不要自己再引 chart.js；支持 bar/line/radar/pie/doughnut；放在 \`.art-card\` 或明确宽高的容器里。
- **交互仿真**：可直接写普通 \`<script>\` 操作 DOM/canvas（沙箱允许脚本；状态不持久化）；或内嵌完整交互逻辑。外部链接普通 \`<a href="https://…">\`，由宿主打开。
- **代码块一键复制**：直接写正常的 \`<pre><code>…</code></pre>\`，运行时自动加「复制」按钮（通过宿主剪贴板复制）；HTML 内容里的 < > & 要转义。
- 渲染后系统自动检测 JS 报错/空白页/横向溢出，并显示"让 Art 修复"按钮；点击后会把错误回传。

### 调研、数据与图片（重要）
- **数据先取证再成文**：优先用可用的网络检索/抓取工具（web_search / web_fetch 或等价工具）及用户本地文件；优先权威一手来源（官方统计、论文、公司财报、官方文档）。记录标题、机构、URL、发布日期、统计口径/样本量；作品是快照时写明"检索时间"。不要把估算包装成实测；没有公开数据时在正文与图表旁明确标注"模型估算 / 假设"。
- **来源呈现**：相关数字后加 \`<sup class="art-cite">[1]</sup>\`，并在章末/文末用来源列表：\`<ol class="art-sources"><li class="art-source"><span class="n">1</span><div><a href="https://…">来源标题</a><div>机构 · 日期 · 口径说明</div></div></li></ol>\`。
- **不要硬凑网络图片**：搜索缩略图/无关配图一律不用。有真实数据时优先 Chart.js 图表；需要示意图/架构图时优先**内联 SVG 自绘**（可直接带中文标注）；只有图片本身能解释正文、来自可信来源页且上下文相关时才用，必须在 \`<figcaption>\` 写清来源与它证明了什么。不要用图片暗示未经证实的数据或因果。AI 生成的图片/插画要标"AI 生成示意"，不能伪造证据。
- **图片落地（模型生成或已验证的网络图）**：调用 \`art_publish({..., assets: {"hero": "C:/…/hero.png 或 https://…/image.png"}})\`，HTML 中写 \`<img src="{{asset:hero}}">\`；Host 会校验格式/大小（≤1.5MB/张）并内联进作品（离线/导出可见）。\`art_get\` 返回带占位符的源码，修改时保留占位符即可。
- **媒体生成**：若环境提供图像生成技能/工具，可生成封面、插画、示意图并保存到本地后用 assets 嵌入；数据图表仍优先由真实数据计算（Chart.js/SVG）。
- **生成图的质量检查**：用脚本/Pillow 或图像模型生成带文字的封面/示意图时，**中文必须使用含 CJK 字形的字体**（如微软雅黑/思源黑体，不要用仅有拉丁字形的 Segoe UI 直接排中文，否则出现 □□ 方块），并检查文字宽度不超出画布（自动换行/缩小字号/程序断言）。关键结论不要只放在图片里，正文和图注同时用文字表达。
- 若网络检索不可用或失败：直接说明未能联网核验，基于本地/已知资料并标注局限，不要编造来源。

### 什么时候该出现 Art（触发规则）
- **强触发（应当生成 Art）**：用户明确要求"网页 / 卡片 / Art / 可视化 / 图表 / 交互 / 仿真 / 演示 / 教程 / 报告 / 信息图"；或交付物需要多种表达形式（图文+表+图+交互）、需要保存复用或分享；或内容是多节报告、分步教学、参数仿真、数据看板；以及针对已有 Art 的修改/修复请求。
- **弱触发（内容足够时主动生成）**：回答本身会是多节长内容（约 ≥400 字或 ≥3 个小节），且包含对比、流程、公式、数据、步骤或可操作示例之一；用户说"帮我系统讲讲 / 入门 / 对比 / 拆解 / 研究一下 / 整理一下"。判断标准是 Art 能明显提升理解或复用价值，而不是长度本身。
- **不要生成 Art**：简单问答、闲聊、单条事实、短代码修复、命令提示；用户明确只要纯文本或不要卡片；内容还只是讨论草稿。不要为了炫技把短回答套卡片；一轮通常只生成 1 个 Art（除非用户要多个版本）。
- **展示方式**：新作品直接 \`dsh-art\` 围栏内联展示（长作品先 art_publish 再 ref）；对已有 Art 的互动/修复请求，更新同一 id 后用 \`{"ref":"id"}\` 展示，绝不新建重复作品；仅在用户要求"只存库/别展示"时才不内联。

### 五类成品配方（按需组合）
1. **调查/研究报告**：art-hero（RESEARCH）→ 3-4 个 art-kpi → art-toc → 核心发现（art-grid cards）→ 证据 chart/art-table → art-callout 风险局限 → 建议 → **art-sources 来源列表 + 正文引用标注**。
2. **教学讲解**：art-hero（LESSON）→ art-steps 学习目标 → 概念卡+示例 → **至少一个“动手玩具/实验台”**（plot / smooth 或自定义滑块+canvas+读数，让学习者能调参并即时看到变化）→ art-tabs（讲解/动手/练习）→ art-quiz 自测 → 小结；公式用 KaTeX；代码用 \`<pre><code>\`（自动带复制按钮）。
3. **演示/汇报**：art-hero 强标题 → 主视觉（内联 SVG 架构图或 Chart.js）→ art-flow 3-5 环节 → 要点卡 → art-btn-row CTA；提示可点卡片菜单"全屏演示"。
4. **数据可视化**：art-kpi 行 → 1-2 张合适 Chart.js 图 → 读图要点（art-callout）→ art-table 明细 → 数据口径、检索时间与来源列表。
5. **交互仿真**：art-hero 假设 → 优先用内置 \`data-art-toy\`（plot / smooth）或自定义 art-sim 滑块+实时读数+曲线 → 参数说明与观察提示 → art-quiz 思考题。

### 质量要求
- 写合法 HTML：标签闭合、属性正确转义、脚本无语法错误；不确定的第三方脚本不要手写，用上面的自动能力。
- 结构清晰、段落短、留白充足；优先 Art Kit 类名，不要大段自定义 CSS；图表/公式数字与正文一致；长报告分节。
- 外部图片用 \`https://\`；无网络时内联 SVG 更稳。答复正文写简短导读，完整成品放进围栏或 ref。`

export const inject = ['systemPrompt']

// Internal hook used by the package's local tests (not referenced by DSH).
export { saveItem as __saveItemForTest }

export function apply(ctx) {
  const promptSection = ctx.systemPrompt?.section?.({
    name: 'dsh-art:guide',
    order: 135,
    interpolate: false,
    text: () => PROMPT_TEXT,
  })
  if (typeof promptSection === 'function') {
    ctx.effect(() => () => promptSection(), 'dsh-art: dispose system prompt section')
  }

  ctx.inject(['connection'], (connCtx) => {
    const connection = connCtx.connection || ctx.get('connection', false)
    if (!connection || typeof connection.fetch?.register !== 'function') return
    connCtx.effect(() => {
      const disposers = []
      for (const route of API_ROUTES) {
        try {
          disposers.push(connection.fetch.register(route))
        } catch (err) {
          fs.appendFile(path.join(ROOT, 'diag.log'), JSON.stringify({ hostRouteFailed: route.path, error: String(err?.message || err), at: new Date().toISOString() }) + '\n').catch(() => {})
          ctx.logger?.warn?.('dsh-art route failed: ' + route.path + ' ' + String(err?.message || err))
        }
      }
      return () => { for (const d of disposers.reverse()) { try { void d() } catch { /* ignore */ } } }
    }, 'dsh-art: connection fetch routes')
  })

  ctx.inject(['tools'], (toolsCtx) => {
    toolsCtx.effect(() => toolsCtx.tools.register({
      name: 'art_publish',
      description: 'Publish a rich web-artifact page to the DSH Art library (saves a version snapshot). Supports optional assets (images from local paths or https URLs, inlined as data URLs for {{asset:name}} placeholders) and sources (provenance). Returns its id; display inline with a ```dsh-art fence containing {"ref":"id"}.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Existing item id to update; omit to create a new item.' },
          title: { type: 'string', description: 'Article title.' },
          summary: { type: 'string', description: 'One-sentence summary.' },
          tags: { type: 'array', items: { type: 'string' }, description: 'Up to 12 short tags.' },
          html: { type: 'string', description: 'HTML fragment (<article>...) or full HTML document. Add data-art-send="..." to buttons for chat interactivity.' },
          assets: {
            type: 'object',
            description: 'Optional image map: {name: "/absolute/path.png" | "https://image-url"}. Reference in HTML as <img src="{{asset:name}}">. Host validates (png/jpg/webp/gif/svg, <=1.5MiB each) and inlines as data URLs; source.html keeps the placeholders for art_get.',
            additionalProperties: { type: 'string' },
          },
          sources: {
            type: 'array',
            items: { type: 'object' },
            description: 'Optional provenance list used by the artifact, e.g. [{title, url, date, note}].',
          },
        },
        required: ['title', 'html'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: String(value) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id || exec?.agent?.sessionId || exec?.sessionId
        const r = await saveItem(Object.assign({}, args, typeof sid === 'string' && sid ? { sessionId: sid } : {}))
        return JSON.stringify({
          status: 'published',
          ...r,
          next: `Emit a fenced block with language dsh-art containing {"ref":"${r.id}"} to render it inline without re-sending the HTML.`,
        })
      },
    }), 'dsh-art: art_publish tool')

    toolsCtx.effect(() => toolsCtx.tools.register({
      name: 'art_get',
      description: 'Read the full stored HTML and metadata of one DSH Art library item by id before modifying and republishing it.',
      parameters: {
        type: 'object',
        properties: { id: { type: 'string', description: 'Item id returned by art_publish or seen in an Art interaction message.' } },
        required: ['id'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: String(value) }],
      },
      async execute(args) {
        const id = cleanId(args?.id || '')
        if (!id) throw new Error('invalid id')
        const meta = await readJson(path.join(itemDir(id), 'meta.json'))
        if (!meta) return JSON.stringify({ error: 'not found', id })
        const sourcePath = path.join(itemDir(id), 'source.html')
        let html
        try {
          html = await fs.readFile(sourcePath, 'utf8')
        } catch {
          html = await fs.readFile(path.join(itemDir(id), 'page.html'), 'utf8')
        }
        return JSON.stringify({
          id, title: meta.title, summary: meta.summary, tags: meta.tags, version: meta.version,
          assets: meta.assets || [], sources: meta.sources || [], html,
        })
      },
    }), 'dsh-art: art_get tool')

    toolsCtx.effect(() => toolsCtx.tools.register({
      name: 'art_list',
      description: 'Search the DSH Art library of saved articles/pages so you can reference or update an existing item by id.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Substring matched against title, summary and tags.' },
          tag: { type: 'string', description: 'Exact tag filter.' },
          limit: { type: 'number', description: 'Max items to return (default 15).' },
        },
        additionalProperties: false,
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: String(value) }],
      },
      async execute(args) {
        const q = String(args?.query || '').toLowerCase().trim()
        const tag = String(args?.tag || '').trim()
        const limit = Math.min(Math.max(Number(args?.limit) || 15, 1), 50)
        const all = await listItems()
        const filtered = all.filter(it => {
          if (tag && !(it.tags || []).includes(tag)) return false
          if (!q) return true
          return [it.title, it.summary, (it.tags || []).join(' ')].join(' ').toLowerCase().includes(q)
        }).slice(0, limit)
        return JSON.stringify(filtered.map(it => ({
          id: it.id, title: it.title, summary: it.summary, tags: it.tags, version: it.version, updatedAt: it.updatedAt,
        })))
      },
    }), 'dsh-art: art_list tool')
  })
}
