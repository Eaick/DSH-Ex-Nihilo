/** Local smoke test for the Host helpers and plugin default configuration. */
import assert from 'node:assert/strict'
import { Config, __internals } from '../index.js'

const {
  defaultsOf,
  emptyState,
  effectiveOptions,
  groupEnabled,
  normalizeTint,
  currentOf,
  parseArgs,
  readPluginSettings,
  reduce,
  renderPrompt,
  summarize,
  CONFIG,
} = __internals

// The exported schema is real Schemastery and exposes live default fields.
const initialConfig = Config({})
assert.equal(typeof initialConfig.defaultEnabled.get, 'function', 'defaultEnabled should be volatile')
assert.equal(typeof initialConfig.defaultPython.get, 'function', 'defaultPython should be volatile')
assert.equal(typeof initialConfig.tintColor.get, 'function', 'tintColor should be volatile')
assert.deepEqual(initialConfig.defaultEnabled.get(), CONFIG.DEFAULT_ENABLED)
assert.equal(initialConfig.defaultPython.get(), '')
assert.equal(initialConfig.tintColor.get(), CONFIG.DEFAULT_TINT)
assert.equal(CONFIG.DEFAULT_TINT, '#4176e6')
assert.equal(normalizeTint('#8B5CF6'), '#8b5cf6')
assert.equal(normalizeTint('#f0a'), '#ff00aa')
assert.equal(normalizeTint('not-a-color'), '#4176e6')
assert.equal(normalizeTint(''), '#4176e6')
assert.equal(initialConfig.promptOrder, 1500)
assert.deepEqual(readPluginSettings(initialConfig).defaultEnabled, CONFIG.DEFAULT_ENABLED)
assert.throws(() => Config({ defaultEnabled: ['not-a-language'] }), 'unknown language kinds must be rejected by the schema')
assert.doesNotThrow(() => Config({
  defaultEnabled: ['python'],
  defaultPython: 'custom',
  python: [{ id: 'custom', label: '自定义', path: 'D:\\Python311\\python.exe' }],
}))

// Deterministic catalog for pure helper tests. Live detection is exercised by
// the DSH Host when the plugin is installed; the Node test sandbox cannot spawn
// conda/compiler probes itself.
const groups = [
  { kind: 'python', label: 'Python', options: [
    { id: 'base', label: 'base', path: 'D:\\Python311\\python.exe', kind: 'conda' },
    { id: 'project-a', label: 'project-a', path: 'D:\\envs\\project-a\\python.exe', kind: 'conda' },
    { id: 'dsh-python', label: 'DSH 内置', path: 'C:\\ProgramData\\dsh\\runtimes\\python\\python.exe', kind: 'bundled' },
  ] },
  { kind: 'node', label: 'Node.js', options: [
    { id: 'path', label: '系统 PATH', path: 'node', kind: 'path' },
    { id: 'dsh-node', label: 'DSH 内置', path: 'C:\\ProgramData\\dsh\\runtimes\\node\\node.exe', kind: 'bundled' },
  ] },
  { kind: 'c', label: 'C', options: [
    { id: 'mingw-gcc', label: 'GCC 15.2.0（MinGW-W64）', path: 'C:\\msys64\\ucrt64\\bin\\gcc.exe', kind: 'path', home: 'C:\\msys64\\ucrt64\\bin' },
  ] },
  { kind: 'cpp', label: 'C++', options: [
    { id: 'mingw-gcc', label: 'GCC 15.2.0（MinGW-W64）', path: 'C:\\msys64\\ucrt64\\bin\\g++.exe', kind: 'path', home: 'C:\\msys64\\ucrt64\\bin' },
  ] },
  { kind: 'java', label: 'Java', options: [
    { id: 'jdk-21', label: 'JDK 21.0.10', path: 'C:\\Program Files\\Java\\jdk-21\\bin\\java.exe', kind: 'path', home: 'C:\\Program Files\\Java\\jdk-21' },
    { id: 'jdk-17', label: 'JDK 17.0.12', path: 'C:\\Program Files\\Java\\jdk-17\\bin\\java.exe', kind: 'path', home: 'C:\\Program Files\\Java\\jdk-17' },
  ] },
  { kind: 'gdb', label: '调试器', options: [
    { id: 'mingw-gdb', label: 'GDB 15.2', path: 'C:\\msys64\\ucrt64\\bin\\gdb.exe', kind: 'path', home: 'C:\\msys64\\ucrt64\\bin' },
  ] },
]
const byKind = Object.fromEntries(groups.map(group => [group.kind, group]))
for (const group of groups) {
  console.log(`[${group.kind}] ${group.options.map(item => `${item.id}=${item.label}`).join(', ')}`)
}
assert.equal(groups.length, 6, 'expected python, node, c, cpp, java, gdb groups')

// Default schema: every language enabled, first detected option selected.
const allDefaults = defaultsOf(groups, initialConfig)
for (const group of groups) {
  assert.equal(allDefaults.enabled[group.kind], true)
  assert.equal(allDefaults.current[group.kind], group.options[0].id)
}

// Configured defaults: disabled languages, case-insensitive lookup, missing fallback.
const pythonAlt = byKind.python.options[Math.min(1, byKind.python.options.length - 1)]
const javaAlt = byKind.java.options[Math.min(1, byKind.java.options.length - 1)]
const configured = Config({
  defaultEnabled: ['python', 'node', 'java'],
  defaultPython: pythonAlt.label.toUpperCase(),
  defaultNode: '__not_installed__',
  defaultJava: javaAlt.id,
})
const defaults = defaultsOf(groups, configured)
assert.deepEqual(Object.keys(defaults.enabled).filter(kind => defaults.enabled[kind]).sort(), ['java', 'node', 'python'])
assert.equal(defaults.current.python, pythonAlt.id, 'defaultPython should resolve a label case-insensitively')
assert.equal(defaults.current.node, byKind.node.options[0].id, 'an unknown default should fall back to the first option')
assert.equal(defaults.current.java, javaAlt.id)
assert.equal(defaults.current.gdb, byKind.gdb.options[0].id, 'disabled groups still carry a fallback selection')

// Empty defaultEnabled is meaningful: every language is off for new sessions.
const none = defaultsOf(groups, Config({ defaultEnabled: [] }))
for (const group of groups) assert.equal(none.enabled[group.kind], false)
assert.equal(renderPrompt(groups, emptyState(), none), '')
assert.match(summarize(groups, emptyState(), none), /Python：已关闭/)

// Sparse session state: plugin defaults are applied at read time, not copied.
const initial = emptyState()
assert.deepEqual(initial, { current: {}, enabled: {}, custom: [], hidden: [] })
assert.equal(currentOf(byKind.python, initial, defaults).id, pythonAlt.id)
assert.equal(groupEnabled(initial, 'python', defaults), true)
assert.equal(groupEnabled(initial, 'cpp', defaults), false)

// A session turn-off is an override; turning it back on removes the override.
let state = reduce(groups, defaults, initial, { kind: 'disable', group: 'python' })
assert.equal(groupEnabled(state, 'python', defaults), false)
assert.match(renderPrompt(groups, state, defaults), /^## 指定运行环境/m)
assert.doesNotMatch(renderPrompt(groups, state, defaults), /^- Python：/m)
state = reduce(groups, defaults, state, { kind: 'enable', group: 'python' })
assert.equal(Object.hasOwn(state.enabled, 'python'), false, 'enabling to the plugin default should drop the override')
assert.equal(groupEnabled(state, 'python', defaults), true)

// Explicitly enabling a language that is off by default works and can be undone.
let enabledCpp = reduce(groups, defaults, initial, { kind: 'enable', group: 'cpp' })
assert.equal(enabledCpp.enabled.cpp, true)
assert.match(renderPrompt(groups, enabledCpp, defaults), /^- C\+\+：/m)
enabledCpp = reduce(groups, defaults, enabledCpp, { kind: 'disable', group: 'cpp' })
assert.equal(Object.hasOwn(enabledCpp.enabled, 'cpp'), false)
assert.equal(groupEnabled(enabledCpp, 'cpp', defaults), false)

// Changing the plugin default changes a session with no explicit override, never an explicit one.
const newDefaults = defaultsOf(groups, Config({
  defaultEnabled: ['python', 'java'],
  defaultNode: byKind.node.options.at(-1).id,
}))
assert.equal(groupEnabled(initial, 'node', newDefaults), false)
assert.equal(currentOf(byKind.node, initial, newDefaults).id, byKind.node.options.at(-1).id)
const pinned = reduce(groups, defaults, initial, { kind: 'disable', group: 'java' })
assert.equal(groupEnabled(pinned, 'java', newDefaults), false)

// /env set stores one override and falls back to the configured default.
let chosen = reduce(groups, defaults, initial, { kind: 'set', group: 'python', id: byKind.python.options[0].id })
assert.equal(chosen.current.python, byKind.python.options[0].id)
assert.equal(currentOf(byKind.python, chosen, defaults).id, byKind.python.options[0].id)
chosen = reduce(groups, defaults, chosen, { kind: 'set', group: 'python', id: pythonAlt.id })
assert.equal(Object.hasOwn(chosen.current, 'python'), false, 'selecting the default again should drop the override')

// Add/remove a custom environment; removing it returns to the configured default.
let custom = reduce(groups, defaults, initial, { kind: 'add', group: 'python', label: '我的环境', path: 'D:\\envs\\x\\python.exe' })
assert.equal(custom.custom.length, 1)
assert.equal(currentOf(byKind.python, custom, defaults).label, '我的环境')
assert.equal(effectiveOptions(byKind.python, custom).length, byKind.python.options.length + 1)
const customId = custom.current.python
custom = reduce(groups, defaults, custom, { kind: 'remove', group: 'python', id: customId })
assert.equal(custom.custom.length, 0)
assert.equal(Object.hasOwn(custom.current, 'python'), false)
assert.equal(currentOf(byKind.python, custom, defaults).id, pythonAlt.id)

// Hiding a detected option falls back to the first visible one; show-all restores it.
const hidden = reduce(groups, defaults, initial, { kind: 'remove', group: 'python', id: pythonAlt.id })
assert.ok(hidden.hidden.includes(`python:${pythonAlt.id}`))
assert.notEqual(currentOf(byKind.python, hidden, defaults).id, pythonAlt.id)
const shown = reduce(groups, defaults, hidden, { kind: 'showall', group: 'python' })
assert.equal(shown.hidden.length, 0)
assert.equal(currentOf(byKind.python, shown, defaults).id, pythonAlt.id)

// Reset clears session overrides and hidden detections, but keeps custom environments.
const customPlusOverrides = {
  current: { python: customId },
  enabled: { python: false, cpp: true },
  custom: [{ kind: 'python', id: customId, label: '我的环境', path: 'D:\\envs\\x\\python.exe' }],
  hidden: ['python:base'],
}
const reset = reduce(groups, defaults, customPlusOverrides, { kind: 'reset' })
assert.deepEqual(reset.current, {})
assert.deepEqual(reset.enabled, {})
assert.deepEqual(reset.hidden, [])
assert.equal(reset.custom.length, 1, 'custom environments survive reset')
assert.equal(currentOf(byKind.python, reset, defaults).id, pythonAlt.id)
assert.equal(renderPrompt(groups, reset, defaults), renderPrompt(groups, initial, defaults))

// Prompt and command summary honor defaults.
const prompt = renderPrompt(groups, initial, defaults)
assert.match(prompt, /Python 环境：/)
assert.match(prompt, /Node\.js 环境：/)
assert.match(prompt, /Java 环境：/)
assert.doesNotMatch(prompt, /^- C：/m)
assert.doesNotMatch(prompt, /^- C\+\+：/m)
assert.doesNotMatch(prompt, /^- 调试器：/m)
console.log('--- prompt (python/node/java by default) ---\n' + prompt + '\n-------------')
const summary = summarize(groups, initial, defaults)
assert.match(summary, /C\+\+：已关闭/)
assert.match(summary, /Python：/)
console.log('--- summary ---\n' + summary)

// Command parsing shapes: report, reset, set, add, remove, enable/disable, show-all.
assert.deepEqual(parseArgs(''), { kind: 'report' })
assert.deepEqual(parseArgs('reset'), { kind: 'reset' })
assert.deepEqual(parseArgs('/env python D2'), { kind: 'set', group: 'python', id: 'D2' })
assert.deepEqual(parseArgs('g++ gcc'), { kind: 'set', group: 'cpp', id: 'gcc' })
assert.deepEqual(parseArgs('add python "我的环境" D:\\envs\\x\\python.exe'), {
  kind: 'add', group: 'python', label: '我的环境', path: 'D:\\envs\\x\\python.exe',
})
assert.deepEqual(parseArgs('remove python d2'), { kind: 'remove', group: 'python', id: 'd2' })
assert.deepEqual(parseArgs('disable java'), { kind: 'disable', group: 'java' })
assert.deepEqual(parseArgs('enable  gdb'), { kind: 'enable', group: 'gdb' })
assert.deepEqual(parseArgs('show all gdb'), { kind: 'showall', group: 'gdb' })
assert.equal(parseArgs('python'), null)
assert.equal(parseArgs('wat base'), null)

console.log('host smoke test ok')
