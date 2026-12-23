import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_EDIT_TEXT_LENGTH,
  analyzeMessage,
  buildPromptContent,
  findMessage,
  imageView,
  incrementedForkTitle,
  planRewrite,
} from '../lib/rewrite.js'
import {
  API_PATH,
  API_VERSION,
  createEditResendHandler,
} from '../lib/api.js'
import { apply, inject, name } from '../index.js'

const PARENT = 'session-parent'
const CHILD = 'session-child'
const IMG_REF = {
  attachmentId: 'sha256:image-a',
  mediaType: 'image/png',
  bytes: 4,
  width: 1467,
  height: 221,
  name: 'screen.png',
}

function ev(seq, type, data, extra = {}) {
  return { seq, time: 1_700_000_000_000 + seq, type, data, ...extra }
}

function user(seq, id, content, source = { kind: 'user' }, extra = {}) {
  return ev(seq, 'user/message', { id, role: 'user', content, source }, { surfaceOp: 'append', ...extra })
}

function fixtureEvents(imageRef = IMG_REF) {
  return [
    ev(0, 'turn/start', { turn: 1 }),
    user(1, 'u-first', [{ type: 'text', text: '第一条' }]),
    ev(2, 'turn/end', { turn: 1, reason: { kind: 'completed' } }),
    ev(3, 'turn/start', { turn: 2 }),
    user(4, 'u-second', [{ type: 'image', attachment: imageRef }, { type: 'text', text: '第二条' }]),
    user(5, 'c-runtime', [{ type: 'text', text: '<system-reminder>runtime</system-reminder>' }], { kind: 'runtime-context' }),
    ev(6, 'assistant/message', { turn: 2, step: 1, message: { id: 'a1', role: 'assistant', content: [] } }),
    ev(7, 'turn/end', { turn: 2, reason: { kind: 'aborted', reason: { kind: 'user' } } }),
    ev(8, 'turn/start', { turn: 3 }),
    user(9, 'u-third', [{ type: 'text', text: '第三条' }]),
    ev(10, 'step/start', { turn: 3, step: 1 }),
    user(11, 'u-file', [{ type: 'file', attachment: { attachmentId: 'sha256:file', name: 'notes.pdf', bytes: 99 } }]),
  ]
}

function post(body, method = 'POST', raw = false) {
  return new Request(`http://127.0.0.1${API_PATH}`, {
    method,
    headers: { 'content-type': 'application/json' },
    ...(method === 'GET' ? {} : { body: raw ? body : JSON.stringify({ version: API_VERSION, ...body }) }),
  })
}

function makeHarness(options = {}) {
  const events = options.events ?? fixtureEvents()
  const calls = []
  const warnings = []
  const session = {
    id: PARENT,
    readEvents: async () => events,
    snapshotEvents: () => events,
    ownEvents: () => [],
  }
  const parentTitle = 'parentTitle' in options ? options.parentTitle : '原标题'
  const titles = options.titles ?? []
  const controller = options.controller === undefined
    ? {
      list: async () => ({
        items: [
          ...(parentTitle === undefined ? [] : [{ sessionId: PARENT, projections: { kind: 'sequenced', asOfSeq: 1, values: { title: parentTitle } } }]),
          ...titles.map((title, index) => ({
            sessionId: `session-taken-${index}`,
            projections: { kind: 'cached', asOfSeq: 1, values: { title } },
          })),
        ],
      }),
      fork: async (request) => {
        calls.push(['fork', request])
        if (options.forkError) throw options.forkError
        return { sessionId: options.childId ?? CHILD }
      },
      rename: async (request) => {
        calls.push(['rename', request])
        if (options.renameError) throw options.renameError
        return { title: request.title, seq: 100 }
      },
      prompt: async (request, signal) => {
        calls.push(['prompt', request, signal])
        if (options.promptError) throw options.promptError
        return { accepted: true }
      },
    }
    : options.controller
  const titleService = options.titleService === false
    ? undefined
    : { get: () => (parentTitle === undefined ? undefined : { title: parentTitle, eventSeq: 1, updatedAt: 1, messageSeqs: [], source: { kind: 'fallback' } }) }
  const ctx = {
    agents: { get: (id) => (id === PARENT ? { id: PARENT, session } : undefined) },
    attachments: {
      readImage: async (ref) => {
        calls.push(['readImage', ref])
        if (options.imageError || ref.attachmentId === 'sha256:missing') throw new Error('attachment missing')
        return { ref, data: new Uint8Array(Buffer.from(`bytes:${ref.attachmentId}`)) }
      },
    },
    get: (service) => {
      if (service === 'sessionController') return options.noController ? undefined : controller
      if (service === 'sessionTitle') return titleService
      return undefined
    },
  }
  const handle = createEditResendHandler({
    ctx,
    warn: (message) => warnings.push(message),
    randomUUID: () => 'request-fixed',
  })
  return { handle, calls, warnings, events, controller, session }
}

async function requestJson(handle, body) {
  const response = await handle(post(body))
  return { status: response.status, body: await response.json() }
}

test('planRewrite: first, older, stopped, and failed-turn messages all cut before the target user event', () => {
  const events = fixtureEvents()
  assert.deepEqual(
    { ok: true, seq: 1, atSeq: 0, text: '第一条', imageCount: 0 },
    (({ seq, atSeq, text, images }) => ({ ok: true, seq, atSeq, text, imageCount: images.length }))(planRewrite(events, 'u-first')),
  )
  const second = planRewrite(events, 'u-second')
  assert.equal(second.ok, true)
  assert.equal(second.seq, 4)
  assert.equal(second.atSeq, 3, 'cut includes turn 2 start but excludes the target message')
  assert.equal(second.text, '第二条')
  assert.deepEqual(second.images, [IMG_REF])
  assert.equal(events[second.atSeq].seq, 3)

  const third = planRewrite(events, 'u-third')
  assert.equal(third.ok, true)
  assert.equal(third.atSeq, 8, 'a stopped or still-open turn is cut before its user message')
  assert.equal(events.slice(second.atSeq + 1).some((event) => event.data?.id === 'u-second'), true)
})

test('analyzeMessage / planRewrite reject injected, synthetic, empty, and file messages', () => {
  const events = fixtureEvents()
  assert.equal(planRewrite(events, 'c-runtime').code, 'not-user-message')
  assert.equal(planRewrite(events, 'missing').code, 'message-not-found')
  assert.equal(planRewrite(events, 'u-file').code, 'unsupported-file')
  assert.equal(planRewrite(events, '').code, 'bad-request')
  const replacement = user(20, 'u-replaced', [{ type: 'text', text: 'old' }], { kind: 'user' }, {
    surfaceOp: { op: 'replace', startSeq: 1, endSeq: 1 },
  })
  assert.equal(analyzeMessage(replacement).code, 'not-user-message')
  const blank = user(21, 'u-blank', [{ type: 'text', text: '  \n ' }])
  assert.equal(analyzeMessage(blank).code, 'empty-message')
  const unknown = user(22, 'u-unknown', [{ type: 'tool-call', id: 'x' }])
  assert.equal(analyzeMessage(unknown).code, 'unsupported-content')
  const incomplete = user(23, 'u-bad-image', [{ type: 'image', attachment: { mediaType: 'image/png' } }])
  assert.equal(analyzeMessage(incomplete).code, 'unsupported-content')
  assert.equal(findMessage(events, 'u-second')?.seq, 4)
  assert.equal(findMessage(events, 'missing'), undefined)
})

test('planRewrite keeps inherited prefix events: a branch of a branch can be rewritten again', () => {
  const inherited = [
    ev(0, 'session/fork-marker', {}),
    user(1, 'u-inherited', [{ type: 'text', text: 'from parent' }]),
    ev(2, 'turn/end', { turn: 99, reason: { kind: 'forked' } }),
    ev(3, 'turn/start', { turn: 1 }),
    user(4, 'u-new', [{ type: 'text', text: 'own prompt' }]),
  ]
  // seq 0 is non-empty; a real inherited message still has its original seq-1.
  assert.equal(planRewrite(inherited, 'u-inherited').atSeq, 0)
  assert.equal(planRewrite(inherited, 'u-new').atSeq, 3)
  const noPrefix = [{ seq: 1, type: 'user/message', surfaceOp: 'append', data: { id: 'u0', role: 'user', content: [{ type: 'text', text: 'x' }], source: { kind: 'user' } } }]
  assert.equal(planRewrite(noPrefix, 'u0').code, 'cannot-fork')
})

test('buildPromptContent replaces text at its original position, preserves image order, and reads every image', async () => {
  const content = [
    { type: 'image', attachment: { ...IMG_REF, attachmentId: 'img-1', name: 'a.png' } },
    { type: 'text', text: 'old one' },
    { type: 'image', attachment: { ...IMG_REF, attachmentId: 'img-2', name: 'b.png' } },
    { type: 'text', text: 'old two' },
  ]
  const plan = { ok: true, seq: 4, atSeq: 3, text: 'old one\nold two', images: [content[0].attachment, content[2].attachment], content }
  const loaded = []
  const result = await buildPromptContent(plan, 'new text\nline 2', async (ref) => {
    loaded.push(ref.attachmentId)
    return `base64:${ref.attachmentId}`
  })
  assert.equal(result.ok, true)
  assert.deepEqual(loaded, ['img-1', 'img-2'])
  assert.deepEqual(result.content, [
    { type: 'image', mediaType: 'image/png', data: 'base64:img-1', name: 'a.png' },
    { type: 'text', text: 'new text\nline 2' },
    { type: 'image', mediaType: 'image/png', data: 'base64:img-2', name: 'b.png' },
  ])
})

test('buildPromptContent accepts image-only content, validates emptiness/length, and reports unreadable images', async () => {
  const imageOnly = [{ type: 'image', attachment: IMG_REF }]
  const plan = { ok: true, seq: 4, atSeq: 3, text: '', images: [IMG_REF], content: imageOnly }
  const withoutText = await buildPromptContent(plan, '   ', async () => 'AAAA')
  assert.deepEqual(withoutText, { ok: true, content: [{ type: 'image', mediaType: 'image/png', data: 'AAAA', name: 'screen.png' }] })
  const errors = await buildPromptContent({ ...plan, images: [], content: [] }, '   ', async () => 'x')
  assert.equal(errors.code, 'empty-text')
  const tooLong = await buildPromptContent({ ...plan, content: [] }, 'x'.repeat(MAX_EDIT_TEXT_LENGTH + 1), async () => 'x')
  assert.equal(tooLong.code, 'bad-request')
  let called = 0
  const failed = await buildPromptContent(plan, '', async () => {
    called += 1
    throw new Error('bad disk')
  })
  assert.equal(failed.code, 'image-unavailable')
  assert.equal(failed.detail, 'bad disk')
  assert.equal(called, 1)
  assert.equal((await buildPromptContent(plan, 'x', async () => '')).code, 'image-unavailable')
  assert.deepEqual(imageView(IMG_REF), { name: 'screen.png', mediaType: 'image/png', width: 1467, height: 221 })
})

test('incrementedForkTitle numbers, skips taken titles, and keeps parenthesis style', () => {
  assert.equal(incrementedForkTitle('标题', []), '标题 (1)')
  assert.equal(incrementedForkTitle('标题', ['标题 (1)', '标题 (2)']), '标题 (3)')
  assert.equal(incrementedForkTitle('标题 (1)', ['标题 (2)']), '标题 (3)')
  assert.equal(incrementedForkTitle('讨论（1）', ['讨论（2）']), '讨论（3）')
  assert.equal(incrementedForkTitle('a (999999999999999999999999)', []), 'a (1000000000000000000000000)')
})

test('API read: returns editable text and image metadata for the addressed message', async () => {
  const { handle, calls } = makeHarness()
  const { status, body } = await requestJson(handle, { action: 'read', sessionId: PARENT, messageId: 'u-second' })
  assert.equal(status, 200)
  assert.deepEqual(body, {
    version: 1,
    ok: true,
    text: '第二条',
    images: [{ name: 'screen.png', mediaType: 'image/png', width: 1467, height: 221 }],
  })
  assert.deepEqual(calls, [], 'reading never forks, renames, prompts, or reads image bytes')
})

test('API read: returns structured editable failures', async () => {
  const { handle, calls } = makeHarness()
  const runtime = await requestJson(handle, { action: 'read', sessionId: PARENT, messageId: 'c-runtime' })
  assert.equal(runtime.status, 422)
  assert.equal(runtime.body.ok, false)
  assert.equal(runtime.body.error.code, 'not-user-message')
  const file = await requestJson(handle, { action: 'read', sessionId: PARENT, messageId: 'u-file' })
  assert.equal(file.status, 422)
  assert.equal(file.body.error.code, 'unsupported-file')
  const missing = await requestJson(handle, { action: 'read', sessionId: PARENT, messageId: 'missing' })
  assert.equal(missing.status, 404)
  assert.equal(missing.body.error.code, 'message-not-found')
  const session = await requestJson(handle, { action: 'read', sessionId: 'session-other', messageId: 'u-first' })
  assert.equal(session.status, 404)
  assert.equal(session.body.error.code, 'session-not-found')
  assert.deepEqual(calls, [])
})

test('API resend: reads images BEFORE forking, forks at target seq-1, renames, then prompts the new child only', async () => {
  const { handle, calls, events } = makeHarness({ titles: ['原标题 (1)'] })
  const snapshot = JSON.stringify(events)
  const { status, body } = await requestJson(handle, {
    action: 'resend', sessionId: PARENT, messageId: 'u-second', text: '第二条（已修改）', clientTimeZone: 'Asia/Singapore',
  })
  assert.equal(status, 200)
  assert.deepEqual(body, { version: 1, ok: true, childId: CHILD, title: '原标题 (2)' })
  assert.equal(calls[0][0], 'readImage')
  assert.deepEqual(calls[0][1], IMG_REF)
  const forkIndex = calls.findIndex((entry) => entry[0] === 'fork')
  const renameIndex = calls.findIndex((entry) => entry[0] === 'rename')
  const promptIndex = calls.findIndex((entry) => entry[0] === 'prompt')
  assert.ok(calls[0][0] === 'readImage' && forkIndex > 0 && renameIndex > forkIndex && promptIndex > renameIndex)
  assert.deepEqual(calls[forkIndex][1], { sessionId: PARENT, atSeq: 3 })
  assert.deepEqual(calls[renameIndex][1], { sessionId: CHILD, title: '原标题 (2)' })
  const prompt = calls[promptIndex][1]
  assert.equal(calls[promptIndex][2] instanceof AbortSignal, true)
  assert.deepEqual(prompt, {
    requestId: 'request-fixed',
    sessionId: CHILD,
    mode: 'queue',
    clientTimeZone: 'Asia/Singapore',
    content: [
      {
        type: 'image',
        mediaType: 'image/png',
        data: Buffer.from(`bytes:${IMG_REF.attachmentId}`).toString('base64'),
        name: 'screen.png',
      },
      { type: 'text', text: '第二条（已修改）' },
    ],
  })
  assert.equal(calls.some((entry) => entry[0] === 'prompt' && entry[1].sessionId === PARENT), false)
  assert.equal(JSON.stringify(events), snapshot, 'the original event log is never mutated')
})

test('API resend: works for the first message, a stopped turn, and an image-only message', async () => {
  const first = makeHarness()
  const firstResult = await requestJson(first.handle, {
    action: 'resend', sessionId: PARENT, messageId: 'u-first', text: 'first edited',
  })
  assert.equal(firstResult.status, 200)
  assert.deepEqual(first.calls.find((entry) => entry[0] === 'fork')[1], { sessionId: PARENT, atSeq: 0 })

  const stopped = makeHarness()
  const stoppedResult = await requestJson(stopped.handle, {
    action: 'resend', sessionId: PARENT, messageId: 'u-third', text: 'third edited',
  })
  assert.equal(stoppedResult.status, 200)
  assert.deepEqual(stopped.calls.find((entry) => entry[0] === 'fork')[1], { sessionId: PARENT, atSeq: 8 })
  const stoppedPrompt = stopped.calls.find((entry) => entry[0] === 'prompt')[1]
  assert.deepEqual(stoppedPrompt.content, [{ type: 'text', text: 'third edited' }])
  assert.equal('clientTimeZone' in stoppedPrompt, false)

  const events = fixtureEvents()
  events[7] = ev(7, 'turn/end', { turn: 2, reason: { kind: 'error', error: { message: 'failed', code: 'E', status: 500 } } })
  events[4] = user(4, 'u-image', [{ type: 'image', attachment: IMG_REF }])
  const imageOnly = makeHarness({ events })
  const imageResult = await requestJson(imageOnly.handle, {
    action: 'resend', sessionId: PARENT, messageId: 'u-image', text: '   ',
  })
  assert.equal(imageResult.status, 200)
  const imagePrompt = imageOnly.calls.find((entry) => entry[0] === 'prompt')[1]
  assert.equal(imagePrompt.content.length, 1)
  assert.equal(imagePrompt.content[0].type, 'image')
})

test('API resend: a branch of a branch can rewrite inherited history and a stopped open prefix', async () => {
  const inherited = [
    ev(0, 'session/fork-marker', {}),
    user(1, 'u-inherited', [{ type: 'text', text: 'inherited' }]),
    ev(2, 'turn/end', { turn: 99, reason: { kind: 'forked' } }),
    ev(3, 'turn/start', { turn: 1 }),
    user(4, 'u-own', [{ type: 'text', text: 'own' }]),
    ev(5, 'step/start', { turn: 1, step: 1 }),
  ]
  const first = makeHarness({ events: inherited })
  const one = await requestJson(first.handle, { action: 'resend', sessionId: PARENT, messageId: 'u-inherited', text: 'rewrite inherited' })
  assert.equal(one.status, 200)
  assert.deepEqual(first.calls.find((entry) => entry[0] === 'fork')[1], { sessionId: PARENT, atSeq: 0 })
  const second = makeHarness({ events: inherited })
  const two = await requestJson(second.handle, { action: 'resend', sessionId: PARENT, messageId: 'u-own', text: 'rewrite own' })
  assert.equal(two.status, 200)
  assert.deepEqual(second.calls.find((entry) => entry[0] === 'fork')[1], { sessionId: PARENT, atSeq: 3 })
})

test('API resend: image read failure aborts BEFORE fork; fork failure never prompts; send failure reports partial state', async () => {
  const brokenImage = makeHarness({
    events: [
      ...fixtureEvents().slice(0, 4),
      user(4, 'u-image', [{ type: 'image', attachment: { ...IMG_REF, attachmentId: 'sha256:missing' } }]),
    ],
  })
  const imageResult = await requestJson(brokenImage.handle, { action: 'resend', sessionId: PARENT, messageId: 'u-image', text: 'x' })
  assert.equal(imageResult.status, 422)
  assert.equal(imageResult.body.error.code, 'image-unavailable')
  assert.equal(brokenImage.calls.some((entry) => entry[0] === 'fork'), false)
  assert.equal(brokenImage.calls.some((entry) => entry[0] === 'prompt'), false)

  const forkFailure = makeHarness({ forkError: new Error('cannot fork') })
  const forkResult = await requestJson(forkFailure.handle, { action: 'resend', sessionId: PARENT, messageId: 'u-second', text: 'x' })
  assert.equal(forkResult.status, 502)
  assert.equal(forkResult.body.error.code, 'fork-failed')
  assert.equal(forkFailure.calls.some((entry) => entry[0] === 'prompt'), false)

  const sendFailure = makeHarness({ promptError: new Error('model rejected') })
  const sendResult = await requestJson(sendFailure.handle, { action: 'resend', sessionId: PARENT, messageId: 'u-second', text: 'x' })
  assert.equal(sendResult.status, 502)
  assert.equal(sendResult.body.error.code, 'send-failed')
  assert.deepEqual(sendResult.body.error.detail, { childId: CHILD, title: '原标题 (1)', reason: 'model rejected' })
  assert.equal(sendFailure.warnings.some((line) => line.includes(`prompt on child ${CHILD}`)), true)
})

test('API resend: title failures are non-fatal, missing titles skip rename, and unavailable controller is explicit', async () => {
  const renameFailure = makeHarness({ renameError: new Error('title failed') })
  const renamed = await requestJson(renameFailure.handle, { action: 'resend', sessionId: PARENT, messageId: 'u-first', text: 'x' })
  assert.equal(renamed.status, 200)
  assert.equal('title' in renamed.body, false)
  assert.equal(renameFailure.warnings.some((line) => line.includes('branch rename failed')), true)
  assert.equal(renameFailure.calls.filter((entry) => entry[0] === 'prompt').length, 1)

  const untitled = makeHarness({ parentTitle: undefined })
  const untitledResult = await requestJson(untitled.handle, { action: 'resend', sessionId: PARENT, messageId: 'u-first', text: 'x' })
  assert.equal(untitledResult.status, 200)
  assert.equal(untitled.calls.some((entry) => entry[0] === 'rename'), false)

  const fromList = makeHarness({ titleService: false, parentTitle: '列表标题', titles: ['列表标题 (1)'] })
  const listResult = await requestJson(fromList.handle, { action: 'resend', sessionId: PARENT, messageId: 'u-first', text: 'x' })
  assert.equal(listResult.status, 200)
  assert.equal(listResult.body.title, '列表标题 (2)')

  const noController = makeHarness({ noController: true })
  const missing = await requestJson(noController.handle, { action: 'resend', sessionId: PARENT, messageId: 'u-first', text: 'x' })
  assert.equal(missing.status, 503)
  assert.equal(missing.body.error.code, 'controller-unavailable')
  assert.equal(noController.calls.length, 0)
})

test('API: validates method, JSON, version, action, ids, and text before touching services', async () => {
  const { handle, calls } = makeHarness()
  const method = await handle(post({}, 'GET'))
  assert.equal(method.status, 405)
  assert.equal((await method.json()).error.code, 'method-not-allowed')
  const badJson = await handle(post('{oops', 'POST', true))
  assert.equal(badJson.status, 400)
  assert.equal((await badJson.json()).error.code, 'bad-request')
  const wrongVersion = await handle(new Request(`http://127.0.0.1${API_PATH}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ version: 2, action: 'read' }),
  }))
  assert.equal(wrongVersion.status, 400)
  assert.equal((await wrongVersion.json()).error.code, 'bad-request')
  const unknown = await requestJson(handle, { action: 'explode', sessionId: PARENT, messageId: 'u-first' })
  assert.equal(unknown.status, 400)
  const badSession = await requestJson(handle, { action: 'read', sessionId: '  ', messageId: 'u-first' })
  assert.equal(badSession.status, 400)
  assert.equal(badSession.body.error.code, 'bad-request')
  const badText = await requestJson(handle, { action: 'resend', sessionId: PARENT, messageId: 'u-first', text: 42 })
  assert.equal(badText.status, 400)
  const emptyText = await requestJson(handle, { action: 'resend', sessionId: PARENT, messageId: 'u-first', text: '   ' })
  assert.equal(emptyText.status, 422)
  assert.equal(emptyText.body.error.code, 'empty-text')
  assert.equal((await requestJson(handle, { action: 'read', sessionId: PARENT, messageId: 'u-second' })).status, 200)
  assert.deepEqual(calls, [], 'invalid resend requests stop before reading attachments or forking')
})

test('apply: registers one authenticated POST route through the late connection service and disposes cleanly', () => {
  assert.equal(name, 'dshen-edit-resend')
  assert.deepEqual(inject, ['agents', 'attachments'])
  const effects = []
  const routes = []
  const injected = []
  const connection = {
    fetch: {
      register: (route) => {
        routes.push(route)
        return () => { route.disposed = true }
      },
    },
  }
  const ctx = {
    logger: { warn() {} },
    get: (service) => (service === 'connection' ? connection : undefined),
    inject: (deps, mount) => {
      injected.push(deps)
      mount({ connection })
    },
    effect: (fn, label) => {
      const dispose = fn()
      effects.push({ dispose, label })
      return dispose
    },
  }
  apply(ctx)
  assert.deepEqual(injected, [['connection']])
  assert.equal(routes.length, 1)
  assert.equal(routes[0].path, '/api/dsh-edit-resend')
  assert.deepEqual(routes[0].methods, ['POST'])
  assert.equal(routes[0].requestBody, 'buffered')
  assert.equal(typeof routes[0].fetch, 'function')
  effects[0].dispose()
  assert.equal(routes[0].disposed, true)
})

test('apply: a route registered after a late connection is ready handles requests and can be replaced', async () => {
  const routes = []
  let pending
  let sequence = 0
  const makeConnection = () => ({
    fetch: {
      register: (route) => {
        const id = ++sequence
        routes.push({ route, id })
        return () => { route.disposed = id }
      },
    },
  })
  const ctx = {
    logger: { warn() {} },
    get: () => undefined,
    inject: (_deps, mount) => { pending = mount },
    effect: (fn) => fn(),
  }
  apply(ctx)
  assert.equal(routes.length, 0)
  pending({ connection: makeConnection() })
  assert.equal(routes.length, 1)
  const response = await routes[0].route.fetch(post({ action: 'read', sessionId: PARENT, messageId: 'u-first' }))
  assert.equal(response.status, 404)
  assert.equal((await response.json()).error.code, 'session-not-found')
  pending({ connection: makeConnection() })
  assert.equal(routes.length, 2)
  assert.equal(routes[0].route.disposed, 1)
  assert.equal(routes[1].route.disposed, undefined)
})
