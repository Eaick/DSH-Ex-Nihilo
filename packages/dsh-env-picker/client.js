/**
 * Session environment picker — Web (browser) half.
 *
 * A compact trigger in the composer tool row shows the session's current
 * environments and opens a floating workbench above the composer. A second
 * registration puts the plugin-level defaults on the bundle detail page in
 * Plugins, backed by the live volatile Config form.
 */
window.__ModuleLoader__.load({
  id: 'dshen-env-picker',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const CONFIG_NAMESPACE = 'env-picker'
    const CATALOG_ROUTE = 'api/dsh-env-picker/catalog'
    const KIND_ORDER = ['python', 'node', 'c', 'cpp', 'java', 'gdb']
    const KIND_META = [
      { kind: 'python', label: 'Python' },
      { kind: 'node', label: 'Node.js' },
      { kind: 'c', label: 'C' },
      { kind: 'cpp', label: 'C++' },
      { kind: 'java', label: 'Java' },
      { kind: 'gdb', label: '调试器' },
    ]
    const DEFAULT_FIELD = {
      python: 'defaultPython',
      node: 'defaultNode',
      c: 'defaultC',
      cpp: 'defaultCpp',
      java: 'defaultJava',
      gdb: 'defaultGdb',
    }
    const DEFAULT_TINT = '#4176e6'
    const TINT_PRESETS = [
      { value: '#4176e6', label: '海蓝' },
      { value: '#0ea5e9', label: '天青' },
      { value: '#14b8a6', label: '青绿' },
      { value: '#10b981', label: '翠绿' },
      { value: '#f59e0b', label: '琥珀' },
      { value: '#f43f5e', label: '绯红' },
      { value: '#8b5cf6', label: '鸢尾紫' },
    ]

    /** Shared open/closed state for the trigger and the dock panel. */
    const panel = { open: false, listeners: new Set(), triggerEl: null }
    const notify = () => {
      for (const listener of panel.listeners) listener()
    }
    const setOpen = (next) => {
      if (panel.open === next) return
      panel.open = next
      notify()
    }
    const usePanelOpen = () => {
      const [, force] = React.useState(0)
      React.useEffect(() => {
        const listener = () => { force(value => value + 1) }
        panel.listeners.add(listener)
        return () => { panel.listeners.delete(listener) }
      }, [])
      return panel.open
    }

    /** Package-owned stylesheet; disposed with the plugin. */
    const CSS = `
/* ── Liquid glass: frosted porcelain, specular edges, system blue ───── */
.ep-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.ep-icon { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; }
.ep-icon svg { display: block; }
.ep-mono { font-family: ui-monospace, "SF Mono", "Cascadia Code", "Segoe UI Mono", Menlo, Consolas, monospace; }

/* Composer trigger — a translucent glass capsule */
.ep-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  max-width: min(420px, 100%);
  padding: 4px 9px 4px 11px;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-bg-layer-1) 46%, var(--dsw-alias-label-primary) 11%);
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 50%, transparent);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 72%, transparent),
    0 2px 8px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 8%, transparent);
  backdrop-filter: blur(18px) saturate(170%);
  -webkit-backdrop-filter: blur(18px) saturate(170%);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 1.3;
  white-space: nowrap;
  cursor: pointer;
  transition: background .18s ease, box-shadow .18s ease, color .18s ease, transform .18s ease;
}
.ep-trigger:hover,
.ep-trigger[aria-expanded="true"] {
  border-color: color-mix(in srgb, var(--ep-tint, var(--dsw-alias-state-business-primary)) 28%, var(--dsw-alias-bg-layer-1) 30%);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 72%, transparent);
  color: var(--dsw-alias-label-primary);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 82%, transparent),
    0 4px 14px -3px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 20%, transparent);
}
.ep-trigger:active { transform: scale(.985); }
.ep-trigger-segment { display: inline-flex; align-items: center; gap: 4px; min-width: 0; flex: 0 1 auto; }
.ep-trigger-icons {
  display: inline-flex;
  align-items: center;
  gap: 1px;
  flex: 0 0 auto;
  /* Brand marks read slightly low beside the 12px label; nudge them to its optical center. */
  transform: translateY(-.5px);
}
.ep-trigger-value {
  max-width: 108px;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-weight: 560;
  letter-spacing: -.01em;
  line-height: 1.3;
  text-overflow: ellipsis;
}
.ep-trigger-sep { width: 1px; height: 12px; flex: 0 0 auto; background: color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent); }
.ep-trigger-empty { color: var(--dsw-alias-label-secondary); font-weight: 550; }
.ep-trigger-chevron {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 20px;
  margin-left: 1px;
  color: var(--dsw-alias-label-secondary);
  transition: transform .2s cubic-bezier(.3,.8,.3,1), color .18s ease;
}
.ep-trigger[aria-expanded="true"] .ep-trigger-chevron { transform: rotate(180deg); color: var(--dsw-alias-label-primary); }

/* Liquid glass workbench */
.ep-panel,
.ep-config {
  --ep-accent: var(--ep-tint, var(--dsw-alias-state-business-primary));
  --ep-font: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI Variable Text", "Segoe UI", "PingFang SC", "Microsoft YaHei UI", sans-serif;
  --ep-mono: ui-monospace, "SF Mono", "Cascadia Code", "Segoe UI Mono", Menlo, Consolas, monospace;
  --ep-hairline: color-mix(in srgb, var(--dsw-alias-label-primary) 9%, transparent);
  --ep-glass-strong: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 84%, transparent);
  --ep-glass-medium: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 66%, transparent);
  --ep-glass-soft: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 42%, transparent);
  --ep-edge: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 53%, var(--dsw-alias-label-primary) 12%);
  --ep-specular: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 78%, transparent);
  --dsw-alias-brand-primary: var(--ep-accent);
  --dsw-alias-button-primary-fill: var(--ep-accent);
  --dsw-alias-button-primary-hover: color-mix(in srgb, var(--ep-accent) 86%, var(--dsw-alias-label-primary));
  color: var(--dsw-alias-label-primary);
  font-family: var(--ep-font);
  font-size: 12px;
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
.ep-slot {
  position: relative;
  display: flex;
  justify-content: center;
  width: 100%;
  height: 0;
  z-index: 40;
  pointer-events: none;
}
.ep-panel {
  pointer-events: auto;
  box-sizing: border-box;
  position: absolute;
  left: 50%;
  bottom: 12px;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  width: min(700px, calc(100vw - 24px));
  max-width: calc(100vw - 24px);
  max-height: calc(100vh - 24px);
  margin: 0;
  overflow: hidden;
  border: 1px solid var(--ep-edge);
  border-radius: 30px;
  background:
    radial-gradient(112% 82% at 100% -8%, color-mix(in srgb, var(--ep-accent) 16%, transparent), transparent 56%),
    radial-gradient(88% 72% at -8% 112%, color-mix(in srgb, var(--ep-accent) 10%, transparent), transparent 54%),
    linear-gradient(155deg, var(--ep-glass-strong), var(--ep-glass-medium));
  box-shadow:
    inset 0 1px 0 var(--ep-specular),
    inset 0 -1px 0 color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent),
    0 0 0 1px color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent),
    0 36px 84px -22px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 58%, transparent),
    0 10px 26px -10px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 28%, transparent);
  backdrop-filter: blur(44px) saturate(190%) brightness(1.03);
  -webkit-backdrop-filter: blur(44px) saturate(190%) brightness(1.03);
  animation: ep-in .22s cubic-bezier(.22,.8,.24,1) both;
}
@keyframes ep-in {
  from { opacity: 0; transform: translate(-50%, 10px) scale(.982); }
  to { opacity: 1; transform: translate(-50%, 0) scale(1); }
}
.ep-head {
  display: flex;
  flex: 0 0 auto;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px 14px;
}
.ep-heading { min-width: 0; flex: 1; }
.ep-eyebrow { display: none; }
.ep-title {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 22px;
  font-weight: 680;
  letter-spacing: -.035em;
  line-height: 1.24;
}
.ep-subtitle {
  margin: 5px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 450;
  letter-spacing: -.005em;
  line-height: 1.5;
}
.ep-head-actions { display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.ep-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--ep-edge);
  border-radius: 999px;
  background: var(--ep-glass-soft);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 56%, transparent),
    0 1px 3px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 6%, transparent);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 550;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background .16s ease, box-shadow .16s ease, border-color .16s ease, color .16s ease, opacity .16s ease;
}
.ep-btn:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 16%, var(--ep-glass-strong));
  background: var(--ep-glass-strong);
  box-shadow:
    inset 0 1px 0 var(--ep-specular),
    0 3px 9px -2px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 14%, transparent);
}
.ep-btn:active:not(:disabled) { transform: scale(.975); }
.ep-btn:disabled { opacity: .42; cursor: default; }
.ep-btn-icon { width: 32px; padding: 0; }
.ep-btn-primary {
  border-color: transparent;
  background: linear-gradient(180deg, color-mix(in srgb, var(--ep-accent) 86%, var(--dsw-alias-bg-layer-1)), var(--ep-accent));
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 38%, transparent),
    0 5px 14px -4px color-mix(in srgb, var(--ep-accent) 56%, transparent);
  color: var(--dsw-alias-label-on-color);
  font-weight: 620;
}
.ep-btn-primary:hover:not(:disabled) {
  border-color: transparent;
  background: linear-gradient(180deg, var(--ep-accent), color-mix(in srgb, var(--ep-accent) 84%, var(--dsw-alias-label-primary)));
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 34%, transparent),
    0 7px 17px -4px color-mix(in srgb, var(--ep-accent) 62%, transparent);
  color: var(--dsw-alias-label-on-color);
}

/* Segmented control — text only, no decorative icon */
.ep-body { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; min-height: 0; }
.ep-nav {
  display: grid;
  flex: 0 0 auto;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 2px;
  margin: 0 20px 2px;
  padding: 3px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent);
  box-shadow:
    inset 0 1px 2px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 9%, transparent),
    inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-bg-layer-1) 26%, transparent);
}
.ep-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 0;
  height: 32px;
  padding: 0 8px;
  border: none;
  border-radius: 11px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12.5px;
  font-weight: 550;
  letter-spacing: -.005em;
  line-height: 1.25;
  white-space: nowrap;
  cursor: pointer;
  transition: background .18s ease, color .18s ease, box-shadow .18s ease, opacity .18s ease;
}
.ep-tab:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 24%, transparent);
  color: var(--dsw-alias-label-primary);
}
.ep-tab[aria-selected="true"] {
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 84%, transparent);
  box-shadow:
    0 2px 7px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 14%, transparent),
    0 0 0 1px color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 84%, transparent);
  color: var(--dsw-alias-label-primary);
  font-weight: 650;
}
.ep-tab[data-off="true"] { color: color-mix(in srgb, var(--dsw-alias-label-secondary) 56%, transparent); }
.ep-tab[data-off="true"][aria-selected="true"] { color: var(--dsw-alias-label-secondary); }
.ep-tab:disabled { cursor: default; opacity: .64; }
.ep-tab-copy { display: flex; align-items: center; min-width: 0; }
.ep-tab-label { overflow: hidden; line-height: 1.25; text-overflow: ellipsis; white-space: nowrap; }
.ep-tab-value, .ep-tab-dot, .ep-tab .ep-icon { display: none; }

/* Content */
.ep-content {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  max-height: none;
  padding: 14px 22px 16px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--dsw-alias-scrollbar-bg-l1) transparent;
}
.ep-detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 12px;
  padding: 0 2px;
}
.ep-detail-id { display: flex; align-items: center; gap: 9px; min-width: 0; }
.ep-glyph-tile {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex: 0 0 auto;
  border: none;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}
.ep-detail-copy { min-width: 0; }
.ep-detail-title { margin: 0; color: var(--dsw-alias-label-primary); font-size: 19px; font-weight: 670; letter-spacing: -.03em; line-height: 1.28; }
.ep-detail-meta { margin: 2px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 450; line-height: 1.4; }

/* Apple-style standalone switch */
.ep-switch {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
  height: 30px;
  padding: 0 2px 0 6px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  font-weight: 550;
  line-height: 1;
  cursor: pointer;
  transition: color .16s ease, opacity .16s ease;
}
.ep-switch:hover:not(:disabled) { color: var(--dsw-alias-label-primary); }
.ep-switch[aria-checked="true"] { color: var(--dsw-alias-label-primary); }
.ep-switch:disabled { opacity: .5; cursor: default; }
.ep-switch-track {
  display: inline-flex;
  align-items: center;
  width: 38px;
  height: 22px;
  padding: 2px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-label-secondary) 25%, transparent);
  box-shadow: inset 0 1px 2px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 12%, transparent);
  transition: background .22s cubic-bezier(.3,.8,.3,1), box-shadow .22s ease;
}
.ep-switch-thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--dsw-alias-switch-thumb);
  box-shadow:
    0 1px 3px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 30%, transparent),
    0 0 0 .5px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 10%, transparent);
  transition: transform .24s cubic-bezier(.3,.8,.3,1);
}
.ep-switch[aria-checked="true"] .ep-switch-track {
  background: var(--ep-accent);
  box-shadow:
    inset 0 1px 2px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 12%, transparent),
    inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
}
.ep-switch[aria-checked="true"] .ep-switch-thumb { transform: translateX(16px); }

.ep-notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 10px;
  padding: 10px 12px;
  border: none;
  border-radius: 13px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.55;
}
.ep-notice[data-tone="error"] {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
  color: var(--dsw-alias-label-primary);
}
.ep-notice-icon { flex: 0 0 auto; margin-top: 1px; color: var(--dsw-alias-label-secondary); }
.ep-notice[data-tone="error"] .ep-notice-icon { color: var(--dsw-alias-state-error-primary); }

.ep-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 24px;
  margin: 0 2px 6px;
}
.ep-section-label { color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 620; letter-spacing: .02em; line-height: 1.3; }
.ep-list-tools { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
.ep-list-count { color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: nowrap; }

/* Inset glass group for environments */
.ep-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 234px;
  padding: 4px;
  overflow-y: auto;
  border: 1px solid color-mix(in srgb, var(--ep-glass-strong) 48%, var(--dsw-alias-label-primary) 9%);
  border-radius: 18px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 34%, transparent);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 44%, transparent),
    inset 0 0 14px color-mix(in srgb, var(--dsw-alias-bg-layer-1) 12%, transparent);
  scrollbar-width: thin;
  scrollbar-color: var(--dsw-alias-scrollbar-bg-l1) transparent;
}
.ep-option {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  border: none;
  border-radius: 13px;
  background: transparent;
  transition: background .16s ease, box-shadow .16s ease;
}
.ep-option:hover { background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 46%, transparent); }
.ep-option[data-current="true"] {
  background: linear-gradient(180deg, color-mix(in srgb, var(--ep-accent) 15%, var(--dsw-alias-bg-layer-1) 85%), color-mix(in srgb, var(--ep-accent) 11%, var(--dsw-alias-bg-layer-1) 89%));
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 68%, transparent),
    0 0 0 1px color-mix(in srgb, var(--ep-accent) 25%, transparent),
    0 4px 12px -5px color-mix(in srgb, var(--ep-accent) 40%, transparent);
}
.ep-option-main {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
  padding: 9px 6px 9px 10px;
  border: none;
  border-radius: 13px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.ep-option-main:disabled { cursor: default; }
.ep-radio {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  margin-top: 1px;
  flex: 0 0 auto;
  border: 1.5px solid color-mix(in srgb, var(--dsw-alias-label-secondary) 42%, transparent);
  border-radius: 50%;
  background: transparent;
  transition: border-color .16s ease, background .18s ease, box-shadow .18s ease;
}
.ep-radio-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-switch-thumb);
  transform: scale(0);
  transition: transform .16s cubic-bezier(.3,.8,.3,1);
}
.ep-option[data-current="true"] .ep-radio {
  border-color: var(--ep-accent);
  background: var(--ep-accent);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 28%, transparent),
    0 2px 6px -1px color-mix(in srgb, var(--ep-accent) 42%, transparent);
}
.ep-option[data-current="true"] .ep-radio-dot { transform: scale(1); }
.ep-option-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ep-option-label-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0; }
.ep-option-label { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 570; letter-spacing: -.008em; line-height: 1.4; }
.ep-option[data-current="true"] .ep-option-label { font-weight: 650; }
.ep-option-path {
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-family: var(--ep-mono);
  font-size: 10.5px;
  font-weight: 420;
  letter-spacing: -.01em;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ep-tag {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--ep-accent) 11%, transparent);
  color: color-mix(in srgb, var(--ep-accent) 86%, var(--dsw-alias-label-primary));
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}
.ep-option-remove {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  margin-right: 4px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  opacity: .44;
  transition: opacity .16s ease, background .16s ease, color .16s ease;
}
.ep-option:hover .ep-option-remove,
.ep-option[data-current="true"] .ep-option-remove,
.ep-option-remove:focus-visible { opacity: .78; }
.ep-option-remove:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent);
  color: var(--dsw-alias-state-error-primary);
  opacity: 1;
}
.ep-option-remove:disabled { cursor: default; }
.ep-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 26px 18px;
  border: 1px dashed color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent);
  border-radius: 18px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 24%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.6;
  text-align: center;
}
.ep-empty-title { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 600; }

/* Custom environment composer */
.ep-add { margin-top: 14px; padding: 0 2px; border: none; }
.ep-add-title {
  display: block;
  margin-bottom: 7px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 620;
  letter-spacing: .015em;
  line-height: 1.4;
}
.ep-add-fields {
  display: grid;
  grid-template-columns: minmax(96px, .68fr) minmax(170px, 1.55fr) auto;
  gap: 8px;
  align-items: stretch;
}
.ep-input {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  height: 36px;
  padding: 0 12px;
  border: 1px solid color-mix(in srgb, var(--ep-glass-strong) 44%, var(--dsw-alias-label-primary) 12%);
  border-radius: 12px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 52%, transparent);
  box-shadow:
    inset 0 1px 2px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 6%, transparent),
    0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 42%, transparent);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12.5px;
  line-height: 1.4;
  outline: none;
  transition: border-color .16s ease, box-shadow .16s ease, background .16s ease;
}
.ep-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: .78; }
.ep-input:hover:not(:disabled) { border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 21%, transparent); }
.ep-input:focus {
  border-color: color-mix(in srgb, var(--ep-accent) 68%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 78%, transparent);
  box-shadow:
    0 0 0 3.5px color-mix(in srgb, var(--ep-accent) 20%, transparent),
    inset 0 1px 2px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 5%, transparent);
}
.ep-input:disabled { opacity: .55; }
.ep-add-button { height: 36px; padding: 0 16px; border-radius: 12px; font-weight: 620; }

/* Footer */
.ep-footer {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 24px 14px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 450;
  line-height: 1.5;
}
.ep-footer-hint { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ep-kbd {
  display: inline-flex;
  align-items: center;
  height: 19px;
  padding: 0 6px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent);
  border-radius: 6px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 40%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-family: var(--ep-mono);
  font-size: 10px;
  font-weight: 550;
  line-height: 1;
  white-space: nowrap;
}
.ep-footer-note { min-width: 0; }
.ep-loading {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 16px 24px 28px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.65;
}
.ep-loading-title { color: var(--dsw-alias-label-primary); font-size: 14px; font-weight: 600; }
.ep-loading-actions { display: inline-flex; align-items: center; gap: 8px; }

/* Focus ring */
.ep-trigger:focus-visible,
.ep-btn:focus-visible,
.ep-tab:focus-visible,
.ep-option-main:focus-visible,
.ep-option-remove:focus-visible,
.ep-switch:focus-visible,
.ep-pref-toggle:focus-visible {
  outline: 2px solid var(--ep-tint, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

/* ── Bundle detail configuration — shared liquid glass material ────── */
.ep-config {
  box-sizing: border-box;
  position: relative;
  margin: 2px 0 24px;
  overflow: hidden;
  border: 1px solid var(--ep-edge);
  border-radius: 28px;
  background:
    radial-gradient(96% 118% at 100% -8%, color-mix(in srgb, var(--ep-accent) 15%, transparent), transparent 56%),
    radial-gradient(82% 86% at -8% 112%, color-mix(in srgb, var(--ep-accent) 9%, transparent), transparent 54%),
    linear-gradient(155deg, var(--ep-glass-strong), var(--ep-glass-medium));
  box-shadow:
    inset 0 1px 0 var(--ep-specular),
    inset 0 -1px 0 color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent),
    0 0 0 1px color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent),
    0 24px 56px -24px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 32%, transparent),
    0 6px 18px -8px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 16%, transparent);
  backdrop-filter: blur(38px) saturate(170%);
  -webkit-backdrop-filter: blur(38px) saturate(170%);
}
.ep-config-head { padding: 24px 26px 18px; background: transparent; }
.ep-config-heading { min-width: 0; }
.ep-config-title {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 22px;
  font-weight: 680;
  letter-spacing: -.035em;
  line-height: 1.28;
}
.ep-config-desc {
  max-width: 650px;
  margin: 6px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  font-weight: 450;
  line-height: 1.7;
}
.ep-config-body {
  display: grid;
  grid-template-columns: minmax(220px, .86fr) minmax(0, 1.4fr);
  border-top: 1px solid var(--ep-hairline);
}
.ep-config-col { min-width: 0; padding: 18px 24px 22px; }
.ep-config-col + .ep-config-col { border-left: 1px solid var(--ep-hairline); }
.ep-config-col-head { display: flex; align-items: baseline; gap: 8px; margin-bottom: 12px; }
.ep-col-index { display: none; }
.ep-col-title { margin: 0; color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 660; letter-spacing: -.012em; line-height: 1.3; }
.ep-col-note { margin-left: auto; color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 450; white-space: nowrap; }
.ep-toggle-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.ep-pref-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  height: 42px;
  padding: 0 11px;
  border: 1px solid color-mix(in srgb, var(--ep-glass-strong) 46%, var(--dsw-alias-label-primary) 10%);
  border-radius: 14px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 34%, transparent);
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 44%, transparent);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12.5px;
  font-weight: 570;
  letter-spacing: -.008em;
  text-align: left;
  cursor: pointer;
  transition: background .18s ease, border-color .18s ease, box-shadow .18s ease, color .18s ease;
}
.ep-pref-toggle:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 48%, transparent);
  color: var(--dsw-alias-label-primary);
}
.ep-pref-toggle[data-on="true"] {
  border-color: color-mix(in srgb, var(--ep-accent) 24%, transparent);
  background: linear-gradient(180deg, color-mix(in srgb, var(--ep-accent) 13%, var(--dsw-alias-bg-layer-1) 87%), color-mix(in srgb, var(--ep-accent) 9%, var(--dsw-alias-bg-layer-1) 91%));
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 68%, transparent),
    0 3px 10px -5px color-mix(in srgb, var(--ep-accent) 34%, transparent);
  color: var(--dsw-alias-label-primary);
}
.ep-pref-toggle:disabled { opacity: .55; cursor: default; }
.ep-pref-toggle-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ep-mini-track {
  display: inline-flex;
  align-items: center;
  width: 34px;
  height: 20px;
  flex: 0 0 auto;
  padding: 2px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-label-secondary) 25%, transparent);
  box-shadow: inset 0 1px 2px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 11%, transparent);
  transition: background .22s cubic-bezier(.3,.8,.3,1);
}
.ep-mini-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dsw-alias-switch-thumb);
  box-shadow:
    0 1px 3px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 28%, transparent),
    0 0 0 .5px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 10%, transparent);
  transition: transform .24s cubic-bezier(.3,.8,.3,1);
}
.ep-pref-toggle[data-on="true"] .ep-mini-track { background: var(--ep-accent); }
.ep-pref-toggle[data-on="true"] .ep-mini-thumb { transform: translateX(14px); }
.ep-col-caption { margin: 11px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 450; line-height: 1.65; }

.ep-pref-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 4px;
  border: 1px solid color-mix(in srgb, var(--ep-glass-strong) 46%, var(--dsw-alias-label-primary) 9%);
  border-radius: 18px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 34%, transparent);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 44%, transparent),
    inset 0 0 14px color-mix(in srgb, var(--dsw-alias-bg-layer-1) 12%, transparent);
}
.ep-pref-row {
  display: grid;
  grid-template-columns: 28px minmax(100px, .8fr) minmax(156px, 1.2fr);
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 9px 10px;
  border: none;
  border-radius: 13px;
  background: transparent;
  transition: background .16s ease;
}
.ep-pref-row:hover { background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 44%, transparent); }
.ep-pref-row[data-unknown="true"] { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-state-warn-primary) 44%, transparent); }
.ep-pref-row .ep-glyph-tile { width: 22px; height: 22px; background: transparent; border: none; box-shadow: none; }
.ep-pref-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; cursor: pointer; }
.ep-pref-name { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 600; letter-spacing: -.008em; line-height: 1.4; }
.ep-pref-path {
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-family: var(--ep-mono);
  font-size: 10.5px;
  font-weight: 420;
  letter-spacing: -.01em;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ep-pref-select { position: relative; min-width: 0; }
.ep-select {
  -webkit-appearance: none;
  appearance: none;
  box-sizing: border-box;
  width: 100%;
  height: 34px;
  padding: 0 28px 0 11px;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--ep-glass-strong) 44%, var(--dsw-alias-label-primary) 12%);
  border-radius: 10px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 54%, transparent);
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 52%, transparent);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 550;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
  outline: none;
  cursor: pointer;
  transition: border-color .16s ease, box-shadow .16s ease, background .16s ease;
}
.ep-select:hover:not(:disabled) { border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 21%, transparent); background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 68%, transparent); }
.ep-select:focus {
  border-color: color-mix(in srgb, var(--ep-accent) 68%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 78%, transparent);
  box-shadow: 0 0 0 3.5px color-mix(in srgb, var(--ep-accent) 20%, transparent);
}
.ep-select:disabled { opacity: .55; cursor: default; }
.ep-select-option { background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); }
.ep-select-chevron {
  position: absolute;
  top: 50%;
  right: 9px;
  display: inline-flex;
  color: var(--dsw-alias-label-secondary);
  transform: translateY(-50%);
  pointer-events: none;
}
.ep-pref-warning {
  grid-column: 2 / -1;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.55;
}
.ep-warning-icon { flex: 0 0 auto; margin-top: 1px; color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 80%, var(--dsw-alias-label-primary)); }
.ep-pref-warning-link {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--ep-accent);
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 2px;
  cursor: pointer;
}
.ep-pref-warning-link:disabled { cursor: default; opacity: .5; }
.ep-pref-empty {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 15px 14px;
  border: 1px dashed color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent);
  border-radius: 14px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  line-height: 1.65;
}
.ep-config-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 26px 16px;
  border-top: 1px solid var(--ep-hairline);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 20%, transparent);
}
.ep-config-foot-copy { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1 1 240px; }
.ep-config-foot-note {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 450;
  line-height: 1.6;
}
.ep-config-foot-icon { flex: 0 0 auto; margin-top: 1px; color: var(--dsw-alias-label-secondary); }
.ep-config-status { display: flex; align-items: flex-start; gap: 6px; font-size: 12px; font-weight: 570; line-height: 1.5; }
.ep-config-status[data-tone="success"] { color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 42%, var(--dsw-alias-label-primary)); }
.ep-config-status[data-tone="dirty"] { color: color-mix(in srgb, var(--dsw-alias-state-warn-label) 72%, var(--dsw-alias-label-primary)); }
.ep-config-status[data-tone="error"] { color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 76%, var(--dsw-alias-label-primary)); }
.ep-config-status-icon { flex: 0 0 auto; margin-top: 1px; }
.ep-config-actions { display: inline-flex; align-items: center; gap: 8px; flex: 0 0 auto; }
.ep-config-actions .ep-btn { height: 36px; padding: 0 16px; font-size: 12.5px; }
.ep-config-actions .ep-btn-primary { color: var(--dsw-alias-label-on-color); }
.ep-config .ep-pref-warning-link { color: var(--ep-accent); }
.ep-config-unavailable {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  width: 100%;
  box-sizing: border-box;
  padding: 18px 26px 22px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.6;
}
.ep-skeleton-row {
  display: grid;
  grid-template-columns: 28px minmax(0, .8fr) minmax(150px, 1.25fr);
  align-items: center;
  gap: 10px;
  padding: 11px 10px;
}
.ep-skeleton {
  height: 12px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--dsw-alias-bg-skeleton) 150%, transparent);
  animation: ep-pulse 1.4s ease-in-out infinite;
}
@keyframes ep-pulse { 0%, 100% { opacity: .5; } 50% { opacity: .9; } }
.ep-spin { animation: ep-rotate .8s linear infinite; }
@keyframes ep-rotate { to { transform: rotate(360deg); } }

@media (max-width: 760px) {
  .ep-config-body { grid-template-columns: minmax(0, 1fr); }
  .ep-config-col + .ep-config-col { border-left: none; border-top: 1px solid var(--ep-hairline); }
}
@media (max-width: 560px) {
  .ep-head { padding: 17px 16px 12px; }
  .ep-title { font-size: 20px; }
  .ep-nav { display: flex; margin: 0 14px 2px; overflow-x: auto; scrollbar-width: none; }
  .ep-nav::-webkit-scrollbar { display: none; }
  .ep-tab { flex: 0 0 auto; padding: 0 12px; }
  .ep-content { padding: 13px 14px 15px; }
  .ep-add-fields { grid-template-columns: minmax(0, 1fr) auto; }
  .ep-add-fields .ep-input-path { grid-column: 1 / -1; grid-row: 2; }
  .ep-footer { padding: 11px 16px 13px; }
  .ep-footer > .ep-footer-hint:last-child { display: none; }
  .ep-config-head, .ep-config-col, .ep-config-foot { padding-left: 16px; padding-right: 16px; }
  .ep-pref-row { grid-template-columns: 28px minmax(0, 1fr); }
  .ep-pref-select { grid-column: 2; }
  .ep-pref-warning { grid-column: 2; }
}
@media (max-height: 680px) {
  .ep-head { padding: 12px 20px 9px; }
  .ep-title { font-size: 19px; }
  .ep-subtitle { margin-top: 2px; font-size: 11px; }
  .ep-nav { margin: 0 16px 0; padding: 2px; }
  .ep-tab { height: 30px; }
  .ep-content { padding: 10px 16px 12px; }
  .ep-footer { padding: 8px 20px 9px; }
}
@media (prefers-reduced-motion: reduce) {
  .ep-panel, .ep-skeleton, .ep-spin { animation: none; }
  .ep-trigger-chevron, .ep-trigger, .ep-btn, .ep-switch-track, .ep-switch-thumb, .ep-mini-track, .ep-mini-thumb, .ep-radio, .ep-radio-dot { transition: none; }
}

/* ── Plugin settings page — plain, compact, native-looking form ─────── */
.ep-config {
  margin: 4px 0 22px;
  overflow: visible;
  border: none;
  border-top: 1px solid var(--dsw-alias-border-l1);
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}
.ep-config-head {
  display: block;
  padding: 18px 0 12px;
  background: transparent;
}
.ep-config-title {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -.012em;
  line-height: 1.4;
}
.ep-config-desc {
  max-width: none;
  margin: 4px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 450;
  line-height: 1.65;
}
.ep-config-desc .ep-kbd {
  height: 18px;
  margin: 0 2px;
  padding: 0 4px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent);
  font-size: 10px;
  vertical-align: 1px;
}
.ep-config-body { display: block; border-top: 1px solid var(--dsw-alias-border-l1); }
.ep-config-col { padding: 14px 0 8px; }
.ep-config-col + .ep-config-col {
  margin-top: 6px;
  padding-top: 14px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  border-left: none;
}
.ep-config-col-head { display: flex; align-items: baseline; gap: 8px; margin-bottom: 8px; }
.ep-col-title { font-size: 12.5px; font-weight: 650; letter-spacing: 0; }
.ep-col-note { margin-left: auto; font-size: 11px; font-weight: 450; color: var(--dsw-alias-label-secondary); }
.ep-toggle-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(140px, 220px));
  gap: 4px 24px;
  align-items: center;
}
.ep-config .ep-pref-toggle,
.ep-config .ep-pref-toggle:hover:not(:disabled),
.ep-config .ep-pref-toggle[data-on="true"],
.ep-config .ep-pref-toggle[data-on="false"] {
  height: 32px;
  padding: 0;
  gap: 7px;
  border: none;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  font-size: 12.5px;
  font-weight: 550;
}
.ep-config .ep-pref-toggle { color: var(--dsw-alias-label-secondary); }
.ep-config .ep-pref-toggle[data-on="true"] { color: var(--dsw-alias-label-primary); }
.ep-config .ep-pref-toggle:hover:not(:disabled) { color: var(--dsw-alias-label-primary); }
.ep-config .ep-pref-toggle:disabled { opacity: .55; }
.ep-pref-toggle-label { flex: 1; min-width: 0; }
.ep-mini-track {
  width: 32px;
  height: 18px;
  padding: 2px;
  background: color-mix(in srgb, var(--dsw-alias-label-secondary) 28%, transparent);
  box-shadow: inset 0 1px 1px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 10%, transparent);
}
.ep-mini-thumb {
  width: 14px;
  height: 14px;
  box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 26%, transparent);
}
.ep-config .ep-pref-toggle[data-on="true"] .ep-mini-track { background: var(--ep-accent); }
.ep-config .ep-pref-toggle[data-on="true"] .ep-mini-thumb { transform: translateX(14px); }
.ep-config .ep-col-caption {
  margin: 7px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.55;
}
.ep-config .ep-pref-list {
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 0;
  border: none;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}
.ep-config .ep-pref-row,
.ep-config .ep-pref-row:hover,
.ep-config .ep-pref-row[data-unknown="true"] {
  display: grid;
  grid-template-columns: 22px minmax(180px, 1fr) minmax(220px, 310px);
  align-items: center;
  gap: 6px 12px;
  min-width: 0;
  padding: 6px 0;
  border: none;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}
.ep-config .ep-pref-row .ep-glyph-tile { width: 20px; height: 20px; }
.ep-config .ep-pref-info { gap: 1px; }
.ep-config .ep-pref-name { font-size: 12.5px; font-weight: 570; letter-spacing: 0; }
.ep-config .ep-pref-path { font-size: 11px; }
.ep-config .ep-select {
  height: 30px;
  padding: 0 26px 0 9px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: none;
  font-size: 12px;
  font-weight: 500;
}
.ep-config .ep-select:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 22%, transparent);
  background: var(--dsw-alias-bg-layer-1);
}
.ep-config .ep-select:focus {
  border-color: var(--ep-accent);
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--ep-accent) 18%, transparent);
}
.ep-config .ep-select-chevron { right: 8px; }
.ep-config .ep-pref-warning { grid-column: 2 / -1; margin-top: -2px; font-size: 11px; }
.ep-config .ep-pref-empty {
  padding: 0;
  border: none;
  border-radius: 0;
  background: transparent;
  font-size: 11.5px;
  line-height: 1.5;
}
.ep-config .ep-notice { border-radius: 8px; padding: 8px 10px; font-size: 12px; }
.ep-config .ep-config-foot {
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 8px;
  padding: 12px 0 14px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  background: transparent;
}
.ep-config .ep-config-foot-copy { gap: 2px; }
.ep-config .ep-config-foot-note { font-size: 11px; line-height: 1.5; }
.ep-config .ep-config-status { font-size: 11.5px; font-weight: 550; }
.ep-config .ep-config-actions { gap: 8px; }
.ep-config .ep-btn {
  height: 30px;
  padding: 0 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: transparent;
  box-shadow: none;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 500;
}
.ep-config .ep-btn:hover:not(:disabled) {
  border-color: var(--dsw-alias-border-l2);
  background: var(--dsw-alias-interactive-bg-hover);
  box-shadow: none;
  color: var(--dsw-alias-label-primary);
}
.ep-config .ep-btn:active:not(:disabled) { transform: none; }
.ep-config .ep-btn-primary {
  border-color: var(--ep-accent);
  background: var(--ep-accent);
  box-shadow: none;
  color: var(--dsw-alias-label-on-color);
  font-weight: 560;
}
.ep-config .ep-btn-primary:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--ep-accent) 85%, var(--dsw-alias-label-primary));
  background: color-mix(in srgb, var(--ep-accent) 85%, var(--dsw-alias-label-primary));
  box-shadow: none;
  color: var(--dsw-alias-label-on-color);
}
.ep-config .ep-btn-primary:disabled { opacity: .45; }
.ep-config .ep-config-unavailable { padding: 0 0 12px; font-size: 12px; }
.ep-config .ep-skeleton-row { padding: 7px 0; grid-template-columns: 22px minmax(180px, 1fr) minmax(220px, 310px); gap: 12px; }
@media (max-width: 760px) {
  .ep-toggle-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px 18px; }
  .ep-config .ep-pref-row,
  .ep-config .ep-skeleton-row { grid-template-columns: 22px minmax(140px, 1fr) minmax(180px, 260px); }
}
@media (max-width: 560px) {
  .ep-config-head { padding: 16px 0 10px; }
  .ep-toggle-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 16px; }
  .ep-config .ep-pref-row,
  .ep-config .ep-skeleton-row { grid-template-columns: 22px minmax(0, 1fr); gap: 6px 10px; }
  .ep-config .ep-pref-select,
  .ep-config .ep-pref-row > .ep-skeleton:last-of-type { grid-column: 2; }
  .ep-config .ep-pref-warning { grid-column: 2; }
  .ep-config .ep-config-foot { padding: 12px 0 14px; }
}

/* ── True translucent glass for the session workbench ───────────────── */
.ep-panel {
  --ep-glass-strong: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 50%, transparent);
  --ep-glass-medium: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 24%, transparent);
  --ep-edge: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 46%, var(--dsw-alias-label-primary) 10%);
  border-color: var(--ep-edge);
  background:
    radial-gradient(120% 85% at 98% -14%, color-mix(in srgb, var(--ep-accent) 24%, transparent), transparent 56%),
    radial-gradient(96% 50% at 12% -15%, color-mix(in srgb, var(--dsw-alias-bg-layer-1) 56%, transparent), transparent 64%),
    radial-gradient(82% 68% at -10% 110%, color-mix(in srgb, var(--ep-accent) 17%, transparent), transparent 58%),
    radial-gradient(64% 52% at 44% 116%, color-mix(in srgb, var(--ep-accent) 10%, var(--dsw-alias-bg-layer-1) 16%, transparent), transparent 60%),
    linear-gradient(145deg, color-mix(in srgb, var(--ep-accent) 7%, var(--ep-glass-strong)), color-mix(in srgb, var(--ep-accent) 3%, var(--ep-glass-medium)));
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 88%, transparent),
    inset 0 -1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 26%, transparent),
    inset 0 0 28px color-mix(in srgb, var(--dsw-alias-bg-layer-1) 18%, transparent),
    0 0 0 1px color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent),
    0 34px 80px -20px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 48%, transparent),
    0 10px 28px -10px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 24%, transparent);
  backdrop-filter: blur(28px) saturate(210%) brightness(1.07) contrast(1.03);
  -webkit-backdrop-filter: blur(28px) saturate(210%) brightness(1.07) contrast(1.03);
}
.ep-panel::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 3;
  padding: 1px;
  border-radius: inherit;
  background: conic-gradient(
    from 128deg at 50% 50%,
    color-mix(in srgb, var(--dsw-alias-bg-layer-1) 88%, transparent),
    transparent 22%,
    color-mix(in srgb, var(--ep-accent) 32%, transparent) 46%,
    transparent 62%,
    color-mix(in srgb, var(--dsw-alias-bg-layer-1) 64%, transparent) 82%,
    transparent
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  pointer-events: none;
}
.ep-panel > * { position: relative; z-index: 1; }
.ep-panel .ep-btn { background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 36%, transparent); }
.ep-panel .ep-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 58%, transparent); }
.ep-panel .ep-btn-primary,
.ep-panel .ep-btn-primary:hover:not(:disabled) { background: linear-gradient(180deg, color-mix(in srgb, var(--ep-accent) 86%, var(--dsw-alias-bg-layer-1)), var(--ep-accent)); }
.ep-panel .ep-nav {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 4.5%, transparent);
  box-shadow:
    inset 0 1px 2px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 10%, transparent),
    inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-bg-layer-1) 20%, transparent);
}
.ep-panel .ep-tab[aria-selected="true"] {
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 64%, transparent);
  box-shadow:
    0 2px 8px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 14%, transparent),
    0 0 0 1px color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 84%, transparent);
  backdrop-filter: blur(12px) saturate(160%);
  -webkit-backdrop-filter: blur(12px) saturate(160%);
}
.ep-panel .ep-list {
  border-color: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 34%, var(--dsw-alias-label-primary) 9%);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 18%, transparent);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 40%, transparent),
    inset 0 0 16px color-mix(in srgb, var(--dsw-alias-bg-layer-1) 12%, transparent);
  backdrop-filter: blur(12px) saturate(140%);
  -webkit-backdrop-filter: blur(12px) saturate(140%);
}
.ep-panel .ep-option:hover { background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 34%, transparent); }
.ep-panel .ep-option[data-current="true"] {
  background: linear-gradient(180deg, color-mix(in srgb, var(--ep-accent) 23%, transparent), color-mix(in srgb, var(--ep-accent) 14%, transparent));
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-1) 52%, transparent),
    0 0 0 1px color-mix(in srgb, var(--ep-accent) 28%, transparent),
    0 4px 14px -5px color-mix(in srgb, var(--ep-accent) 42%, transparent);
  backdrop-filter: blur(10px) saturate(160%);
  -webkit-backdrop-filter: blur(10px) saturate(160%);
}
.ep-panel .ep-input {
  border-color: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 36%, var(--dsw-alias-label-primary) 13%);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 34%, transparent);
  box-shadow:
    inset 0 1px 2px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 7%, transparent),
    inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-bg-layer-1) 22%, transparent);
  backdrop-filter: blur(10px) saturate(140%);
  -webkit-backdrop-filter: blur(10px) saturate(140%);
}
.ep-panel .ep-input::placeholder { color: color-mix(in srgb, var(--dsw-alias-label-secondary) 88%, transparent); opacity: 1; }
.ep-panel .ep-input:focus {
  border-color: color-mix(in srgb, var(--ep-accent) 70%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 58%, transparent);
  box-shadow:
    0 0 0 3.5px color-mix(in srgb, var(--ep-accent) 22%, transparent),
    inset 0 1px 2px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 5%, transparent);
}
.ep-panel .ep-option-remove:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 15%, transparent); }

/* ── Tint chooser in the plain settings form ────────────────────────── */
.ep-tint-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 14px; }
.ep-tint-swatches { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; padding: 2px; }
.ep-config .ep-tint-chip {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--ep-chip);
  box-shadow:
    inset 0 1px 1px color-mix(in srgb, var(--dsw-alias-bg-layer-1) 40%, transparent),
    0 1px 3px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 20%, transparent);
  color: var(--dsw-alias-label-on-color);
  cursor: pointer;
  transition: transform .16s ease, box-shadow .16s ease, opacity .16s ease;
}
.ep-config .ep-tint-chip:hover:not(:disabled) { transform: scale(1.1); }
.ep-config .ep-tint-chip[aria-pressed="true"] {
  box-shadow:
    0 0 0 2px var(--dsw-alias-bg-layer-1),
    0 0 0 4px var(--ep-chip),
    inset 0 1px 1px color-mix(in srgb, var(--dsw-alias-bg-layer-1) 40%, transparent);
}
.ep-config .ep-tint-chip:disabled { opacity: .5; cursor: default; }
.ep-tint-chip svg { filter: drop-shadow(0 1px 1px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 36%, transparent)); }
.ep-tint-custom {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: color .16s ease;
}
.ep-tint-custom:hover { color: var(--dsw-alias-label-primary); }
.ep-color-input {
  -webkit-appearance: none;
  appearance: none;
  box-sizing: border-box;
  width: 26px;
  height: 26px;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
}
.ep-color-input::-webkit-color-swatch-wrapper { padding: 0; }
.ep-color-input::-webkit-color-swatch { border: none; border-radius: 50%; }
.ep-color-input::-moz-color-swatch { border: none; border-radius: 50%; }
.ep-color-input:disabled { opacity: .5; cursor: default; }
.ep-color-input:focus-visible { outline: 2px solid var(--ep-accent); outline-offset: 2px; }

/* ── Workshop rows never shrink inside the scrollable content ───────── */
.ep-content > * { flex: 0 0 auto; }

/* ── New-conversation onboarding: a full liquid-glass cover ─────────── */
.ep-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  box-sizing: border-box;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background:
    radial-gradient(58% 58% at 16% 18%, color-mix(in srgb, var(--ep-tint, var(--dsw-alias-state-business-primary)) 18%, transparent), transparent 70%),
    radial-gradient(52% 52% at 84% 88%, color-mix(in srgb, var(--ep-tint, var(--dsw-alias-state-business-primary)) 12%, var(--dsw-alias-bg-layer-1) 14%, transparent), transparent 72%),
    color-mix(in srgb, var(--dsw-alias-bg-mask-1) 50%, transparent);
  -webkit-backdrop-filter: blur(24px) saturate(160%);
  backdrop-filter: blur(24px) saturate(160%);
  animation: ep-overlay-in .24s ease both;
}
.ep-overlay .ep-panel.ep-modal {
  position: relative;
  left: auto;
  bottom: auto;
  transform: none;
  width: min(660px, 100%);
  max-width: 100%;
  max-height: min(720px, 100%);
  border-radius: 30px;
  animation: ep-modal-in .28s cubic-bezier(.2,.8,.2,1) both;
}
.ep-overlay .ep-panel.ep-modal:focus { outline: none; }
.ep-modal-tip { flex: 1 1 auto; min-width: 0; }
.ep-modal-tip .ep-footer-note { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ep-enter-button { flex: 0 0 auto; min-width: 108px; justify-content: center; }
@keyframes ep-overlay-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes ep-modal-in { from { opacity: 0; transform: translateY(10px) scale(.975); } to { opacity: 1; transform: none; } }
@media (max-width: 560px) {
  .ep-overlay { padding: 12px; }
  .ep-overlay .ep-panel.ep-modal {
    width: 100%;
    max-width: 100%;
    max-height: 100%;
    border-radius: 24px;
  }
  .ep-modal-tip .ep-footer-note { display: none; }
  .ep-enter-button { min-width: 0; }
}
@media (max-height: 680px) {
  .ep-overlay { padding: 12px; }
  .ep-overlay .ep-panel.ep-modal { max-height: 100%; }
}
@media (prefers-reduced-motion: reduce) {
  .ep-overlay, .ep-overlay .ep-panel.ep-modal { animation: none; }
}
`

    /** Brand glyphs (Simple Icons path data), bundled so the page needs no network. */
    const ICON_PATHS = {
      python: 'M14.25.18l.9.2.73.26.59.3.45.32.34.34.25.34.16.33.1.3.04.26.02.2-.01.13V8.5l-.05.63-.13.55-.21.46-.26.38-.3.31-.33.25-.35.19-.35.14-.33.1-.3.07-.26.04-.21.02H8.77l-.69.05-.59.14-.5.22-.41.27-.33.32-.27.35-.2.36-.15.37-.1.35-.07.32-.04.27-.02.21v3.06H3.17l-.21-.03-.28-.07-.32-.12-.35-.18-.36-.26-.36-.36-.35-.46-.32-.59-.28-.73-.21-.88-.14-1.05-.05-1.23.06-1.22.16-1.04.24-.87.32-.71.36-.57.4-.44.42-.33.42-.24.4-.16.36-.1.32-.05.24-.01h.16l.06.01h8.16v-.83H6.18l-.01-2.75-.02-.37.05-.34.11-.31.17-.28.25-.26.31-.23.38-.2.44-.18.51-.15.58-.12.64-.1.71-.06.77-.04.84-.02 1.27.05zm-6.3 1.98l-.23.33-.08.41.08.41.23.34.33.22.41.09.41-.09.33-.22.23-.34.08-.41-.08-.41-.23-.33-.33-.22-.41-.09-.41.09zm13.09 3.95l.28.06.32.12.35.18.36.27.36.35.35.47.32.59.28.73.21.88.14 1.04.05 1.23-.06 1.23-.16 1.04-.24.86-.32.71-.36.57-.4.45-.42.33-.42.24-.4.16-.36.09-.32.05-.24.02-.16-.01h-8.22v.82h5.84l.01 2.76.02.36-.05.34-.11.31-.17.29-.25.25-.31.24-.38.2-.44.17-.51.15-.58.13-.64.09-.71.07-.77.04-.84.01-1.27-.04-1.07-.14-.9-.2-.73-.25-.59-.3-.45-.33-.34-.34-.25-.34-.16-.33-.1-.3-.04-.25-.02-.2.01-.13v-5.34l.05-.64.13-.54.21-.46.26-.38.3-.32.33-.24.35-.2.35-.14.33-.1.3-.06.26-.04.21-.02.13-.01h5.84l.69-.05.59-.14.5-.21.41-.28.33-.32.27-.35.2-.36.15-.36.1-.35.07-.32.04-.28.02-.21V6.07h2.09l.14.01zm-6.47 14.25l-.23.33-.08.41.08.41.23.33.33.23.41.08.41-.08.33-.23.23-.33.08-.41-.08-.41-.23-.33-.33-.23-.41-.08-.41.08z',
      node: 'M11.998,24c-0.321,0-0.641-0.084-0.922-0.247l-2.936-1.737c-0.438-0.245-0.224-0.332-0.08-0.383 c0.585-0.203,0.703-0.25,1.328-0.604c0.065-0.037,0.151-0.023,0.218,0.017l2.256,1.339c0.082,0.045,0.197,0.045,0.272,0l8.795-5.076 c0.082-0.047,0.134-0.141,0.134-0.238V6.921c0-0.099-0.053-0.192-0.137-0.242l-8.791-5.072c-0.081-0.047-0.189-0.047-0.271,0 L3.075,6.68C2.99,6.729,2.936,6.825,2.936,6.921v10.15c0,0.097,0.054,0.189,0.139,0.235l2.409,1.392 c1.307,0.654,2.108-0.116,2.108-0.89V7.787c0-0.142,0.114-0.253,0.256-0.253h1.115c0.139,0,0.255,0.112,0.255,0.253v10.021 c0,1.745-0.95,2.745-2.604,2.745c-0.508,0-0.909,0-2.026-0.551L2.28,18.675c-0.57-0.329-0.922-0.945-0.922-1.604V6.921 c0-0.659,0.353-1.275,0.922-1.603l8.795-5.082c0.557-0.315,1.296-0.315,1.848,0l8.794,5.082c0.57,0.329,0.924,0.944,0.924,1.603 v10.15c0,0.659-0.354,1.273-0.924,1.604l-8.794,5.078C12.643,23.916,12.324,24,11.998,24z M19.099,13.993 c0-1.9-1.284-2.406-3.987-2.763c-2.731-0.361-3.009-0.548-3.009-1.187c0-0.528,0.235-1.233,2.258-1.233 c1.807,0,2.473,0.389,2.747,1.607c0.024,0.115,0.129,0.199,0.247,0.199h1.141c0.071,0,0.138-0.031,0.186-0.081 c0.048-0.054,0.074-0.123,0.067-0.196c-0.177-2.098-1.571-3.076-4.388-3.076c-2.508,0-4.004,1.058-4.004,2.833 c0,1.925,1.488,2.457,3.895,2.695c2.88,0.282,3.103,0.703,3.103,1.269c0,0.983-0.789,1.402-2.642,1.402 c-2.327,0-2.839-0.584-3.011-1.742c-0.02-0.124-0.126-0.215-0.253-0.215h-1.137c-0.141,0-0.254,0.112-0.254,0.253 c0,1.482,0.806,3.248,4.655,3.248C17.501,17.007,19.099,15.91,19.099,13.993z',
      c: 'M16.5921 9.1962s-.354-3.298-3.627-3.39c-3.2741-.09-4.9552 2.474-4.9552 6.14 0 3.6651 1.858 6.5972 5.0451 6.5972 3.184 0 3.5381-3.665 3.5381-3.665l6.1041.365s.36 3.31-2.196 5.836c-2.552 2.5241-5.6901 2.9371-7.8762 2.9201-2.19-.017-5.2261.034-8.1602-2.97-2.938-3.0101-3.436-5.9302-3.436-8.8002 0-2.8701.556-6.6702 4.047-9.5502C7.444.72 9.849 0 12.254 0c10.0422 0 10.7172 9.2602 10.7172 9.2602z',
      cpp: 'M22.394 6c-.167-.29-.398-.543-.652-.69L12.926.22c-.509-.294-1.34-.294-1.848 0L2.26 5.31c-.508.293-.923 1.013-.923 1.6v10.18c0 .294.104.62.271.91.167.29.398.543.652.69l8.816 5.09c.508.293 1.34.293 1.848 0l8.816-5.09c.254-.147.485-.4.652-.69.167-.29.27-.616.27-.91V6.91c.003-.294-.1-.62-.268-.91zM12 19.11c-3.92 0-7.109-3.19-7.109-7.11 0-3.92 3.19-7.11 7.11-7.11a7.133 7.133 0 016.156 3.553l-3.076 1.78a3.567 3.567 0 00-3.08-1.78A3.56 3.56 0 008.444 12 3.56 3.56 0 0012 15.555a3.57 3.57 0 003.08-1.778l3.078 1.78A7.135 7.135 0 0112 19.11zm7.11-6.715h-.79v.79h-.79v-.79h-.79v-.79h.79v-.79h.79v.79h.79zm2.962 0h-.79v.79h-.79v-.79h-.79v-.79h.79v-.79h.79v.79h.79z',
      java: 'M11.915 0 11.7.215C9.515 2.4 7.47 6.39 6.046 10.483c-1.064 1.024-3.633 2.81-3.711 3.551-.093.87 1.746 2.611 1.55 3.235-.198.625-1.304 1.408-1.014 1.939.1.188.823.011 1.277-.491a13.389 13.389 0 0 0-.017 2.14c.076.906.27 1.668.643 2.232.372.563.956.911 1.667.911.397 0 .727-.114 1.024-.264.298-.149.571-.33.91-.5.68-.34 1.634-.666 3.53-.604 1.903.062 2.872.39 3.559.704.687.314 1.15.664 1.925.664.767 0 1.395-.336 1.807-.9.412-.563.631-1.33.72-2.24.06-.623.055-1.32 0-2.066.454.45 1.117.604 1.213.424.29-.53-.816-1.314-1.013-1.937-.198-.624 1.642-2.366 1.549-3.236-.08-.748-2.707-2.568-3.748-3.586C16.428 6.374 14.308 2.394 12.13.215zm.175 6.038a2.95 2.95 0 0 1 2.943 2.942 2.95 2.95 0 0 1-2.943 2.943A2.95 2.95 0 0 1 9.148 8.98a2.95 2.95 0 0 1 2.942-2.942zM8.685 7.983a3.515 3.515 0 0 0-.145.997c0 1.951 1.6 3.55 3.55 3.55 1.95 0 3.55-1.598 3.55-3.55 0-.329-.046-.648-.132-.951.334.095.64.208.915.336a42.699 42.699 0 0 1 2.042 5.829c.678 2.545 1.01 4.92.846 6.607-.082.844-.29 1.51-.606 1.94-.315.431-.713.651-1.315.651-.593 0-.932-.27-1.673-.61-.741-.338-1.825-.694-3.792-.758-1.974-.064-3.073.293-3.821.669-.375.188-.659.373-.911.5s-.466.2-.752.2c-.53 0-.876-.209-1.16-.64-.285-.43-.474-1.101-.545-1.948-.141-1.693.176-4.069.823-6.614a43.155 43.155 0 0 1 1.934-5.783c.348-.167.749-.31 1.192-.425zm-3.382 4.362a.216.216 0 0 1 .13.031c-.166.56-.323 1.116-.463 1.665a33.849 33.849 0 0 0-.547 2.555 3.9 3.9 0 0 0-.2-.39c-.58-1.012-.914-1.642-1.16-2.08.315-.24 1.679-1.755 2.24-1.781zm13.394.01c.562.027 1.926 1.543 2.24 1.783-.246.438-.58 1.068-1.16 2.08a4.428 4.428 0 0 0-.163.309 32.354 32.354 0 0 0-.562-2.49 40.579 40.579 0 0 0-.482-1.652.216.216 0 0 1 .127-.03z',
      gdb: 'M5.072 13.931a.62.62 0 00-.52.338c-.114.211-.388.242-.516.201-.21-.07-.48-.119-.744.068-.263.187-.546.045-.495-.297.05-.34.172-.645.5-.83.713-.41.216-.695.607-1.108.394-.412.307-.537.293-1.1-1.326-.2-2.077-.58-2.915-1.63C.442 8.528.117 7.664.03 6.35-.057 5.033.02 4.18.588 3.09 1.156 2 1.756 1.475 2.788.93 3.825.383 4.84.254 5.78.271c.938.014 1.563.082 2.093.386.53.303 1.016.684 1.324.685.24.015.477-.053.673-.192.04 1.02-.878 1.108-1.698 1.13-.82.02-1.324-.317-2.08-.192-.754.128-1.992.47-2.595 1.52-.603 1.05-.624 1.42-.573 2.3.05.879.806 1.535 1.234 1.543.428.007.523-.117.898-.36.374-.246 2.284-2.61 2.934-3.14.653-.53 1.296-.696 1.99-.705.695-.008.87.015 1.433.246.56.229.903.652 1.355.91.23-.135.375-.34.584-.495.76-.552 1.152-.702 2.053-.615.518.052 1.17.347 1.56.686.693.604 1.265 1.44 1.727 2.079.36.497.785 1.09 1.392 1.277.66.2 1.157-.652 1.23-1.13.043-.27.097-.505.097-.8 0-.297-.03-.655-.115-.965a3.453 3.453 0 00-.392-.87c-.258-.415-.68-.85-1.116-1.071-.246-.125-.826-.353-1.19-.36-.449-.01-.79.14-1.202.168-.5.034-1.396.146-1.786-.24-.25-.246-.283-.41-.324-.73a.76.76 0 00.4.162c.314.026.606-.23.86-.378.21-.123.504-.34.778-.45.704-.285 1.567-.278 2.31-.2.594.06 1.367.324 1.89.62.525.297 1.03.798 1.4 1.269.465.594.72 1.104.888 1.844.216.945.277 2.365.015 3.299-.205.734-.887 1.86-1.467 2.414-.573.547-1.235.81-1.986.955.03.149.033.29.071.416.056.178.163.375.38.313.086-.025.133-.047.246.053.115.1.056.484-.266.66-.164.085-.334.103-.595.11a5.61 5.61 0 01-.953-.046c-.283-.047-.45-.272-.765-.308-.484-.055-.854-.404-1.244-.653-.162-.104-.218-.104-.31-.158.05.154.117.314.15.465.034.145.02.284.037.403.02.12.052.21.07.308.077.068.103.173.233.207.13.035.334-.018.468-.037.135-.018.224-.09.327-.07.105.02.204.096.292.166s.164.08.234.254c.07.178.135.537.146.777.01.24-.018.455-.089.648-.07.19-.135.273-.327.463s-.505.465-.818.66c.058.084.083.162.173.254.09.094.277.197.36.295.083.098.126.168.126.277a.587.587 0 01-.092.373c-.223.3-.483.352-.803.492.054.334.098.572.02.906-.03.137-.102.445-.27.525-.17.08-.492.041-.698.074-.205.031-.32.063-.48.094-.097.141-.24.297-.29.422-.05.127-.034.172.006.3.042.128.185.315.225.468a.93.93 0 01.01.463.834.834 0 01-.23.396c-.128.135-.38.24-.508.346-.125.11-.252.123-.217.303.047.248.41.646.67.744a.793.793 0 00.557-.04c-.014.208-.195.353-.315.493.322-.094.636-.27.854-.504-.067.203-.3.529-.645.816-.345.287-.343.229-.517.344.314.06.606.045.85.002a1.69 1.69 0 01-.64.207 1.876 1.876 0 01-.73-.055c-.26-.063-.499-.301-.814-.465.03.119.053.26.185.38.136.12.335.183.55.284-.273-.03-.559-.037-.825-.096a2.083 2.083 0 01-.478-.164c-.144-.07-.255-.176-.384-.264.06.117.08.256.184.352.104.098.275.135.412.199-.143-.004-.28.029-.43-.01a1.166 1.166 0 01-.443-.21 3.165 3.165 0 01-.445-.395c-.132-.145-.296-.332-.345-.463-.048-.133.03-.225.044-.338-.09.06-.2.094-.272.18-.07.088-.131.166-.1.318.03.15.171.338.27.506-.295-.242-.46-.336-.53-.625-.064-.273.104-.52.233-.725.064-.104.161-.2.22-.3-.134-.128-.284-.24-.4-.388-.112-.15-.161-.352-.276-.492-.117-.143-.274-.232-.41-.348.119.256.317.572.359.77.044.2-.048.323-.12.43-.07.108-.183.134-.291.198-.11.068-.277.016-.342.113s-.083.246-.021.344l.256.398a1.173 1.173 0 01-.327-.28c-.074-.097-.186-.189-.2-.317-.015-.13-.022-.246.064-.363.084-.117.318-.156.422-.246.105-.09.162-.148.156-.264-.006-.117-.12-.2-.217-.273-.3-.225-.68-.43-.934-.699a.931.931 0 01-.24-.379c-.03-.105.002-.188.072-.314.072-.13.315-.305.346-.443.029-.14-.095-.172-.205-.22-.111-.05-.322.024-.425-.062-.103-.086.03-.266-.086-.365-.116-.099-.38-.045-.52-.15a.724.724 0 01-.24-.395.828.828 0 01-.02-.436c.032-.113.128-.133.187-.19.06-.058.108-.105.03-.192-.074-.088-.33.004-.476-.105-.15-.113-.06-.38-.163-.494-.104-.109-.287-.066-.386-.104-.097-.035-.135.09-.194-.109-.06-.199-.063-.797-.143-1.02-.08-.223-.238-.016-.31-.236-.076-.22-.005-.574-.038-.908l-.15-.91c-.52.352-.867.463-1.428.561-.047 1.373-.176 2.182.29 3.705.466 1.521 1.409 2.42 2.68 3.707-1.68-1.256-2.478-2.279-2.98-3.588-.501-1.31-.406-2.407-.356-3.666zm8.918-.553a.837.837 0 01.376.098c.09.061.188.107.27.19.206.21.36.462.428.751.044.186.05.422.064.64-.062-.2-.103-.409-.192-.589-.14-.285-.376-.56-.672-.688a.35.35 0 00-.214-.027c.023.041.063.076.065.133 0 .06-.012.174-.112.223-.16.078-.34.021-.464-.086a.414.414 0 01-.102-.459c.08-.194.375-.194.553-.186zm-1.62-.272c.016-.332.134-.609.432-.77.187-.107.392-.18.604-.215.207-.026.713-.008 1.018.13.232.105.39.271.597.394.205.121.35.201.546.338.3.211.475.44.682.576.1.066.24.057.374.098-.104.03-.24.064-.35.03a1.565 1.565 0 01-.438-.265 2.946 2.946 0 00-.497-.359c-.124-.072-.33-.158-.466-.246-.135-.09-.37-.283-.502-.349a1.618 1.618 0 00-.65-.125c-.256.008-.626.05-.822.228-.197.18-.27.336-.227.566.073-.084.123-.19.195-.254.154-.133.33-.139.52-.113.216.027.323.15.394.354-.047-.033-.135-.109-.204-.135a.495.495 0 00-.438.043c-.18.098-.13.24-.154.396-.013.076-.04.133-.06.2a.39.39 0 01-.18-.099c0 .076-.01.141.005.223.014.084.055.184.084.273-.126-.125-.256-.24-.335-.402a1.058 1.058 0 01-.13-.517zm.218-2.4c.09-.134.12-.343.174-.515-.02.217.02.453-.083.609-.105.158-.292.129-.443.176.118-.09.258-.131.352-.268zm-2.206 3.203c.119-.096.438-.02.676-.002l-.514.133c-.017.06-.01.123-.048.174-.04.051-.114.068-.171.104.006-.155-.062-.313.057-.409zm1.682-6.65c.143.075.32.178.45.18.123.004.157-.08.231-.131.115.38.25.797.448 1.142.083.146.136.079.2.224.063.145.09.439.15.626s.137.32.207.483c-.174-.25-.4-.566-.5-.773-.098-.207-.035-.225-.115-.421-.078-.198-.238-.504-.357-.756-.086.01-.19.026-.255.006-.065-.021-.054-.091-.112-.134-.06-.045-.158-.027-.24-.1-.08-.07-.1-.217-.107-.346zm-.766 1.875c.135-.012.299.023.425.017.126-.006.216-.04.324-.06-.02-.19-.002-.537-.175-.664-.115-.08-.578-.02-.701.006-.28.06-.604.227-.873.33.258-.18.48-.346.79-.44.189-.054.622-.128.814-.075.089.023.104.06.158.135.183.255.183.475.23.773.046.07.095.119.134.194a.91.91 0 01.068.289c-.048-.07-.018-.155-.15-.206-.134-.053-.335-.005-.515.014.13.096.195.186.2.384.007.233-.19.4-.397.417-.285.022-.434-.041-.55-.285-.05-.107-.015-.236-.017-.341-.346.024-.34.013-.592.222.139.2.224.315.45.436.126.066.27.133.426.16.157.027.415.053.58.027a.629.629 0 00.38-.187c.122-.112.134-.274.181-.403a1.2 1.2 0 01-.07.37c-.14.27-.38.353-.667.353-.275 0-.616-.063-.873-.17-.205-.084-.545-.324-.625-.533-.056-.143-.012-.318-.018-.477.285-.19.354-.143.689-.198.14-.025.239-.076.374-.088zm-1.655-1.28c.007-.113.02-.11.03-.166-.26-.07-.36.099-.514.41-.057.116 0 .187-.062.264-.06.076-.16.065-.257.139-.098.074-.196.215-.29.292-.188.156-.446.25-.666.358.15-.111.443-.28.538-.44.05-.085.042-.246.12-.324.078-.075.105-.13.205-.15.1-.018.06-.135.093-.228.032-.091.097-.158.165-.251s.156-.23.29-.282c.136-.05.348.005.45-.023.103-.03.044-.105.119-.15s.219-.023.32-.072c.176-.084.26-.227.367-.377.015.326.01.56-.107.869-.131.346-.266.55-.641.763-.128.072-.257.098-.365.137.062-.086.152-.123.188-.256.034-.136.009-.4.017-.512zM15.7 9.447c-.177.014-.22-.012-.363.09l.232.36c-.006-.236.018-.284.133-.45zm-.465-.172c.246-.104.46-.19.73-.207.107-.008.274.009.383.016.094-.137.21-.244.256-.4.028-.104.015-.584-.038-.71-.146-.36-.29-.376-.495-.584-.146-.15-.152-.38-.197-.638-.015-.094-.062-.213-.084-.31a3.9 3.9 0 00-.857-.045c.148-.143.29-.271.334-.486a.959.959 0 00-.113-.667c-.12-.191-.315-.36-.494-.517-.178-.155-.436-.284-.604-.412.22-.077.444-.194.66-.235.56-.108 1.043.057 1.584.384.315.19.573.37.902.716.33.344.735.975 1.053 1.348.317.375.575.67.853.893.276.226.528.289.792.43l.412.439.335-.413.535.06.111-.601.49-.136-.079-.811.354-.252-.267-.504.27-.553-.352-.63.135-.607-.407-.348-.053-.646-.569-.217-.227-.56-.64-.008-.315-.417-.43.03-.48-.053-.27-.2-.395.26-.477-.247-.947.36.618-.538.64-.102.49-.126.662.218.582-.147.563.33.596-.03.293.525.591.067.32.58.372.206.1.746.333.315-.148.653.39.494-.363.529.39.332-.499.443.506.529-.613.2.398.566-.5.088.327.622-.563-.008.285.466-.62-.074.147.672-.468-.411-.159.814-.322-.585-.175.73-.397-.537.011.765-.439-.688c.091.39.073.817.33 1.185.793-.107 1.311-.307 1.92-.892.552-.533 1.214-1.644 1.394-2.35.204-.802.21-2.281.01-3.101-.195-.787-.447-1.163-.897-1.807-.43-.455-.853-.94-1.399-1.264-.8-.48-1.828-.608-2.74-.596a3.22 3.22 0 00-1.147.215c-.527.19-.95.61-1.487.818-.175.067-.315.068-.454-.004.135.27.28.39.62.49.243.07.824.025 1.226-.012.43-.04.654-.167 1.238-.16.57.01 1.024.225 1.272.368.511.292.877.614 1.196 1.13.175.28.298.6.383.924.086.324.124.688.13 1.006.006.318-.019.602-.097.888-.182.669-.583 1.35-1.407 1.245-.504-.063-1.263-1.01-1.518-1.357-.514-.701-1.042-1.477-1.687-2.06a2.587 2.587 0 00-1.463-.65c-.992-.09-1.287.099-2.033.716.15.047.3.074.455.145.346.156.662.357.938.615.29.27.42.442.43.829.007.259-.204.465-.4.649-.117.114-.274.218-.37.307-.128.117-.286.246-.125.432.06.07.165.123.252.189.14.103.075.488-.108.592a.61.61 0 01-.713-.061c.246-.035.402-.068.395-.27-.002-.115-.15-.213-.297-.28-.35-.16-.614-.134-.963-.386-.353-.254-.36-.393-.455-.79-.17.017-.327.02-.554.097-.226.074-.478.254-.684.299-.52.11-.623.078-.907.006-.501-.132-1.15.09-1.8.299-.107.033-.543 0-.836.102a5.518 5.518 0 00-1.457.853c-.556.469-1.286 1.869-1.698 3.477-.045.49.095.817-.213 1.055-.308.24-.3.851-.405 1.023-.103.17-.225.094-.45.336-.223.24-.337.201-.332.654.195-.125.477-.273.725-.285.22-.006.222.283.785-.273.3-.299.88-.309 1.283-.439.402-.13 1.125-.402 1.85-1.21.725-.81 1.072-1.664 1.213-2.896.02.215.06.463-.033 1.065-.095.604-.296 1.28.13 2.092l.264.504c-.157-.215-.465-.566-.56-.815l-.21-.577c-.48.752-.59.885-1.256 1.423-.026.334-.033.682.076 1.002.108.32-.064.688.02.9.082.21.273.09.336.303s-.032.635.064.842c.1.207.337.082.453.15.115.066.154.158.215.246.063.088-.023.297.103.365.126.066.32.01.453.074.13.066.15.223.12.361-.033.141-.173.205-.234.348a.365.365 0 00.02.373c.074.131.236.201.4.27.162.064.39.027.559.12.169.09.32.272.408.405a.542.542 0 01.109.363 1.038 1.038 0 01-.137.434c-.074.135-.236.3.02.555.254.254.246.145.393.313-.017-.289-.135-.52-.05-.738.089-.217.35-.256.485-.352.139-.1.219-.232.326-.348 0 .148.015.31-.002.42-.033.227-.102.432.237.467.153.016.299-.082.458-.14-.084.147-.23.27-.252.45a.793.793 0 00.13.56c.123.18.34.312.498.415.158.105.244.115.365.174.006.176-.03.363-.01.53a.962.962 0 00.17.454c.098.14.252.22.398.32-.08-.188-.242-.365-.24-.56.002-.197.06-.335.252-.51.19-.175.64-.325.85-.495a1.03 1.03 0 00.355-.436c.075-.164.055-.43.07-.576.068.205.078.27.102.486.02.217-.127.521-.19.68a1.02 1.02 0 00.51-.525c.058.035.03.125.05.301.094-.092.2-.162.293-.25.094-.088.195-.164.243-.287.046-.12.027-.252-.007-.393-.035-.143-.193-.307-.28-.463-.083-.152.017-.305.01-.492-.17-.029-.313-.117-.51-.088-.196.03-.42.248-.622.252-.2 0-.314-.188-.478-.238-.165-.053-.33-.045-.495-.07.21-.199 1.02-.295 1.576-.385a9.794 9.794 0 011.47-.133c.22-.006.506.068.66.025.153-.045.12-.15.165-.264.13-.318.066-.604-.004-.924-.444-.053-.908-.115-1.356-.082-.438.033-.956.242-1.41.256-.39.014-.975-.074-1.31-.28-.414-.25-.732-.79-.846-.966-.184-.28-.415-.836-.56-1.088-.14-.254-.171-.324-.29-.43-.116-.105-.276-.113-.417-.17.16.014.336-.035.482.047.22.127.465.648.601.877.145-.486.11-.676.53-.95-.337.378-.347.665-.429 1.11.28.46.67 1.193 1.18 1.396.186.074.502.12.7.145.622.076 1.22-.119 1.83-.27.444-.11.896-.066 1.437-.035.183.012.616-.1.707-.283a.33.33 0 00-.024-.33c-.07-.105-.255-.158-.355-.254-.1-.098-.156-.21-.235-.314a6.51 6.51 0 01-1.062.115c.22-.09.433-.14.66-.23.237-.098.463-.219.676-.359.186-.123.303-.193.438-.334.133-.143.304-.289.403-.463.1-.174.114-.369.12-.584.004-.215-.005-.516-.088-.69-.084-.173-.243-.226-.37-.265-.128-.04-.217.063-.35.076-.134.014-.258.096-.452.006a1.68 1.68 0 01-.617-.548c-.196-.274-.335-.722-.534-1.067-.343-.596-.77-1.15-1.18-1.702a3.392 3.392 0 01-.1-.508c-.032-.322-.036-.656.064-.97.075-.24.188-.493.438-.591a.48.48 0 01.317-.022c.09.032.18.135.142.252-.04.129-.127.134-.188.198a.693.693 0 00-.183.33c.11-.004.262-.011.354.013.12.03.23.11.29.279-.142-.126-.212-.185-.39-.188-.082-.002-.18.026-.27.04-.034.109-.054.244-.1.33-.05.084-.142.063-.177.16a.992.992 0 00-.02.392h.004zm1.242-.15c.056.022.075.028.146.08.07.053.165.105.22.23a.878.878 0 01.04.4c-.048-.015-.113-.005-.163-.047-.05-.043-.08-.14-.143-.18-.065-.043-.117-.034-.188-.043.038.096.05.199.036.3-.036.204-.156.308-.352.33-.084.013-.22-.015-.292-.028.034.075.09.143.126.219.164-.023.285-.02.375-.061.088-.041.183-.135.296-.173.113-.04.214-.04.338-.06-.098.085-.162.168-.26.254l.215.623c.152.096.294.146.485.263.19.116.42.327.67.44.248.112.395.176.656.224.26.05.467.262.722.295.255.032.735.041.932.021.225-.02.516-.135.542-.38-.188.044-.475.004-.619-.35-.064-.156-.034-.446-.132-.63-.099-.187-.236-.246-.4-.475-.164-.23-.43-.59-.58-.895-.15-.308-.188-.654-.313-.93-.128-.273-.319-.494-.469-.707-.323-.463-.584-.777-1.12-1.011-.257-.112-.55-.143-.823-.213-.113.05-.268.104-.295.237a.536.536 0 00.12.42c.16.166.395.343.487.604.06.168.076.73.025.883-.054.16-.178.257-.282.36zm.052 1.332c-.05.043-.087.087-.167.122-.08.036-.19.045-.295.07.148.232.305.467.447.71.143.242.266.51.4.764-.006-.147.003-.301-.018-.437-.02-.136-.083-.254-.145-.461-.06-.206-.135-.484-.222-.768zm-4-5.087a3.32 3.32 0 00.065.806c.058.267.11.404.328.564.396.295.648.245.955.416.145.08.328.217.382.359.053.146-.036.3-.146.363.192.029.408-.19.318-.41-.045-.11-.255-.16-.32-.271a.41.41 0 01-.033-.335c.053-.202.454-.388.597-.546.218-.248.3-.453.177-.77-.172-.445-.842-.804-1.242-.98-.183-.08-.287-.083-.43-.128.293.174.602.31.75.69.124.32.016.444.022.72.002.13.172.197.248.277.064.072.06.125.008.223a.256.256 0 00-.11-.2c-.113-.08-.235-.062-.295-.224-.09-.248.09-.484-.112-.762-.15-.208-.353-.441-.625-.447a1.073 1.073 0 00-.36.058l-.183-.22-.005-.003c-.372-.34-.626-.62-1.146-.852-.522-.234-.78-.27-1.38-.256-.596.013-1.19.063-1.882.66-.694.6-2.48 2.888-2.915 3.177-.43.289-.527.389-1.068.389-.54 0-1.387-.766-1.42-1.723-.032-.956-.045-1.297.62-2.45.665-1.151 1.867-1.504 2.762-1.624.895-.12 1.432.194 2.092.195.66.002 1.314-.11 1.508-.637-.095.056-.221.12-.577.1-.355-.018-.85-.43-1.402-.705C7.157.548 6.54.515 5.75.501c-.79-.015-1.777.045-2.755.574C2.018 1.6 1.35 2.16.783 3.195.215 4.228.13 5.07.223 6.322.313 7.57.7 8.5 1.442 9.42c.744.914 1.485 1.363 2.823 1.529l.283-1.242-.504.72.014-.802-.455.565-.202-.767-.367.615-.183-.855-.535.432.17-.705-.707.078.324-.491-.644.006.375-.653-.57-.091.454-.596-.698-.206.578-.555-.573-.467.448-.348-.42-.56.448-.52-.167-.684.379-.33.113-.785.426-.214.365-.61.677-.073.334-.553.68.035.642-.348.666.154.756-.228.562.13.73.108.706.564-1.08-.377-.545.26-.45-.273-.31.21-.55.056-.492-.03-.358.436-.732.007-.26.59-.65.227-.06.678-.468.366.155.637-.401.664.31.58-.305.53.403.264-.09.853.563.14.125.634.613-.063.38.434.47-.461c.859-.428 1.213-.668 1.883-1.391.76-.823 1.196-1.584 2.208-2.147.73-.405 1.32-.551 2.139-.408.766.132 1.024.593 1.59 1.077.06-.11.07-.14.168-.218-.03.142-.08.287-.093.423z',
    }
    const ICON_COLORS = { python: '#3776AB', node: '#5FA04E', c: '#659AD2', cpp: '#00599C', java: '#ED8B00', gdb: '#A42E12' }

    /** Small interface glyphs; stroke follows the active theme label color. */
    const GLYPHS = {
      chevron: ['M6 9l6 6 6-6'],
      close: ['M6 6l12 12', 'M18 6L6 18'],
      reset: ['M3.5 12a8.5 8.5 0 1 0 2.6-6.1', 'M3.5 4.5V9h4.5'],
      plus: ['M12 5v14', 'M5 12h14'],
      trash: ['M4 7h16', 'M9 7V4.5h6V7', 'M6.5 7l.8 12.5h9.4l.8-12.5', 'M10 11v5', 'M14 11v5'],
      check: ['M5 12.5l4.5 4.5L19 7.5'],
      info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5', 'M12 7.5h.01'],
      warning: ['M12 3.5L2.8 19.5h18.4L12 3.5z', 'M12 9.5v4.5', 'M12 17h.01'],
      spinner: ['M20 12a8 8 0 1 1-8-8'],
    }

    function Glyph({ name, size = 14, className }) {
      const paths = GLYPHS[name]
      if (paths === undefined) return null
      const strokeWidth = name === 'spinner' ? 2 : 1.8
      return h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: size,
          height: size,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
          focusable: 'false',
          className,
        },
        paths.map((d, index) => h('path', { key: index, d })),
      )
    }

    /** One brand glyph, sized for the composer row and the panel labels. */
    function Icon({ kind, size = 14 }) {
      if (ICON_PATHS[kind] === undefined) return null
      return h(
        'span',
        { className: 'ep-icon', 'aria-hidden': 'true' },
        h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: ICON_COLORS[kind] },
          h('path', { d: ICON_PATHS[kind] })),
      )
    }

    /** Full description of one option, for tooltips and the panel path lines. */
    function pathTextOf(item) {
      return item.kind === 'path' && !/[\\/]/.test(item.path) ? `PATH 中的 ${item.path}` : item.path
    }

    /** Short trigger label: the ambient PATH entry reads as PATH, names drop their parenthetical. */
    function shortLabel(item) {
      if (item.kind === 'path' && !/[\\/]/.test(item.path)) return 'PATH'
      const cut = String(item.label).split('（')[0].split('(')[0].trim()
      return cut.length > 16 ? `${cut.slice(0, 15)}…` : cut
    }

    /** One language tab in the workbench navigation rail. */
    function Tab({ group, active, disabled, onSelect }) {
      const current = group.current
      return h(
        'button',
        {
          type: 'button',
          role: 'tab',
          id: `ep-tab-${group.kind}`,
          className: 'ep-tab',
          'aria-selected': active ? 'true' : 'false',
          'aria-controls': `ep-panel-${group.kind}`,
          tabIndex: active ? 0 : -1,
          'data-off': group.enabled ? 'false' : 'true',
          title: group.enabled ? `${group.label}：${current === null ? '未选择环境' : current.label}` : `${group.label}（当前已关闭）`,
          onClick: () => { if (!disabled) onSelect(group.kind) },
          disabled,
        },
        h(
          'span',
          { className: 'ep-tab-copy' },
          h('span', { className: 'ep-tab-label' }, group.label),
          h(
            'span',
            { className: 'ep-tab-value' },
            group.enabled ? (current === null ? '未选择环境' : shortLabel(current)) : '已关闭',
          ),
        ),
        h('span', { className: 'ep-tab-dot' }),
      )
    }

    /** One environment row: click to select, the trailing button removes or hides it. */
    function EnvRow({ group, option, disabled, onSelect, onRemove }) {
      const current = group.current !== null && group.current !== undefined && group.current.id === option.id
      const pathText = pathTextOf(option)
      const removeTitle = option.kind === 'custom' ? '删除这个自定义环境' : '隐藏这个自动检测环境'
      return h(
        'div',
        { className: 'ep-option', 'data-current': current ? 'true' : 'false' },
        h(
          'button',
          {
            type: 'button',
            role: 'radio',
            className: 'ep-option-main',
            'aria-checked': current ? 'true' : 'false',
            title: `选择 ${option.label}\n${pathText}`,
            disabled,
            onClick: () => { onSelect(option.id) },
          },
          h('span', { className: 'ep-radio', 'aria-hidden': 'true' }, h('span', { className: 'ep-radio-dot' })),
          h(
            'span',
            { className: 'ep-option-text' },
            h(
              'span',
              { className: 'ep-option-label-row' },
              h('span', { className: 'ep-option-label' }, option.label),
              option.kind === 'custom' ? h('span', { className: 'ep-tag' }, '自定义') : null,
            ),
            h('span', { className: 'ep-option-path', title: pathText }, pathText),
          ),
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'ep-option-remove',
            title: removeTitle,
            'aria-label': `${option.kind === 'custom' ? '删除' : '隐藏'} ${option.label}`,
            disabled,
            onClick: () => { onRemove(option.id) },
          },
          h(Glyph, { name: 'trash', size: 14 }),
        ),
      )
    }

    /** Inline form that adds a custom environment (name + executable path). */
    function AddForm({ disabled, onAdd }) {
      const [label, setLabel] = React.useState('')
      const [path, setPath] = React.useState('')
      const ready = label.trim().length > 0 && path.trim().length > 0 && !disabled
      const submit = async () => {
        if (!ready) return
        const accepted = await onAdd(label.trim(), path.trim())
        if (accepted) {
          setLabel('')
          setPath('')
        }
      }
      return h(
        'form',
        {
          className: 'ep-add',
          onSubmit: (event) => {
            event.preventDefault()
            void submit()
          },
        },
        h('span', { className: 'ep-add-title' }, '添加自定义环境'),
        h('div', { className: 'ep-add-fields' },
          h('input', {
            className: 'ep-input',
            'aria-label': '自定义环境名称',
            name: 'env-picker-label',
            autoComplete: 'off',
            spellCheck: false,
            placeholder: '名称，例如 项目 A',
            value: label,
            disabled,
            onChange: event => { setLabel(event.target.value) },
          }),
          h('input', {
            className: 'ep-input ep-mono ep-input-path',
            'aria-label': '可执行文件路径',
            name: 'env-picker-path',
            autoComplete: 'off',
            spellCheck: false,
            placeholder: '可执行文件路径，如 D:\\Python311\\python.exe',
            value: path,
            disabled,
            onChange: event => { setPath(event.target.value) },
          }),
          h(
            'button',
            {
              type: 'submit',
              className: 'ep-btn ep-btn-primary ep-add-button',
              disabled: !ready,
              title: ready ? '添加环境并在本会话选中' : '先填写名称和可执行文件路径',
            },
            h(Glyph, { name: 'plus', size: 13 }),
            '添加',
          ),
        ),
      )
    }

    /**
     * Composer trigger: the enabled groups' current environments at a glance.
     * @param props - slot props plus a projection refresh hook and config form.
     */
    function Trigger({ useProjection, sessionId, refresh, configForm }) {
      const env = useProjection('envPicker')
      const open = usePanelOpen()
      const missing = env === undefined
      React.useEffect(() => {
        if (!missing) return undefined
        // A client that re-attached while the plugin reloaded keeps a baseline
        // without `envPicker`; retry the projection fetch a few times.
        let cancelled = false
        let attempt = 0
        const timer = setInterval(() => {
          attempt += 1
          refresh(sessionId)
          if (cancelled || attempt >= 5) clearInterval(timer)
        }, 800)
        refresh(sessionId)
        return () => { cancelled = true; clearInterval(timer) }
      }, [missing, sessionId])
      React.useEffect(() => {
        if (configForm === undefined) return undefined
        // Config defaults are applied on the Host when the projection is read.
        // Refresh on mount and whenever the saved config changes, since a save
        // from the Plugins page has no session event of its own.
        refresh(sessionId)
        return configForm.subscribe(() => { refresh(sessionId) })
      }, [configForm, sessionId])
      if (env === undefined) {
        // Keep the entry visible so the panel (and its retry) stays reachable.
        return h(
          'button',
          {
            type: 'button',
            className: 'ep-trigger',
            title: '运行环境（正在加载）',
            'aria-label': '运行环境（正在加载）',
            'aria-expanded': open ? 'true' : 'false',
            'aria-haspopup': 'dialog',
            ref: (el) => { if (el !== null) panel.triggerEl = el },
            onClick: () => { setOpen(!panel.open) },
          },
          h('span', { className: 'ep-trigger-empty' }, '环境'),
          h('span', { className: 'ep-trigger-chevron' }, h(Glyph, { name: 'chevron', size: 12 })),
        )
      }
      const groups = env.groups.filter(group => group.enabled)
      const label = groups.map(group => `${group.label} ${group.current === null ? '—' : group.current.label}`).join('，')
      // C and C++ usually resolve to the same toolchain: show one segment with both
      // icons instead of repeating the label twice.
      const segments = []
      let index = 0
      while (index < groups.length) {
        const group = groups[index]
        const next = groups[index + 1]
        const sharedToolchain = group.kind === 'c' && next !== undefined && next.kind === 'cpp'
          && next.current !== null && group.current !== null && next.current.label === group.current.label
        segments.push({
          key: group.kind,
          kinds: sharedToolchain ? ['c', 'cpp'] : [group.kind],
          label: group.current === null ? '未选择' : shortLabel(group.current),
        })
        index += sharedToolchain ? 2 : 1
      }
      const parts = []
      for (let position = 0; position < segments.length; position++) {
        const segment = segments[position]
        if (position > 0) parts.push(h('span', { key: `sep-${segment.key}`, className: 'ep-trigger-sep', 'aria-hidden': 'true' }))
        parts.push(h(
          'span',
          { key: segment.key, className: 'ep-trigger-segment' },
          h('span', { className: 'ep-trigger-icons' }, segment.kinds.map(kind => h(Icon, { key: kind, kind, size: 13 }))),
          h('span', { className: 'ep-trigger-value' }, segment.label),
        ))
      }
      const summaryLabel = groups.length === 0 ? '未启用任何运行环境' : `运行环境：${label}`
      return h(
        'button',
        {
          type: 'button',
          className: 'ep-trigger',
          title: groups.length === 0 ? '没有启用的运行环境，点击配置' : `${label}\n点击管理运行环境`,
          'aria-label': summaryLabel,
          'aria-expanded': open ? 'true' : 'false',
          'aria-haspopup': 'dialog',
          style: { '--ep-tint': normalizeTint(env.tintColor) },
          ref: (el) => { if (el !== null) panel.triggerEl = el },
          onClick: () => { setOpen(!panel.open) },
        },
        groups.length === 0
          ? h('span', { className: 'ep-trigger-empty' }, '运行环境')
          : parts,
        h('span', { className: 'ep-trigger-chevron' }, h(Glyph, { name: 'chevron', size: 12 })),
      )
    }

    /**
     * Floating workbench above the composer. All mutations run `/env` on the
     * Host so the session log remains the only source of truth.
     */
    function Panel({ useProjection, useSession, useDocumentPortal, exec, sessionId, refresh }) {
      const env = useProjection('envPicker')
      const open = usePanelOpen()
      const newConversation = useSession(snapshot => snapshot !== undefined && snapshot.blank === true && !snapshot.promptAttempted)
      const Portal = useDocumentPortal()
      const [activeKind, setActiveKind] = React.useState(null)
      const [width, setWidth] = React.useState(null)
      const [maxHeight, setMaxHeight] = React.useState(null)
      const [overlayBox, setOverlayBox] = React.useState(null)
      const [pending, setPending] = React.useState(false)
      const [error, setError] = React.useState('')
      const busyRef = React.useRef(false)
      const slotRef = React.useRef(null)
      const overlayRef = React.useRef(null)
      const listRef = React.useRef(null)
      const previousSessionRef = React.useRef(sessionId)
      const previousBlankRef = React.useRef(newConversation)
      const closePanel = React.useCallback((returnFocus) => {
        setOpen(false)
        if (returnFocus) {
          const trigger = panel.triggerEl
          if (trigger !== null && typeof trigger.focus === 'function') {
            setTimeout(() => { trigger.focus() }, 0)
          }
        }
      }, [])
      React.useEffect(() => {
        if (previousSessionRef.current !== sessionId) {
          previousSessionRef.current = sessionId
          setOpen(false)
        }
      }, [sessionId])
      React.useEffect(() => {
        if (previousBlankRef.current && !newConversation && panel.open) setOpen(false)
        previousBlankRef.current = newConversation
      }, [newConversation])
      React.useEffect(() => {
        if (open && newConversation && overlayRef.current !== null) {
          overlayRef.current.focus({ preventScroll: true })
        }
      }, [open, newConversation, env])
      React.useLayoutEffect(() => {
        if (!open) {
          setWidth(null)
          setMaxHeight(null)
          setOverlayBox(null)
          return undefined
        }
        const measure = () => {
          const editors = document.querySelectorAll('[contenteditable="true"], textarea')
          let editorWidth = 0
          for (const editor of editors) {
            const rect = editor.getBoundingClientRect()
            if (rect.width > 0) {
              editorWidth = rect.width
              break
            }
          }
          if (editorWidth > 0) {
            const preferred = Math.round(editorWidth * 0.72)
            const nextWidth = Math.max(304, Math.min(720, preferred, window.innerWidth - 24))
            setWidth(current => current === nextWidth ? current : nextWidth)
          }
          const slot = slotRef.current
          if (slot === null) return
          const conversation = slot.closest('[data-conversation-content]')
          if (conversation !== null) {
            const rect = conversation.getBoundingClientRect()
            if (rect.width > 0 && rect.height > 0) {
              const next = {
                top: Math.round(rect.top),
                left: Math.round(rect.left),
                width: Math.round(rect.width),
                height: Math.round(rect.height),
              }
              setOverlayBox(current => current !== null
                && current.top === next.top && current.left === next.left
                && current.width === next.width && current.height === next.height
                ? current
                : next)
            }
          }
          const anchorTop = slot.getBoundingClientRect().top
          const bottom = anchorTop - 12
          // Keep the panel inside the visible conversation area: a host scroll
          // or clip container may start below the app header, and a hard safe
          // top keeps the header visible even when no clipping ancestor exists.
          let topBound = 104
          for (let node = slot.parentElement; node !== null && node !== document.body; node = node.parentElement) {
            const style = window.getComputedStyle(node)
            if (!/(hidden|auto|scroll|clip)/.test(style.overflowY)) continue
            const rect = node.getBoundingClientRect()
            if (rect.height > 0 && rect.width > 0 && rect.top > topBound && rect.top < bottom) topBound = rect.top
          }
          const available = Math.max(200, Math.min(760, Math.floor(bottom - topBound - 8)))
          setMaxHeight(current => current === available ? current : available)
        }
        measure()
        window.addEventListener('resize', measure)
        const timer = window.setInterval(measure, 250)
        return () => {
          window.removeEventListener('resize', measure)
          window.clearInterval(timer)
        }
      }, [open])
      React.useEffect(() => {
        if (!open) return undefined
        setError('')
        // A floating panel closes on an outside click or Escape, like a popover.
        const onDown = (event) => {
          const target = event.target
          if (!(target !== null && typeof target === 'object' && 'nodeType' in target)) return
          if (overlayRef.current !== null && overlayRef.current.contains(target)) return
          if (overlayRef.current === null && slotRef.current !== null && slotRef.current.contains(target)) return
          const trigger = panel.triggerEl
          if (trigger !== null && trigger.contains(target)) return
          closePanel(false)
        }
        const onKey = (event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            closePanel(true)
          }
        }
        document.addEventListener('mousedown', onDown, true)
        document.addEventListener('keydown', onKey, true)
        return () => {
          document.removeEventListener('mousedown', onDown, true)
          document.removeEventListener('keydown', onKey, true)
        }
      }, [open, closePanel])
      const run = React.useCallback(async (line) => {
        if (busyRef.current) return false
        busyRef.current = true
        setPending(true)
        setError('')
        try {
          const result = await Promise.resolve(exec(sessionId, line))
          if (result !== null && typeof result === 'object') {
            if (result.kind === 'error' || result.ok === false) {
              const message = typeof result.text === 'string' && result.text.length > 0
                ? result.text
                : (typeof result.error?.message === 'string' && result.error.message.length > 0 ? result.error.message : '操作未完成，请重试。')
              setError(message)
              return false
            }
          }
          return true
        } catch (failure) {
          const message = failure instanceof Error && failure.message.length > 0 ? failure.message : String(failure)
          setError(`操作失败：${message}`)
          return false
        } finally {
          busyRef.current = false
          setPending(false)
        }
      }, [exec, sessionId])
      React.useEffect(() => {
        if (!open || env === undefined) return
        const list = listRef.current
        if (list === null) return
        const row = list.querySelector('.ep-option[data-current="true"]')
        if (row === null) return
        for (let parent = list; parent !== null && parent !== document.body; parent = parent.parentElement) {
          const style = window.getComputedStyle(parent)
          if (!/(auto|scroll)/.test(style.overflowY) || parent.scrollHeight <= parent.clientHeight + 1) continue
          const box = parent.getBoundingClientRect()
          const rect = row.getBoundingClientRect()
          if (rect.top < box.top) parent.scrollTop -= box.top - rect.top + 6
          else if (rect.bottom > box.bottom) parent.scrollTop += rect.bottom - box.bottom + 6
        }
      }, [open, env, activeKind, maxHeight])
      /** Inline popover for active chats; a portal-backed glass cover for brand-new chats. */
      const surface = (children, tint, busy) => {
        if (newConversation) {
          return h(
            React.Fragment,
            null,
            h('div', { className: 'ep-slot', ref: slotRef, 'aria-hidden': 'true' }),
            h(
              Portal,
              null,
              h(
                'div',
                {
                  className: 'ep-overlay',
                  style: { ...(overlayBox === null ? {} : overlayBox), '--ep-tint': tint },
                },
                h(
                  'div',
                  {
                    ref: overlayRef,
                    tabIndex: -1,
                    className: 'ep-panel ep-modal',
                    role: 'dialog',
                    'aria-modal': 'true',
                    'aria-label': '为新对话选择运行环境',
                    'aria-busy': busy,
                  },
                  children,
                ),
              ),
            ),
          )
        }
        return h(
          'div',
          { className: 'ep-slot', ref: slotRef },
          h(
            'div',
            {
              className: 'ep-panel',
              role: 'dialog',
              'aria-label': '选择本会话的运行环境',
              'aria-busy': busy,
              style: {
                ...(width === null ? {} : { width }),
                ...(maxHeight === null ? {} : { maxHeight }),
                '--ep-tint': tint,
              },
            },
            children,
          ),
        )
      }
      if (!open) return null
      if (env === undefined) {
        // The projection has not arrived: keep the panel reachable and offer a retry.
        return surface([
          h(
            'div',
            { className: 'ep-head' },
            h(
              'div',
              { className: 'ep-heading' },
              h('div', { className: 'ep-eyebrow' }, h('span', { className: 'ep-live-dot' }), 'SESSION RUNTIME'),
              h('h2', { className: 'ep-title' }, '本会话运行环境'),
            ),
            h(
              'span',
              { className: 'ep-head-actions' },
              h('button', { type: 'button', className: 'ep-btn', onClick: () => { refresh(sessionId) } }, '重试'),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ep-btn ep-btn-icon',
                  title: '收起 (Esc)',
                  'aria-label': '收起环境选择',
                  onClick: () => { closePanel(true) },
                },
                h(Glyph, { name: 'close', size: 14 }),
              ),
            ),
          ),
          h(
            'div',
            { className: 'ep-loading' },
            h('span', { className: 'ep-loading-title' }, '正在读取本会话环境'),
            h('span', null, '环境投影尚未到达。点「重试」重新拉取，或直接使用 /env 命令。'),
          ),
        ], DEFAULT_TINT, 'false')
      }
      const groups = env.groups
      const active = groups.find(group => group.kind === activeKind) ?? groups[0]
      const enabledCount = groups.filter(group => group.enabled).length
      const options = active.options
      const hiddenCount = active.hiddenCount
      return surface([
          h(
            'header',
            { className: 'ep-head' },
            h(
              'div',
              { className: 'ep-heading' },
              h('div', { className: 'ep-eyebrow' }, h('span', { className: 'ep-live-dot' }), 'SESSION RUNTIME'),
              h('h2', { className: 'ep-title' }, newConversation ? '为这次对话选择环境' : '本会话运行环境'),
              h(
                'p',
                { className: 'ep-subtitle' },
                newConversation
                  ? `${enabledCount} / ${groups.length} 类已启用 · 选好后进入对话，之后仍可随时调整`
                  : `${enabledCount} / ${groups.length} 类已启用 · 改动只作用于当前会话`,
              ),
            ),
            h(
              'div',
              { className: 'ep-head-actions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'ep-btn',
                  disabled: pending,
                  title: '恢复新会话的默认值（保留自定义环境）',
                  onClick: () => { void run('/env reset') },
                },
                h(Glyph, { name: 'reset', size: 12 }),
                '重置',
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ep-btn ep-btn-icon',
                  title: '收起 (Esc)',
                  'aria-label': '收起环境选择',
                  onClick: () => { closePanel(true) },
                },
                h(Glyph, { name: 'close', size: 14 }),
              ),
            ),
          ),
          h(
            'div',
            { className: 'ep-body' },
            h(
              'div',
              { className: 'ep-nav', role: 'tablist', 'aria-orientation': 'vertical', 'aria-label': '运行环境分类' },
              groups.map(group => h(Tab, {
                key: group.kind,
                group,
                active: group.kind === active.kind,
                disabled: pending,
                onSelect: setActiveKind,
              })),
            ),
            h(
              'section',
              {
                className: 'ep-content',
                role: 'tabpanel',
                id: `ep-panel-${active.kind}`,
                'aria-labelledby': `ep-tab-${active.kind}`,
              },
              h(
                'div',
                { className: 'ep-detail-head' },
                h(
                  'div',
                  { className: 'ep-detail-id' },
                  h('span', { className: 'ep-glyph-tile' }, h(Icon, { kind: active.kind, size: 18 })),
                  h(
                    'div',
                    { className: 'ep-detail-copy' },
                    h('h3', { className: 'ep-detail-title' }, active.label),
                    h(
                      'p',
                      { className: 'ep-detail-meta' },
                      active.enabled
                        ? `${options.length} 个可用环境${hiddenCount > 0 ? ` · 已隐藏 ${hiddenCount} 个` : ''}`
                        : '当前已关闭，不参与提示词与 DSH_* 变量',
                    ),
                  ),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    role: 'switch',
                    className: 'ep-switch',
                    'aria-checked': active.enabled ? 'true' : 'false',
                    'aria-label': `${active.enabled ? '关闭' : '开启'} ${active.label}`,
                    disabled: pending,
                    title: active.enabled ? `关闭 ${active.label}` : `开启 ${active.label}`,
                    onClick: () => { void run(`/env ${active.enabled ? 'disable' : 'enable'} ${active.kind}`) },
                  },
                  h('span', { className: 'ep-switch-track', 'aria-hidden': 'true' }, h('span', { className: 'ep-switch-thumb' })),
                  active.enabled ? '已启用' : '已关闭',
                ),
              ),
              error.length > 0
                ? h(
                  'div',
                  { className: 'ep-notice', 'data-tone': 'error', role: 'alert' },
                  h(Glyph, { name: 'warning', size: 14, className: 'ep-notice-icon' }),
                  h('span', null, error),
                )
                : null,
              active.enabled
                ? null
                : h(
                  'div',
                  { className: 'ep-notice' },
                  h(Glyph, { name: 'info', size: 14, className: 'ep-notice-icon' }),
                  h('span', null, `已关闭 ${active.label}：它不会出现在输入框按钮、提示词或 DSH_* 变量中。`),
                ),
              h(
                'div',
                { className: 'ep-list-head' },
                h('span', { className: 'ep-section-label' }, `${active.label} 环境`),
                h(
                  'span',
                  { className: 'ep-list-tools' },
                  hiddenCount > 0
                    ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'ep-btn',
                        disabled: pending,
                        title: '恢复被隐藏的自动检测环境',
                        onClick: () => { void run(`/env show all ${active.kind}`) },
                      },
                      `恢复 ${hiddenCount} 项`,
                    )
                    : null,
                  h('span', { className: 'ep-list-count' }, `${options.length} 项`),
                ),
              ),
              options.length === 0
                ? h(
                  'div',
                  { className: 'ep-empty' },
                  h('span', { className: 'ep-empty-title' }, `没有可用的 ${active.label} 环境`),
                  h('span', null, hiddenCount > 0
                    ? '自动检测项已全部隐藏，可以点右上角「恢复」找回，或在下方添加一个。'
                    : '在下方填写名称和路径即可手动添加一个。'),
                )
                : h(
                  'div',
                  { className: 'ep-list', role: 'radiogroup', 'aria-label': `${active.label} 环境`, ref: listRef },
                  options.map(option => h(EnvRow, {
                    key: option.id,
                    group: active,
                    option,
                    disabled: pending,
                    onSelect: id => { void run(`/env ${active.kind} ${id}`) },
                    onRemove: id => { void run(`/env remove ${active.kind} ${id}`) },
                  })),
                ),
              h(AddForm, {
                key: active.kind,
                disabled: pending,
                onAdd: (label, path) => run(`/env add ${active.kind} "${label}" ${path}`),
              }),
            ),
          ),
          h(
            'footer',
            { className: 'ep-footer' },
            newConversation
              ? [
                h(
                  'span',
                  { key: 'hint', className: 'ep-footer-hint ep-modal-tip' },
                  h(Glyph, { name: 'info', size: 12 }),
                  h('span', { className: 'ep-footer-note' }, '选好后进入对话，输入框左下角仍可随时调整'),
                ),
                h(
                  'button',
                  {
                    key: 'enter',
                    type: 'button',
                    className: 'ep-btn ep-btn-primary ep-enter-button',
                    disabled: pending,
                    onClick: () => { closePanel(true) },
                  },
                  h(Glyph, { name: 'check', size: 13 }),
                  '进入对话',
                ),
              ]
              : [
                h(
                  'span',
                  { key: 'hint', className: 'ep-footer-hint' },
                  h('span', null, '改动写入本会话并注入每个请求'),
                  h('span', { className: 'ep-kbd' }, '/env'),
                  h('span', { className: 'ep-footer-note' }, '查看或调整'),
                ),
                h(
                  'span',
                  { key: 'esc', className: 'ep-footer-hint' },
                  h('span', null, '按'),
                  h('span', { className: 'ep-kbd' }, 'Esc'),
                  h('span', null, '收起'),
                ),
              ],
          ),
        ], normalizeTint(env.tintColor), pending ? 'true' : 'false')
    }

    /* ---------------------------------------------------------------------
     * Bundle detail page: default configuration for new sessions
     * ------------------------------------------------------------------- */

    /** Fetch the Host's detected environment catalog; returns reloadable state. */
    function useCatalog() {
      const [state, setState] = React.useState({ status: 'loading', groups: [], error: '' })
      const [attempt, setAttempt] = React.useState(0)
      React.useEffect(() => {
        const controller = new AbortController()
        let active = true
        setState(current => ({ groups: current.groups, status: 'loading', error: '' }))
        const url = new URL(CATALOG_ROUTE, document.baseURI).toString()
        fetch(url, {
          method: 'GET',
          credentials: 'same-origin',
          headers: { accept: 'application/json' },
          cache: 'no-store',
          signal: controller.signal,
        }).then(async (response) => {
          let payload
          try { payload = await response.json() } catch { payload = undefined }
          if (!response.ok || payload === undefined || payload === null || payload.ok !== true || !Array.isArray(payload.groups)) {
            const message = typeof payload?.error?.message === 'string' ? payload.error.message : `HTTP ${response.status}`
            throw new Error(message)
          }
          if (active) setState({ status: 'ready', groups: payload.groups, error: '' })
        }).catch((failure) => {
          if (!active || failure?.name === 'AbortError') return
          const message = failure instanceof Error && failure.message.length > 0 ? failure.message : String(failure)
          setState({ status: 'error', groups: [], error: message })
        })
        return () => { active = false; controller.abort() }
      }, [attempt])
      return { ...state, retry: () => setAttempt(value => value + 1) }
    }

    /** Subscribe to a shared Config form snapshot. */
    function useConfigSnapshot(configForm) {
      const [snapshot, setSnapshot] = React.useState(() => configForm.getSnapshot())
      React.useEffect(() => {
        setSnapshot(configForm.getSnapshot())
        return configForm.subscribe(() => { setSnapshot(configForm.getSnapshot()) })
      }, [configForm])
      return snapshot
    }

    /** Replicate the Host's option lookup so saved values compare canonically. */
    function matchingOption(options, wanted) {
      const value = String(wanted ?? '').trim().toLowerCase()
      if (value.length === 0) return undefined
      return options.find(item => item.id.toLowerCase() === value)
        ?? options.find(item => String(item.label).toLowerCase() === value)
        ?? options.find(item => String(item.path).toLowerCase() === value)
        ?? options.find(item => String(item.home ?? '').toLowerCase() === value)
    }

    /** Keep the tint a safe 6-digit hex color; anything else falls back to the default blue. */
    function normalizeTint(value) {
      const raw = typeof value === 'string' ? value.trim() : ''
      if (/^#[0-9a-f]{6}$/i.test(raw)) return raw.toLowerCase()
      if (/^#[0-9a-f]{3}$/i.test(raw)) {
        return `#${raw.slice(1).split('').map(character => character + character).join('').toLowerCase()}`
      }
      return DEFAULT_TINT
    }

    /** Normalize config values for editing without losing an unresolved custom entry. */
    function defaultsToDraft(values, groups) {
      const source = values !== null && typeof values === 'object' ? values : {}
      const list = Array.isArray(source.defaultEnabled) ? source.defaultEnabled : KIND_ORDER
      const enabled = {}
      const defaults = {}
      for (const kind of KIND_ORDER) {
        enabled[kind] = list.includes(kind)
        const group = groups.find(item => item.kind === kind)
        const raw = source[DEFAULT_FIELD[kind]]
        const text = typeof raw === 'string' ? raw.trim() : ''
        const resolved = group !== undefined && text.length > 0 ? matchingOption(group.options ?? [], text) : undefined
        defaults[kind] = resolved !== undefined ? resolved.id : text
      }
      return { enabled, defaults, tintColor: normalizeTint(source.tintColor) }
    }

    function sameDraft(left, right) {
      return left.tintColor === right.tintColor
        && KIND_ORDER.every(kind => left.enabled[kind] === right.enabled[kind] && left.defaults[kind] === right.defaults[kind])
    }

    function defaultOptionLabel(option, options) {
      const duplicates = options.filter(item => item.label === option.label).length > 1
      return duplicates ? `${option.label} · ${pathTextOf(option)}` : option.label
    }

    /** One row in the "default environment" column. */
    function DefaultEnvRow({ kind, label, group, catalogStatus, value, disabled, onChange }) {
      const options = group !== undefined && Array.isArray(group.options) ? group.options : []
      const selected = value.length > 0 ? options.find(option => option.id === value) : undefined
      const unresolved = value.length > 0 && selected === undefined
      const automatic = options[0]
      const effective = selected ?? automatic
      const selectedPath = effective === undefined ? '' : pathTextOf(effective)
      const selectValue = value
      const selectId = `ep-default-${kind}`
      const warningId = `ep-default-${kind}-warning`
      return h(
        'div',
        { className: 'ep-pref-row', 'data-unknown': unresolved ? 'true' : 'false' },
        h('span', { className: 'ep-glyph-tile' }, h(Icon, { kind, size: 17 })),
        h(
          'label',
          { className: 'ep-pref-info', htmlFor: selectId },
          h('span', { className: 'ep-pref-name' }, label),
          h(
            'span',
            { className: 'ep-pref-path', title: selectedPath },
            catalogStatus !== 'ready'
              ? '环境目录尚未就绪'
              : effective === undefined
                ? '未检测到可用环境'
                : `${selected === undefined ? '自动：' : ''}${selectedPath}`,
          ),
        ),
        catalogStatus !== 'ready'
          ? h('span', { className: 'ep-skeleton', style: { width: '100%', height: 32 }, 'aria-hidden': 'true' })
          : options.length === 0
            ? h('span', { className: 'ep-pref-empty' }, '未检测到可用环境，可在会话面板中手动添加')
            : h(
              'div',
              { className: 'ep-pref-select' },
              h(
                'select',
                {
                  id: selectId,
                  className: 'ep-select',
                  value: selectValue,
                  disabled,
                  'aria-label': `${label} 默认环境`,
                  'aria-describedby': unresolved ? warningId : undefined,
                  'aria-invalid': unresolved ? 'true' : 'false',
                  onChange: event => { onChange(event.target.value) },
                },
                h('option', { key: '', className: 'ep-select-option', value: '' }, '自动 · 首个可用环境'),
                options.map(option => h('option', {
                  key: option.id,
                  className: 'ep-select-option',
                  value: option.id,
                }, defaultOptionLabel(option, options))),
                unresolved
                  ? h('option', { key: '__missing__', className: 'ep-select-option', value }, `未找到：${value}`)
                  : null,
              ),
              h('span', { className: 'ep-select-chevron' }, h(Glyph, { name: 'chevron', size: 12 })),
            ),
        unresolved
          ? h(
            'div',
            { className: 'ep-pref-warning', id: warningId },
            h(Glyph, { name: 'warning', size: 12, className: 'ep-warning-icon' }),
            h(
              'span',
              null,
              options.length === 0
                ? `配置的环境「${value}」目前不可用，请重新检测或输入有效名称。`
                : `找不到「${value}」，新会话会回退为「${automatic.label}」。`,
              !disabled && options.length > 0
                ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'ep-pref-warning-link',
                    onClick: () => { onChange('') },
                  },
                  '改用自动选择',
                )
                : null,
            ),
          )
          : null,
      )
    }

    /**
     * New-session defaults editor, rendered on the bundle page in Plugins.
     * @param props - slot props plus the shared host Config form.
     */
    function EnvConfigPage({ configForm }) {
      const snapshot = useConfigSnapshot(configForm)
      const catalog = useCatalog()
      const [draft, setDraft] = React.useState(null)
      const [saving, setSaving] = React.useState(false)
      const [feedback, setFeedback] = React.useState(null)
      const effectiveGroups = catalog.status === 'ready' ? catalog.groups : []
      const ready = snapshot.status === 'ready' && snapshot.value !== null && typeof snapshot.value === 'object'
      const baseline = defaultsToDraft(snapshot.value, effectiveGroups)
      const current = draft ?? baseline
      const dirty = draft !== null && !sameDraft(draft, baseline)
      const writable = snapshot.writable === true && ready
      const enabledCount = KIND_ORDER.filter(kind => current.enabled[kind]).length
      const update = (updater) => {
        setFeedback(null)
        setDraft(previous => updater(previous ?? defaultsToDraft(snapshot.value, effectiveGroups)))
      }
      const save = async () => {
        if (!dirty || !writable || saving) return
        const ops = []
        const enabledList = KIND_ORDER.filter(kind => current.enabled[kind])
        const baselineList = KIND_ORDER.filter(kind => baseline.enabled[kind])
        if (enabledList.join(',') !== baselineList.join(',')) {
          ops.push({ op: 'set', path: ['defaultEnabled'], value: enabledList })
        }
        for (const kind of KIND_ORDER) {
          if (current.defaults[kind] !== baseline.defaults[kind]) {
            ops.push({ op: 'set', path: [DEFAULT_FIELD[kind]], value: current.defaults[kind] })
          }
        }
        if (current.tintColor !== baseline.tintColor) {
          ops.push({ op: 'set', path: ['tintColor'], value: current.tintColor })
        }
        if (ops.length === 0) return
        setSaving(true)
        setFeedback(null)
        try {
          const accepted = await configForm.mutate(ops, snapshot.revision)
          if (accepted) {
            setDraft(null)
            setFeedback({ tone: 'success', text: '已保存。新建会话和 /env reset 将使用这些默认值。' })
          } else {
            setDraft(null)
            setFeedback({ tone: 'error', text: '未保存：配置已在别处更新。已载入最新值，请检查后重试。' })
          }
        } catch (failure) {
          const message = failure instanceof Error && failure.message.length > 0 ? failure.message : String(failure)
          setFeedback({ tone: 'error', text: `保存失败：${message}` })
        } finally {
          setSaving(false)
        }
      }
      const discard = () => {
        setDraft(null)
        setFeedback(null)
      }
      if (snapshot.status === 'loading') {
        return h(
          'section',
          { className: 'ep-config', 'aria-label': '新会话默认环境', 'aria-busy': 'true' },
          h('div', { className: 'ep-config-head' },
            h('div', { className: 'ep-config-heading' },
              h('div', { className: 'ep-eyebrow' }, h('span', { className: 'ep-live-dot' }), 'NEW SESSION DEFAULTS'),
              h('h2', { className: 'ep-config-title' }, '新会话默认环境'),
            ),
          ),
          h('div', { className: 'ep-config-body', style: { display: 'block' } },
            h('div', { className: 'ep-config-col', style: { display: 'flex', flexDirection: 'column', gap: 12 } },
              h('div', { className: 'ep-skeleton', style: { width: '42%', height: 16 } }),
              h('div', { className: 'ep-skeleton', style: { width: '100%', height: 72 } }),
              h('div', { className: 'ep-skeleton', style: { width: '100%', height: 118 } }),
            ),
          ),
        )
      }
      if (!ready) {
        return h(
          'section',
          { className: 'ep-config', 'aria-label': '新会话默认环境' },
          h('div', { className: 'ep-config-head' },
            h('div', { className: 'ep-config-heading' },
              h('div', { className: 'ep-eyebrow' }, h('span', { className: 'ep-live-dot' }), 'NEW SESSION DEFAULTS'),
              h('h2', { className: 'ep-config-title' }, '新会话默认环境'),
              h('p', { className: 'ep-config-desc' }, '当前无法读取本插件的配置表单。'),
            ),
          ),
          h('div', { className: 'ep-config-unavailable' },
            h('span', null, '配置服务暂未提供 env-picker 命名空间；请确认「会话环境选择器」插件已启用，然后刷新页面。'),
          ),
        )
      }
      const statusTone = feedback !== null ? feedback.tone : dirty ? 'dirty' : 'saved'
      return h(
        'section',
        { className: 'ep-config', 'aria-labelledby': 'ep-config-title', style: { '--ep-tint': current.tintColor } },
        h(
          'header',
          { className: 'ep-config-head' },
          h(
            'div',
            { className: 'ep-config-heading' },
            h('div', { className: 'ep-eyebrow' }, h('span', { className: 'ep-live-dot' }), 'NEW SESSION DEFAULTS'),
            h('h2', { id: 'ep-config-title', className: 'ep-config-title' }, '新会话默认环境'),
            h(
              'p',
              { className: 'ep-config-desc' },
              '在这里预设新会话默认开启的语言、默认环境和面板挑染。已有会话的显式选择不会被覆盖；在会话里执行 ',
              h('span', { className: 'ep-kbd' }, '/env reset'),
              ' 会回到这里设置的默认值。',
            ),
          ),
        ),
        h(
          'div',
          { className: 'ep-config-body' },
          h(
            'div',
            { className: 'ep-config-col' },
            h(
              'div',
              { className: 'ep-config-col-head' },
              h('span', { className: 'ep-col-index' }, '01'),
              h('h3', { className: 'ep-col-title' }, '默认开启'),
              h('span', { className: 'ep-col-note' }, `${enabledCount} / ${KIND_ORDER.length} 已开启`),
            ),
            h(
              'div',
              { className: 'ep-toggle-grid' },
              KIND_META.map(({ kind, label }) => {
                const on = current.enabled[kind]
                return h(
                  'button',
                  {
                    key: kind,
                    type: 'button',
                    role: 'switch',
                    className: 'ep-pref-toggle',
                    'data-on': on ? 'true' : 'false',
                    'aria-checked': on ? 'true' : 'false',
                    'aria-label': `${label} 默认开启`,
                    disabled: !writable || saving,
                    onClick: () => { update(previous => ({ ...previous, enabled: { ...previous.enabled, [kind]: !previous.enabled[kind] } })) },
                  },
                  h(Icon, { kind, size: 15 }),
                  h('span', { className: 'ep-pref-toggle-label' }, label),
                  h('span', { className: 'ep-mini-track', 'aria-hidden': 'true' }, h('span', { className: 'ep-mini-thumb' })),
                )
              }),
            ),
            h(
              'p',
              { className: 'ep-col-caption' },
              '关闭的语言不会出现在输入框按钮里，也不写入提示词或 DSH_* 变量。',
            ),
          ),
          h(
            'div',
            { className: 'ep-config-col' },
            h(
              'div',
              { className: 'ep-config-col-head' },
              h('h3', { className: 'ep-col-title' }, '挑染颜色'),
              h(
                'span',
                { className: 'ep-col-note' },
                `${(TINT_PRESETS.find(item => item.value === current.tintColor) ?? { label: '自定义' }).label} · ${current.tintColor}`,
              ),
            ),
            h(
              'div',
              { className: 'ep-tint-row' },
              h(
                'div',
                { className: 'ep-tint-swatches', role: 'group', 'aria-label': '挑染颜色预设' },
                TINT_PRESETS.map(preset => {
                  const selected = current.tintColor === preset.value
                  return h(
                    'button',
                    {
                      key: preset.value,
                      type: 'button',
                      className: 'ep-tint-chip',
                      style: { '--ep-chip': preset.value },
                      title: `${preset.label} ${preset.value}`,
                      'aria-label': `${preset.label} ${preset.value}`,
                      'aria-pressed': selected ? 'true' : 'false',
                      disabled: !writable || saving,
                      onClick: () => { update(previous => ({ ...previous, tintColor: preset.value })) },
                    },
                    selected ? h(Glyph, { name: 'check', size: 12 }) : null,
                  )
                }),
              ),
              h(
                'label',
                { className: 'ep-tint-custom', title: '打开系统取色器选择任意颜色' },
                h('input', {
                  type: 'color',
                  className: 'ep-color-input',
                  value: current.tintColor,
                  'aria-label': '自定义挑染颜色',
                  disabled: !writable || saving,
                  onChange: event => {
                    const next = normalizeTint(event.target.value)
                    update(previous => ({ ...previous, tintColor: next }))
                  },
                }),
                h('span', { className: 'ep-tint-custom-label' }, '自定义'),
              ),
            ),
            h(
              'p',
              { className: 'ep-col-caption' },
              '用于会话面板的玻璃光晕、高亮、开关与选中态；默认海蓝，可点色块或打开取色器自由选择。',
            ),
          ),
          h(
            'div',
            { className: 'ep-config-col' },
            h(
              'div',
              { className: 'ep-config-col-head' },
              h('span', { className: 'ep-col-index' }, '02'),
              h('h3', { className: 'ep-col-title' }, '默认环境'),
              h(
                'span',
                { className: 'ep-col-note' },
                catalog.status === 'ready' ? '已自动检测' : catalog.status === 'loading' ? '正在检测…' : '检测失败',
              ),
            ),
            catalog.status === 'error'
              ? h(
                'div',
                { className: 'ep-notice', 'data-tone': 'error', role: 'alert' },
                h(Glyph, { name: 'warning', size: 14, className: 'ep-notice-icon' }),
                h('span', null, `读取可用环境失败：${catalog.error || '未知错误'}。`),
                h('button', { type: 'button', className: 'ep-pref-warning-link', onClick: catalog.retry }, '重试'),
              )
              : null,
            catalog.status === 'loading'
              ? h(
                'div',
                { className: 'ep-pref-list', 'aria-hidden': 'true' },
                KIND_ORDER.map(kind => {
                  const label = (KIND_META.find(item => item.kind === kind) ?? { label: kind }).label
                  return h(
                    'div',
                    { key: kind, className: 'ep-skeleton-row' },
                    h('span', { className: 'ep-skeleton', style: { width: 22, height: 22 } }),
                    h('span', { className: 'ep-skeleton', style: { width: '68%', height: 12 } }),
                    h('span', { className: 'ep-skeleton', style: { width: '100%', height: 30 } }),
                    h('span', { className: 'ep-sr-only' }, `正在检测 ${label}`),
                  )
                }),
              )
              : catalog.status === 'ready'
                ? h(
                  'div',
                  { className: 'ep-pref-list' },
                  KIND_ORDER.map(kind => {
                    const meta = KIND_META.find(item => item.kind === kind) ?? { kind, label: kind }
                    const group = effectiveGroups.find(item => item.kind === kind)
                    return h(DefaultEnvRow, {
                      key: kind,
                      kind,
                      label: meta.label,
                      group,
                      catalogStatus: catalog.status,
                      value: current.defaults[kind],
                      disabled: !writable || saving,
                      onChange: value => { update(previous => ({ ...previous, defaults: { ...previous.defaults, [kind]: value } })) },
                    })
                  }),
                )
                : null,
          ),
        ),
        h(
          'footer',
          { className: 'ep-config-foot' },
          h(
            'div',
            { className: 'ep-config-foot-copy' },
            statusTone === 'dirty'
              ? h('div', { className: 'ep-config-status', 'data-tone': 'dirty', role: 'status' }, h(Glyph, { name: 'info', size: 13, className: 'ep-config-status-icon' }), h('span', null, '有未保存的修改'))
              : feedback !== null
                ? h('div', { className: 'ep-config-status', 'data-tone': feedback.tone, role: feedback.tone === 'error' ? 'alert' : 'status' }, h(Glyph, { name: feedback.tone === 'success' ? 'check' : 'warning', size: 13, className: 'ep-config-status-icon' }), h('span', null, feedback.text))
                : h('span', { className: 'ep-config-foot-note', role: 'status' }, h(Glyph, { name: 'info', size: 12, className: 'ep-config-foot-icon' }), h('span', null, `默认环境来自插件启动时的自动检测；配置会保存在当前 profile。`)),
          ),
          h(
            'div',
            { className: 'ep-config-actions' },
            h('button', { type: 'button', className: 'ep-btn', disabled: !dirty || saving || !writable, onClick: discard }, '撤销'),
            h(
              'button',
              { type: 'button', className: 'ep-btn ep-btn-primary', disabled: !dirty || saving || !writable, onClick: () => { void save() } },
              h(Glyph, { name: saving ? 'spinner' : 'check', size: 13, className: saving ? 'ep-spin' : undefined }),
              saving ? '保存中…' : '保存默认值',
            ),
          ),
        ),
      )
    }

    return {
      inject: ['slots', 'remote', 'remote:commands', 'sessions', 'configForms'],
      apply(ctx) {
        /** Package stylesheet, removed with the plugin. */
        const style = document.createElement('style')
        style.setAttribute('data-plugin', '@local/dsh-env-picker')
        style.textContent = CSS
        document.head.appendChild(style)
        ctx.effect(() => () => { style.remove() })

        /** Run one Host command against this session; the Host pushes the projection back. */
        const exec = (sessionId, line) => ctx.remote.commands.execute(sessionId, line, [])
        /**
         * Pull a missing projection key again: a client that re-attached while the
         * plugin was reloaded keeps a baseline without `envPicker`, and the Host only
         * pushes frames on change.
         */
        const refresh = (sessionId) => {
          void Promise.resolve(ctx.sessions.refreshProjections(sessionId)).catch(() => undefined)
        }
        const configForm = ctx.configForms.get(CONFIG_NAMESPACE)
        ctx.slots.inject('conversation.input.left', () => ctx.slots.register(
          { name: 'conversation.input.left', id: 'env-picker-trigger', order: 40 },
          props => h(Trigger, { ...props, refresh, configForm }),
        ))
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register(
          { name: 'conversation.input.dock', id: 'env-picker-panel', order: 40 },
          props => h(Panel, { ...props, exec, refresh }),
        ))
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register(
          { name: 'plugins.bundle.config', key: 'dshen-env-picker', order: 40 },
          props => h(EnvConfigPage, { ...props, configForm }),
        ))
      },
    }
  },
})
