import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const source = readFileSync(path.join(here, '..', 'client.js'), 'utf8')
const packageName = JSON.parse(readFileSync(path.join(here, '..', 'package.json'), 'utf8')).name

function createMiniReact() {
  const slots = []
  let cursor = 0
  let component = null
  let lastProps = null
  let lastTree = null
  const React = {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) {
      const next = { ...(props ?? {}) }
      if (children.length === 1) next.children = children[0]
      else if (children.length > 1) next.children = children
      return { type, props: next }
    },
    useState(initial) {
      const index = cursor++
      if (!(index in slots)) {
        slots[index] = { kind: 'state', value: typeof initial === 'function' ? initial() : initial }
      }
      const slot = slots[index]
      return [slot.value, (next) => {
        const value = typeof next === 'function' ? next(slot.value) : next
        if (!Object.is(value, slot.value)) slot.value = value
      }]
    },
    useRef(initial) {
      const index = cursor++
      if (!(index in slots)) slots[index] = { kind: 'ref', value: { current: initial } }
      return slots[index].value
    },
    useEffect(effect, deps) {
      const index = cursor++
      const previous = slots[index]
      let shouldRun = false
      if (previous === undefined) {
        slots[index] = { kind: 'effect', deps, effect, cleanup: undefined, pending: true }
        shouldRun = true
      } else {
        const changed = !deps || !previous.deps || deps.length !== previous.deps.length
          || deps.some((value, i) => !Object.is(value, previous.deps[i]))
        if (changed) {
          if (typeof previous.cleanup === 'function') previous.cleanup()
          previous.deps = deps
          previous.effect = effect
          previous.cleanup = undefined
          previous.pending = true
          shouldRun = true
        }
      }
      return shouldRun
    },
  }
  React.useLayoutEffect = React.useEffect
  function render(Component, props) {
    component = Component
    lastProps = { ...props }
    cursor = 0
    lastTree = Component(lastProps)
    for (const slot of slots) {
      if (slot?.kind === 'effect' && slot.pending === true) {
        slot.pending = false
        const cleanup = slot.effect()
        slot.cleanup = typeof cleanup === 'function' ? cleanup : undefined
      }
    }
    return lastTree
  }
  return {
    React,
    render,
    rerender: () => render(component, lastProps),
    updateProps(patch) { lastProps = { ...lastProps, ...patch } },
    unmount() {
      for (const slot of slots) {
        if (typeof slot?.cleanup === 'function') slot.cleanup()
      }
    },
    setRef(index, value) { slots[index].value.current = value },
    get tree() { return lastTree },
  }
}

function walk(node, visit) {
  if (node === null || node === undefined || typeof node === 'boolean') return
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit)
    return
  }
  if (typeof node !== 'object') return
  visit(node)
  if (node.props) walk(node.props.children, visit)
}

function byClass(root, className) {
  const out = []
  walk(root, (node) => {
    const classes = typeof node.props?.className === 'string' ? node.props.className.split(/\s+/u) : []
    if (classes.includes(className)) out.push(node)
  })
  return out
}

function byRole(root, role) {
  const out = []
  walk(root, (node) => { if (node.props?.role === role) out.push(node) })
  return out
}

function textOf(node) {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (node !== null && typeof node === 'object') return textOf(node.props?.children)
  return ''
}

async function flush() {
  await new Promise((resolve) => setImmediate(resolve))
  await new Promise((resolve) => setImmediate(resolve))
}

function clickEvent() {
  return {
    currentTarget: null,
    target: null,
    preventDefault() {},
    stopPropagation() {},
    keyCode: 0,
    nativeEvent: { isComposing: false },
  }
}

function loadClient(options = {}) {
  const react = createMiniReact()
  let captured
  const windowStub = { __ModuleLoader__: { load(spec) { captured = spec } } }
  const dictionaries = {}
  const registered = []
  const injections = []
  const opened = []
  const styleElements = []
  const fetchCalls = []
  const documentListeners = new Map()
  const defaultViewListeners = new Map()
  const locale = options.locale ?? 'zh'
  const documentStub = {
    baseURI: 'http://127.0.0.1:53309/',
    createElement() {
      return {
        attrs: {},
        textContent: '',
        setAttribute(name, value) { this.attrs[name] = value },
        remove() { this.removed = true },
      }
    },
    head: { appendChild(element) { styleElements.push(element) } },
    addEventListener(type, listener, capture) {
      const key = `${type}:${capture === true ? 'capture' : 'bubble'}`
      if (!documentListeners.has(key)) documentListeners.set(key, new Set())
      documentListeners.get(key).add(listener)
    },
    removeEventListener(type, listener, capture) {
      const key = `${type}:${capture === true ? 'capture' : 'bubble'}`
      documentListeners.get(key)?.delete(listener)
    },
    defaultView: {
      addEventListener(type, listener) {
        if (!defaultViewListeners.has(type)) defaultViewListeners.set(type, new Set())
        defaultViewListeners.get(type).add(listener)
      },
      removeEventListener(type, listener) {
        defaultViewListeners.get(type)?.delete(listener)
      },
    },
  }
  const fetchStub = options.fetch ?? (async (url, init) => {
    fetchCalls.push({ url: String(url), init })
    return { status: 200, json: async () => ({ version: 1, ok: true, text: 'fetched', images: [] }) }
  })
  const evaluate = new Function('window', 'document', 'atob', 'TextDecoder', 'fetch', 'URL', 'Intl', source)
  evaluate(windowStub, documentStub, (value) => Buffer.from(value, 'base64').toString('binary'), TextDecoder, fetchStub, URL, Intl)
  assert.ok(captured !== undefined, 'client.js must call window.__ModuleLoader__.load')
  assert.equal(captured.id, packageName)
  const api = captured.factory((name) => {
    if (name === 'react') return react.React
    throw new Error(`unexpected require: ${name}`)
  })
  const ctx = {
    locale: {
      register(ns, lang, dict) {
        dictionaries[lang] = { ...(dictionaries[lang] ?? {}), ...dict }
        return () => {}
      },
      bind() {
        return (key) => dictionaries[locale]?.[key] ?? key
      },
    },
    effect(fn) {
      const dispose = fn()
      return typeof dispose === 'function' ? dispose : () => {}
    },
    slots: {
      inject(name, callback) {
        injections.push(name)
        callback(ctx)
      },
      register(options, component) {
        registered.push({ options, component })
        return () => {}
      },
    },
    uiWorkspace: { openSession(id) { opened.push(id) } },
  }
  api.apply(ctx)
  const entry = registered[0]
  const injectProps = typeof entry?.options?.inject === 'function' ? entry.options.inject() : {}
  function fireDocument(type, event = {}) {
    for (const listener of documentListeners.get(`${type}:capture`) ?? []) listener(event)
  }
  return {
    react, api, registered, injections, dictionaries, opened, styleElements, fetchCalls, entry, injectProps, documentStub,
    documentListeners, fireDocument,
  }
}

test('client: evaluates, registers locale/styles, and adds one user-message action slot', () => {
  const loaded = loadClient()
  assert.deepEqual([...loaded.api.inject].sort(), ['locale', 'slots', 'uiWorkspace'])
  assert.deepEqual(loaded.injections, ['conversation.chat.user-actions'])
  assert.equal(loaded.registered.length, 1)
  assert.equal(loaded.entry.options.name, 'conversation.chat.user-actions')
  assert.equal(loaded.entry.options.id, 'dshen-edit-resend')
  assert.equal(loaded.entry.options.order, 20)
  assert.equal(typeof loaded.entry.component, 'function')
  assert.equal(loaded.styleElements.length, 1)
  assert.equal(loaded.styleElements[0].attrs['data-dsh-edit-resend'], 'styles')
  assert.match(loaded.styleElements[0].textContent, /\.dshen-er-overlay/)
  assert.match(loaded.styleElements[0].textContent, /prefers-reduced-motion/)
  assert.equal(loaded.dictionaries.zh.action, '编辑并重发')
  assert.equal(loaded.dictionaries.en.action, 'Edit and resend')
  assert.equal(typeof loaded.injectProps.apiRequest, 'function')
  assert.equal(typeof loaded.injectProps.openSession, 'function')
  assert.equal(typeof loaded.injectProps.i18n, 'function')
})

test('client: initial render is an accessible pencil action beside copy, with no dialog', () => {
  const loaded = loadClient()
  const props = { ...loaded.injectProps, sessionId: 'session-parent', messageId: 'u-second' }
  const tree = loaded.react.render(loaded.entry.component, props)
  const [button] = byClass(tree, 'dshen-er-action')
  assert.ok(button, 'the message action must render')
  assert.equal(button.type, 'button')
  assert.equal(button.props['aria-label'], '编辑并重发（新建分支）')
  assert.equal(button.props.title, '编辑并重发（新建分支）')
  assert.equal(button.props['aria-haspopup'], 'dialog')
  assert.equal(button.props['aria-expanded'], 'false')
  assert.equal(button.props.disabled, false)
  assert.equal(byRole(tree, 'dialog').length, 0)
  assert.equal(button.props['data-action-ongoing'], undefined)
})

test('client: clicking edit loads the original message and opens a prefilled dialog with image and branch notices', async () => {
  const loaded = loadClient()
  const calls = []
  const mockApi = async (payload) => {
    calls.push(payload)
    return {
      version: 1, ok: true, text: '原句\n第二行', images: [{ name: 'screen.png', mediaType: 'image/png', width: 1467, height: 221 }],
    }
  }
  const props = { ...loaded.injectProps, apiRequest: mockApi, sessionId: 'session-parent', messageId: 'u-second' }
  loaded.react.render(loaded.entry.component, props)
  byClass(loaded.react.tree, 'dshen-er-action')[0].props.onClick()
  await flush()
  const tree = loaded.react.rerender()
  assert.deepEqual(calls, [{ action: 'read', sessionId: 'session-parent', messageId: 'u-second' }])
  const dialogs = byRole(tree, 'dialog')
  assert.equal(dialogs.length, 1)
  assert.equal(dialogs[0].props['aria-modal'], 'true')
  assert.equal(textOf(byClass(tree, 'dshen-er-title')[0]), '编辑并重发')
  assert.equal(textOf(byClass(tree, 'dshen-er-description')[0]), '修改后，会从这条消息之前分叉出一个新会话，并立即重发。原会话保留不变。')
  assert.equal(byClass(tree, 'dshen-er-heading').length, 1)
  assert.equal(byClass(tree, 'dshen-er-heading-copy').length, 1)
  assert.equal(byClass(tree, 'dshen-er-mark').length, 0, 'the decorative header icon tile is intentionally removed')
  assert.equal(byClass(byClass(tree, 'dshen-er-header')[0], 'dshen-er-description').length, 1, 'subtitle lives inside the header copy, not in the editor body')
  assert.equal(byClass(tree, 'dshen-er-body').length, 1)
  assert.equal(byClass(tree, 'dshen-er-content').length, 1)
  assert.equal(byClass(byClass(tree, 'dshen-er-content')[0], 'dshen-er-textarea').length, 1)
  assert.equal(byClass(tree, 'dshen-er-body')[0].props.children.props.className, 'dshen-er-content')
  assert.equal(byClass(tree, 'dshen-er-kbd').length, 2)
  assert.deepEqual(byClass(tree, 'dshen-er-kbd').map((key) => textOf(key)), ['Ctrl/⌘', 'Enter'])
  assert.match(textOf(byClass(tree, 'dshen-er-shortcut')[0]), /Ctrl\/⌘\+Enter重发/)
  const textarea = byClass(tree, 'dshen-er-textarea')[0]
  assert.equal(textarea.props.value, '原句\n第二行')
  assert.equal(textarea.props['aria-label'], '要重发的内容')
  assert.equal(textarea.props.readOnly, false)
  assert.match(textOf(byClass(tree, 'dshen-er-chip')[0]), /保留并重发图片：1 张/)
  assert.equal(byClass(tree, 'dshen-er-chip')[0].props.title, 'screen.png')
  assert.match(textOf(byClass(tree, 'dshen-er-note')[0]), /新分支只继承这条消息之前的对话/)
  assert.equal(byRole(tree, 'alert').length, 0)
  const action = byClass(tree, 'dshen-er-action')[0]
  assert.equal(action.props['aria-expanded'], 'true')
  assert.equal(action.props['data-action-ongoing'], '')
})

test('client: the editor textarea grows with its text, shrinks back above the CSS minimum, and cleans up its resize listener', async () => {
  const loaded = loadClient()
  const mockApi = async (payload) => {
    if (payload.action === 'read') return { version: 1, ok: true, text: '短句', images: [] }
    return { version: 1, ok: true, childId: 'session-child' }
  }
  const props = { ...loaded.injectProps, apiRequest: mockApi, sessionId: 'session-parent', messageId: 'u-second' }
  const resizeListeners = new Set()
  const fakeTextarea = {
    style: { height: 'auto', overflowY: 'auto' },
    value: '短句',
    scrollHeight: 236,
    ownerDocument: {
      activeElement: null,
      defaultView: {
        addEventListener(type, listener) { if (type === 'resize') resizeListeners.add(listener) },
        removeEventListener(type, listener) { if (type === 'resize') resizeListeners.delete(listener) },
      },
    },
    focus() {},
    setSelectionRange() {},
  }
  loaded.react.render(loaded.entry.component, props)
  loaded.react.setRef(9, fakeTextarea) // textareaRef: 7 useState slots + triggerRef + dialogRef
  byClass(loaded.react.tree, 'dshen-er-action')[0].props.onClick()
  await flush()
  let tree = loaded.react.rerender()
  assert.equal(fakeTextarea.style.height, '238px', 'height follows scrollHeight including the 2px border')
  assert.equal(resizeListeners.size, 1)
  fakeTextarea.scrollHeight = 404
  byClass(tree, 'dshen-er-textarea')[0].props.onChange({ target: { value: '多行\n文本\n继续变长' } })
  tree = loaded.react.rerender()
  assert.equal(fakeTextarea.style.height, '406px', 'editing taller text grows the field')
  fakeTextarea.scrollHeight = 96
  byClass(tree, 'dshen-er-textarea')[0].props.onChange({ target: { value: '短' } })
  tree = loaded.react.rerender()
  assert.equal(fakeTextarea.style.height, '98px', 'short text shrinks the inline height; CSS min-height keeps the floor')
  fakeTextarea.scrollHeight = 360
  for (const listener of resizeListeners) listener()
  assert.equal(fakeTextarea.style.height, '362px', 'width/font changes recalculate on window resize')
  const escape = clickEvent()
  escape.key = 'Escape'
  byClass(tree, 'dshen-er-overlay')[0].props.onKeyDown(escape)
  tree = loaded.react.rerender()
  assert.equal(byClass(tree, 'dshen-er-textarea').length, 0)
  assert.equal(resizeListeners.size, 0, 'resize listener is removed when the editor closes')
})

test('client: editing then submitting calls resend, opens the returned branch, and closes the dialog', async () => {
  const loaded = loadClient()
  const calls = []
  const mockApi = async (payload) => {
    calls.push(payload)
    if (payload.action === 'read') return { version: 1, ok: true, text: '原句', images: [] }
    return { version: 1, ok: true, childId: 'session-child', title: '原标题 (1)' }
  }
  const props = { ...loaded.injectProps, apiRequest: mockApi, sessionId: 'session-parent', messageId: 'u-second' }
  loaded.react.render(loaded.entry.component, props)
  byClass(loaded.react.tree, 'dshen-er-action')[0].props.onClick()
  await flush()
  let tree = loaded.react.rerender()
  byClass(tree, 'dshen-er-textarea')[0].props.onChange({ target: { value: '改好的句子' } })
  tree = loaded.react.rerender()
  assert.equal(byClass(tree, 'dshen-er-textarea')[0].props.value, '改好的句子')
  const submit = byClass(tree, 'dshen-er-btn-primary')[0]
  assert.equal(textOf(submit), '分叉并重发')
  submit.props.onClick()
  await flush()
  tree = loaded.react.rerender()
  assert.equal(calls.length, 2)
  assert.equal(calls[1].action, 'resend')
  assert.equal(calls[1].sessionId, 'session-parent')
  assert.equal(calls[1].messageId, 'u-second')
  assert.equal(calls[1].text, '改好的句子')
  assert.equal(typeof calls[1].clientTimeZone === 'undefined' || typeof calls[1].clientTimeZone === 'string', true)
  assert.deepEqual(loaded.opened, ['session-child'])
  assert.equal(byRole(tree, 'dialog').length, 0)
})

test('client: blank text with no images is rejected locally and never sent', async () => {
  const loaded = loadClient()
  const calls = []
  const mockApi = async (payload) => {
    calls.push(payload)
    return { version: 1, ok: true, text: '原句', images: [] }
  }
  const props = { ...loaded.injectProps, apiRequest: mockApi, sessionId: 'session-parent', messageId: 'u-second' }
  loaded.react.render(loaded.entry.component, props)
  byClass(loaded.react.tree, 'dshen-er-action')[0].props.onClick()
  await flush()
  let tree = loaded.react.rerender()
  byClass(tree, 'dshen-er-textarea')[0].props.onChange({ target: { value: '   ' } })
  tree = loaded.react.rerender()
  byClass(tree, 'dshen-er-btn-primary')[0].props.onClick()
  await flush()
  tree = loaded.react.rerender()
  assert.equal(calls.filter((call) => call.action === 'resend').length, 0)
  assert.equal(byRole(tree, 'alert').length, 1)
  assert.equal(textOf(byRole(tree, 'alert')[0]), '请输入要重发的内容，或保留至少一张图片。')
  assert.equal(loaded.opened.length, 0)
  assert.equal(byRole(tree, 'dialog').length, 1)
})

test('client: read failures use a readable error dialog with only a close action', async () => {
  const loaded = loadClient()
  const mockApi = async () => ({
    version: 1, ok: false, error: { code: 'unsupported-file', message: 'backend copy' },
  })
  const props = { ...loaded.injectProps, apiRequest: mockApi, sessionId: 'session-parent', messageId: 'u-file' }
  loaded.react.render(loaded.entry.component, props)
  byClass(loaded.react.tree, 'dshen-er-action')[0].props.onClick()
  await flush()
  const tree = loaded.react.rerender()
  assert.equal(textOf(byClass(tree, 'dshen-er-title')[0]), '无法编辑这条消息')
  assert.match(textOf(byRole(tree, 'alert')[0]), /文件附件/)
  assert.equal(byClass(tree, 'dshen-er-textarea').length, 0)
  assert.equal(byClass(tree, 'dshen-er-btn-primary').length, 1)
  assert.equal(textOf(byClass(tree, 'dshen-er-btn-primary')[0]), '关闭')
})

test('client: send-failed becomes a recovery dialog that opens the created branch without forking again', async () => {
  const loaded = loadClient()
  let count = 0
  const mockApi = async (payload) => {
    count += 1
    if (payload.action === 'read') return { version: 1, ok: true, text: '原句', images: [] }
    return {
      version: 1, ok: false, error: {
        code: 'send-failed', message: 'backend', detail: { childId: 'session-child', title: '原标题 (1)', reason: 'model rejected' },
      },
    }
  }
  const props = { ...loaded.injectProps, apiRequest: mockApi, sessionId: 'session-parent', messageId: 'u-second' }
  loaded.react.render(loaded.entry.component, props)
  byClass(loaded.react.tree, 'dshen-er-action')[0].props.onClick()
  await flush()
  let tree = loaded.react.rerender()
  byClass(tree, 'dshen-er-btn-primary')[0].props.onClick()
  await flush()
  tree = loaded.react.rerender()
  assert.equal(count, 2)
  assert.equal(byRole(tree, 'dialog').length, 1)
  assert.equal(byRole(tree, 'alert').length, 1)
  assert.equal(textOf(byClass(tree, 'dshen-er-title')[0]), '新分支已创建，但消息没有发出')
  assert.equal(textOf(byRole(tree, 'alert')[0]), '新分支已创建，但重发失败')
  assert.equal(textOf(byRole(tree, 'alert')[0]).includes('model rejected'), false, 'raw host detail is not shown')
  assert.match(textOf(byClass(tree, 'dshen-er-chip')[0]), /新分支：原标题 \(1\)/)
  assert.match(textOf(byClass(tree, 'dshen-er-note')[0]), /原会话没有改变/)
  assert.equal(byClass(tree, 'dshen-er-textarea').length, 0, 'no editable resend form remains')
  assert.equal(loaded.opened.length, 0)
  const recoveryButtons = [...byClass(tree, 'dshen-er-btn')]
  assert.deepEqual(recoveryButtons.map((button) => textOf(button)), ['关闭', '打开新分支'])
  assert.equal(recoveryButtons.some((button) => textOf(button) === '分叉并重发'), false)
  byClass(tree, 'dshen-er-btn-primary')[0].props.onClick()
  tree = loaded.react.rerender()
  assert.deepEqual(loaded.opened, ['session-child'])
  assert.equal(count, 2, 'recovery only opens the existing child; it never calls resend again')
  assert.equal(byRole(tree, 'dialog').length, 0)
})

test('client: success followed by an automatic-open failure gets an accurate recovery state', async () => {
  const loaded = loadClient()
  const mockApi = async (payload) => {
    if (payload.action === 'read') return { version: 1, ok: true, text: '原句', images: [] }
    return { version: 1, ok: true, childId: 'session-child', title: '原标题 (1)' }
  }
  const props = {
    ...loaded.injectProps,
    apiRequest: mockApi,
    openSession: () => { throw new Error('open broke') },
    sessionId: 'session-parent',
    messageId: 'u-second',
  }
  loaded.react.render(loaded.entry.component, props)
  byClass(loaded.react.tree, 'dshen-er-action')[0].props.onClick()
  await flush()
  let tree = loaded.react.rerender()
  byClass(tree, 'dshen-er-btn-primary')[0].props.onClick()
  await flush()
  tree = loaded.react.rerender()
  assert.equal(textOf(byClass(tree, 'dshen-er-title')[0]), '消息已重发，但无法自动打开新分支')
  assert.match(textOf(byRole(tree, 'alert')[0]), /无法自动打开新分支：open broke/)
  assert.match(textOf(byClass(tree, 'dshen-er-note')[0]), /新分支已经收到修改后的消息/)
  assert.deepEqual(byClass(tree, 'dshen-er-btn').map((button) => textOf(button)), ['关闭', '打开新分支'])
  loaded.react.updateProps({ openSession: (id) => loaded.opened.push(id) })
  tree = loaded.react.rerender()
  byClass(tree, 'dshen-er-btn-primary')[0].props.onClick()
  tree = loaded.react.rerender()
  assert.deepEqual(loaded.opened, ['session-child'])
  assert.equal(byRole(tree, 'dialog').length, 0)
})

test('client: an ordinary resend error stays editable but hides raw backend detail', async () => {
  const loaded = loadClient()
  let count = 0
  const mockApi = async (payload) => {
    count += 1
    if (payload.action === 'read') return { version: 1, ok: true, text: '原句', images: [] }
    return {
      version: 1, ok: false, error: { code: 'fork-failed', message: 'backend copy', detail: 'sessions.retain: unknown session' },
    }
  }
  const props = { ...loaded.injectProps, apiRequest: mockApi, sessionId: 'session-parent', messageId: 'u-second' }
  loaded.react.render(loaded.entry.component, props)
  byClass(loaded.react.tree, 'dshen-er-action')[0].props.onClick()
  await flush()
  let tree = loaded.react.rerender()
  byClass(tree, 'dshen-er-btn-primary')[0].props.onClick()
  await flush()
  tree = loaded.react.rerender()
  assert.equal(count, 2)
  assert.equal(byRole(tree, 'dialog').length, 1)
  assert.equal(textOf(byClass(tree, 'dshen-er-title')[0]), '编辑并重发')
  assert.equal(textOf(byRole(tree, 'alert')[0]), '新建分支失败')
  assert.equal(textOf(byRole(tree, 'alert')[0]).includes('sessions.retain'), false)
  assert.equal(byClass(tree, 'dshen-er-textarea')[0].props.value, '原句')
  assert.equal(textOf(byClass(tree, 'dshen-er-btn-primary')[0]), '分叉并重发')
  assert.equal(loaded.opened.length, 0)
})

test('client: Escape and mask close an idle dialog; Ctrl+Enter submits edited content', async () => {
  const loaded = loadClient()
  const calls = []
  const mockApi = async (payload) => {
    calls.push(payload)
    if (payload.action === 'read') return { version: 1, ok: true, text: '原句', images: [] }
    return { version: 1, ok: true, childId: 'session-child' }
  }
  const props = { ...loaded.injectProps, apiRequest: mockApi, sessionId: 'session-parent', messageId: 'u-second' }
  loaded.react.render(loaded.entry.component, props)
  byClass(loaded.react.tree, 'dshen-er-action')[0].props.onClick()
  await flush()
  let tree = loaded.react.rerender()
  const escape = clickEvent()
  escape.key = 'Escape'
  byClass(tree, 'dshen-er-overlay')[0].props.onKeyDown(escape)
  tree = loaded.react.rerender()
  assert.equal(byRole(tree, 'dialog').length, 0)
  assert.equal(byClass(tree, 'dshen-er-action')[0].props['aria-expanded'], 'false')

  byClass(tree, 'dshen-er-action')[0].props.onClick()
  await flush()
  tree = loaded.react.rerender()
  byClass(tree, 'dshen-er-textarea')[0].props.onChange({ target: { value: '快捷提交' } })
  tree = loaded.react.rerender()
  const submitKey = clickEvent()
  submitKey.key = 'Enter'
  submitKey.ctrlKey = true
  byClass(tree, 'dshen-er-overlay')[0].props.onKeyDown(submitKey)
  await flush()
  tree = loaded.react.rerender()
  assert.equal(calls.filter((call) => call.action === 'resend').length, 1)
  assert.equal(calls.filter((call) => call.action === 'resend')[0].text, '快捷提交')
  assert.deepEqual(loaded.opened, ['session-child'])
  assert.equal(byRole(tree, 'dialog').length, 0)
})

test('client: document-level keyboard ownership survives focus loss and ignores IME closing keydowns', async () => {
  const loaded = loadClient()
  const calls = []
  const mockApi = async (payload) => {
    calls.push(payload)
    if (payload.action === 'read') return { version: 1, ok: true, text: '原句', images: [] }
    return { version: 1, ok: true, childId: 'session-child' }
  }
  const props = { ...loaded.injectProps, apiRequest: mockApi, sessionId: 'session-parent', messageId: 'u-second' }
  loaded.react.render(loaded.entry.component, props)
  byClass(loaded.react.tree, 'dshen-er-action')[0].props.onClick()
  await flush()
  let tree = loaded.react.rerender()
  byClass(tree, 'dshen-er-textarea')[0].props.onChange({ target: { value: '输入法测试' } })
  tree = loaded.react.rerender()
  assert.equal(loaded.documentListeners.get('keydown:capture').size, 1)
  const enter = () => {
    const event = clickEvent()
    event.key = 'Enter'
    event.ctrlKey = true
    return event
  }
  loaded.fireDocument('compositionstart', {})
  loaded.fireDocument('keydown', enter())
  loaded.fireDocument('compositionend', {})
  loaded.fireDocument('keydown', enter()) // late closing keydown while composition key is still held
  await flush()
  tree = loaded.react.rerender()
  assert.equal(calls.filter((call) => call.action === 'resend').length, 0, 'IME composition must not trigger submit')
  assert.equal(byRole(tree, 'dialog').length, 1)
  loaded.fireDocument('keyup', {})
  loaded.fireDocument('keydown', enter())
  await flush()
  tree = loaded.react.rerender()
  assert.equal(calls.filter((call) => call.action === 'resend').length, 1)
  assert.deepEqual(loaded.opened, ['session-child'])
  assert.equal(byRole(tree, 'dialog').length, 0)
  assert.equal(loaded.documentListeners.get('keydown:capture').size, 0, 'listeners are disposed with the dialog')
})

test('client: apiRequest posts versioned JSON to the same-origin shared API route', async () => {
  const loaded = loadClient()
  const result = await loaded.injectProps.apiRequest({ action: 'read', sessionId: 'session-parent', messageId: 'u-second' })
  assert.deepEqual(result, { version: 1, ok: true, text: 'fetched', images: [] })
  assert.equal(loaded.fetchCalls.length, 1)
  assert.equal(loaded.fetchCalls[0].url, 'http://127.0.0.1:53309/api/dsh-edit-resend')
  assert.equal(loaded.fetchCalls[0].init.method, 'POST')
  assert.equal(loaded.fetchCalls[0].init.credentials, 'same-origin')
  assert.equal(loaded.fetchCalls[0].init.headers['content-type'], 'application/json')
  assert.deepEqual(JSON.parse(loaded.fetchCalls[0].init.body), {
    version: 1, action: 'read', sessionId: 'session-parent', messageId: 'u-second',
  })
})

test('client: an unreachable route becomes a readable connection error, not a successful edit', async () => {
  const loaded = loadClient({ fetch: async () => { throw new Error('offline') } })
  const props = { ...loaded.injectProps, sessionId: 'session-parent', messageId: 'u-second' }
  loaded.react.render(loaded.entry.component, props)
  byClass(loaded.react.tree, 'dshen-er-action')[0].props.onClick()
  await flush()
  const tree = loaded.react.rerender()
  assert.match(textOf(byRole(tree, 'alert')[0]), /无法连接本地插件：offline/)
  assert.equal(textOf(byClass(tree, 'dshen-er-title')[0]), '无法编辑这条消息')
})
