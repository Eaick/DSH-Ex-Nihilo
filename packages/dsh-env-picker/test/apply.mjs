/** Host integration test with a minimal in-memory Cordis context. */
import assert from 'node:assert/strict'
import { apply, Config, __internals } from '../index.js'

const { buildCatalog, CONFIG } = __internals
const detected = await buildCatalog({})
const byKind = Object.fromEntries(detected.map(group => [group.kind, group]))
const pythonDefault = (byKind.python.options[1] ?? byKind.python.options[0]).id
const nodeDefault = byKind.node.options.at(-1).id
const javaDefault = byKind.java.options.at(-1).id

// A minimal mutable volatile-ref configuration (same .get() protocol as Schemastery).
const live = {
  defaultEnabled: ['python', 'node'],
  defaultPython: pythonDefault,
  defaultNode: '',
  defaultC: '',
  defaultCpp: '',
  defaultJava: '',
  defaultGdb: '',
  tintColor: '#4176e6',
}
const liveConfig = Object.fromEntries(CONFIG.VOLATILE_FIELDS.map(key => [key, { get: () => live[key] }]))
liveConfig.promptOrder = 1500

// Also prove the exported schema accepts the same field set.
assert.doesNotThrow(() => Config({ defaultEnabled: ['python', 'node'], defaultPython: pythonDefault }))

const listeners = new Map()
const effects = []
const projection = { definition: null, handle: null }
const commands = new Map()
const shell = { provider: null }
const globalSections = []
const agentSections = new Map()
let route = null
let routeRegistrations = 0
let routeDisposals = 0
const agents = []
const sessions = new Map()

const fakeAgent = (id, session) => {
  const section = (definition) => {
    const list = agentSections.get(id) ?? []
    list.push(definition)
    agentSections.set(id, list)
    return () => {
      const current = agentSections.get(id) ?? []
      agentSections.set(id, current.filter(item => item !== definition))
    }
  }
  return {
    id,
    session,
    ctx: { systemPrompt: { section } },
  }
}

const connection = {
  fetch: {
    register(options) {
      route = options
      routeRegistrations += 1
      return () => {
        route = null
        routeDisposals += 1
      }
    },
  },
}
const ctx = {
  sessionProjections: {
    register(definition) {
      projection.definition = definition
      projection.handle = {
        stateOf: (session) => session.state,
        dispose: async () => {},
      }
      return Promise.resolve(projection.handle)
    },
  },
  commands: { register(command) { commands.set(command.name, command) } },
  shellEnv: { register(provider) { shell.provider = provider } },
  systemPrompt: { section(section) { globalSections.push(section); return () => {} } },
  agents: { list: () => agents },
  on(event, callback) {
    const list = listeners.get(event) ?? []
    list.push(callback)
    listeners.set(event, list)
    return () => {}
  },
  effect(callback) {
    const dispose = callback()
    if (typeof dispose === 'function') effects.push(dispose)
    return dispose
  },
  inject(dependencies, callback) {
    if (dependencies.includes('connection')) callback({ connection })
  },
  get(name) { return name === 'connection' ? connection : undefined },
}

const fire = (event, payload) => {
  for (const callback of listeners.get(event) ?? []) callback(payload)
}
const updateLive = (patch) => {
  Object.assign(live, patch)
  fire('loader/volatile-update', Object.keys(patch).map(key => [key]))
}
const runEvent = (session, args) => {
  session.state = projection.definition.apply(session.state, { type: 'command/run', data: { name: 'env', args } })
  return session.state
}
const command = (session, rawInput) => commands.get('env').handler({ rawInput, agent: { session } })
const view = (session) => projection.definition.wire.view(session.state)
const viewGroup = (env, kind) => env.groups.find(group => group.kind === kind)
const newSession = (id) => {
  const session = { id, state: projection.definition.init() }
  sessions.set(id, session)
  return session
}

await apply(ctx, liveConfig)

// Initial configuration: only Python and Node.js are on; Python uses its configured default.
assert.equal(projection.definition.key, 'envPicker')
assert.equal(projection.definition.stateVersion, 3)
assert.deepEqual(projection.definition.init(), { current: {}, enabled: {}, custom: [], hidden: [] })
let session = newSession('s1')
let env = view(session)
assert.equal(env.groups.length, 6)
assert.equal(viewGroup(env, 'python').enabled, true)
assert.equal(viewGroup(env, 'node').enabled, true)
assert.equal(viewGroup(env, 'java').enabled, false)
assert.equal(viewGroup(env, 'python').current.id, pythonDefault)
assert.equal(viewGroup(env, 'java').options.length, byKind.java.options.length)
assert.equal(env.tintColor, '#4176e6', 'the projection should carry the default glass tint')

let variables = shell.provider.resolve({ agent: { session } })
assert.equal(variables.DSH_PYTHON, byKind.python.options.find(option => option.id === pythonDefault).path)
assert.ok(variables.DSH_NODE !== undefined)
assert.equal(variables.DSH_JAVA, undefined)
assert.equal(variables.DSH_CC, undefined)
assert.doesNotMatch(globalSections[0].text(), /Java 环境：/)

// The catalog route serves detected options plus current defaults, read-only JSON.
assert.equal(routeRegistrations, 1)
assert.equal(route.path, CONFIG.CATALOG_API_PATH)
assert.deepEqual(route.methods, ['GET', 'HEAD'])
let response = await route.fetch(new Request('http://localhost/api/dsh-env-picker/catalog'))
assert.equal(response.status, 200)
assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8')
assert.equal(response.headers.get('cache-control'), 'no-store')
let payload = await response.json()
assert.equal(payload.ok, true)
assert.equal(payload.version, 1)
assert.equal(payload.tintColor, '#4176e6')
assert.equal(payload.groups.length, 6)
assert.equal(payload.groups.find(group => group.kind === 'python').options.length, byKind.python.options.length)
assert.equal(payload.defaults.enabled.java, false)
assert.equal(payload.defaults.current.python, pythonDefault)
response = await route.fetch(new Request('http://localhost/api/dsh-env-picker/catalog', { method: 'POST' }))
assert.equal(response.status, 405)
response = await route.fetch(new Request('http://localhost/api/dsh-env-picker/catalog', { method: 'HEAD' }))
assert.equal(response.status, 200)
assert.equal(await response.text(), '')

// Existing scoped agents and agents created later both see the live default.
const agent = fakeAgent('a1', session)
agents.push(agent)
fire('agent/created', { agent })
assert.equal(agentSections.get('a1').length, 1)
assert.match(agentSections.get('a1')[0].text(), /Python 环境：/)
assert.doesNotMatch(agentSections.get('a1')[0].text(), /^- Java：/m)

// A volatile config update applies to new and existing default-reading sessions without restart.
updateLive({
  defaultEnabled: ['python', 'node', 'java'],
  defaultNode: nodeDefault,
  defaultPython: '',
  defaultJava: javaDefault,
  tintColor: '#8B5CF6',
})
env = view(session)
assert.equal(env.tintColor, '#8b5cf6', 'a volatile tint change should reach the projection')
response = await route.fetch(new Request('http://localhost/api/dsh-env-picker/catalog'))
payload = await response.json()
assert.equal(payload.tintColor, '#8b5cf6')
assert.equal(viewGroup(env, 'java').enabled, true)
assert.equal(viewGroup(env, 'python').current.id, byKind.python.options[0].id)
assert.equal(viewGroup(env, 'node').current.id, nodeDefault)
assert.equal(viewGroup(env, 'java').current.id, javaDefault)
variables = shell.provider.resolve({ agent: { session } })
assert.equal(variables.DSH_JAVA, byKind.java.options.find(option => option.id === javaDefault).path)
assert.ok(variables.DSH_JAVA_HOME !== undefined)
assert.match(agentSections.get('a1')[0].text(), /^- Java：/m)
assert.match(globalSections[0].text(), /Java 环境：/)
assert.equal(command(session, '').kind, 'success')

// Invalid colors from manual YAML editing fall back to the default blue.
updateLive({ tintColor: 'hotpink' })
assert.equal(view(session).tintColor, '#4176e6')
updateLive({ tintColor: '#8b5cf6' })
assert.equal(view(session).tintColor, '#8b5cf6')

// Session-level /env still overrides the plugin default and survives a later default change.
runEvent(session, 'disable java')
env = view(session)
assert.equal(viewGroup(env, 'java').enabled, false)
assert.equal(shell.provider.resolve({ agent: { session } }).DSH_JAVA, undefined)
assert.doesNotMatch(agentSections.get('a1')[0].text(), /^- Java：/m)
assert.match(command(session, '').text, /Java：已关闭/)
runEvent(session, 'disable python')
updateLive({ defaultEnabled: ['python', 'node'], defaultNode: nodeDefault })
env = view(session)
assert.equal(viewGroup(env, 'python').enabled, false, 'an explicit session override beats the new plugin default')
assert.equal(viewGroup(env, 'java').enabled, false, 'a disabled session keeps its override')
// The plugin default changed back to true, so /env enable drops the override again.
runEvent(session, 'enable python')
assert.equal(Object.hasOwn(session.state.enabled, 'python'), false)
assert.equal(view(session).groups.find(group => group.kind === 'python').enabled, true)
assert.match(command(session, 'disable python').text, /Python 已关闭/)
runEvent(session, 'disable python')
assert.equal(Object.hasOwn(session.state.enabled, 'python'), true)
assert.equal(session.state.enabled.python, false)

// /env reset returns the session to the current plugin defaults (and reports them).
let resetReceipt = command(session, 'reset')
assert.equal(resetReceipt.kind, 'success')
assert.match(resetReceipt.text, /已恢复默认/)
runEvent(session, 'reset')
env = view(session)
assert.equal(viewGroup(env, 'python').enabled, true)
assert.equal(viewGroup(env, 'java').enabled, false)
assert.equal(viewGroup(env, 'python').current.id, byKind.python.options[0].id, 'empty defaultPython resolves to first available')
assert.equal(shell.provider.resolve({ agent: { session } }).DSH_PYTHON_ENV, byKind.python.options[0].label)

// Session-only custom/hidden/manual choices continue to work through /env events and view.
runEvent(session, 'add python "测试环境" D:\\envs\\demo\\python.exe')
env = view(session)
assert.equal(viewGroup(env, 'python').current.label, '测试环境')
assert.equal(viewGroup(env, 'python').current.kind, 'custom')
assert.equal(viewGroup(env, 'python').options.length, byKind.python.options.length + 1)
runEvent(session, 'remove python base')
let pythonOptions = viewGroup(env = view(session), 'python').options
assert.ok(!pythonOptions.some(option => option.id === 'base'))
assert.equal(viewGroup(env, 'python').hiddenCount, 1)
runEvent(session, 'show all python')
env = view(session)
assert.ok(viewGroup(env, 'python').options.some(option => option.id === 'base'))
assert.equal(viewGroup(env, 'python').hiddenCount, 0)

// Non-volatile changes are ignored by the live default listener.
const before = projection.definition.wire.view(session.state)
fire('loader/volatile-update', [['promptOrder']])
assert.deepEqual(projection.definition.wire.view(session.state), before)

// Disposal releases the route registration.
for (const dispose of effects) dispose()
assert.equal(routeDisposals, 1)
assert.equal(route, null)
console.log('host apply integration ok')
