/**
 * Pure message inspection and rewrite planning.
 *
 * A conversation log is an append-only event series. Rewriting a sent message
 * therefore means starting a child conversation from the exact prefix before
 * that user message: the log stays intact, and the child receives the edited
 * prompt as its first new turn.
 */

/** Upper bound for one edited prompt, in UTF-16 code units. */
export const MAX_EDIT_TEXT_LENGTH = 200_000

function messageOf(error) {
  if (error === null || error === undefined) return 'unknown error'
  if (typeof error.message === 'string' && error.message !== '') return error.message
  return String(error)
}

/** One user-facing failure that is safe to carry over the local API. */
export class RewriteError extends Error {
  /**
   * @param {string} code stable machine code
   * @param {string} message readable fallback
   * @param {unknown} [detail] optional diagnostic detail
   */
  constructor(code, message, detail) {
    super(message)
    this.name = 'RewriteError'
    this.code = code
    this.detail = detail
  }
}

/**
 * Find the durable user message a UI action addressed.
 * @param {readonly any[]} events full session event log, including inherited events
 * @param {string} messageId durable user-message id
 * @returns {any | undefined}
 */
export function findMessage(events, messageId) {
  if (!Array.isArray(events)) return undefined
  for (const event of events) {
    if (event?.type === 'user/message' && event?.data?.id === messageId) return event
  }
  return undefined
}

/**
 * Describe what one user message contains without losing its image references.
 * @param {any} event candidate session event
 * @returns {{ok: true, text: string, images: any[], content: any[]}
 *   | {ok: false, code: string, message: string}}
 */
export function analyzeMessage(event) {
  if (event === null || typeof event !== 'object' || event.type !== 'user/message') {
    return { ok: false, code: 'message-not-found', message: '找不到这条用户消息。' }
  }
  const data = event.data
  if (data?.source?.kind !== 'user') {
    return { ok: false, code: 'not-user-message', message: '只能编辑用户发送的消息。' }
  }
  if (event.surfaceOp !== undefined && event.surfaceOp !== 'append') {
    return { ok: false, code: 'not-user-message', message: '这条消息不是用户当前引用的原始输入。' }
  }
  const content = Array.isArray(data.content) ? data.content : []
  const textBlocks = []
  const images = []
  for (const block of content) {
    if (block?.type === 'text' && typeof block.text === 'string') {
      textBlocks.push(block.text)
      continue
    }
    if (block?.type === 'image') {
      const attachment = block.attachment
      if (attachment === null || typeof attachment !== 'object'
        || typeof attachment.attachmentId !== 'string' || typeof attachment.mediaType !== 'string') {
        return { ok: false, code: 'unsupported-content', message: '原消息中的图片引用不完整，无法重发。' }
      }
      images.push(attachment)
      continue
    }
    if (block?.type === 'file') {
      return { ok: false, code: 'unsupported-file', message: '这条消息包含文件附件；当前版本只支持文本和图片消息。' }
    }
    return { ok: false, code: 'unsupported-content', message: '这条消息包含暂不支持编辑的内容。' }
  }
  const text = textBlocks.join('\n')
  if (text.trim() === '' && images.length === 0) {
    return { ok: false, code: 'empty-message', message: '原消息没有可编辑的文本或图片。' }
  }
  return { ok: true, text, images, content }
}

/**
 * Locate one user message and plan the exact fork boundary before it.
 *
 * Cutting at `seq - 1` works for the first message, a message after several
 * completed turns, and a message whose turn was stopped or failed: the fork
 * API closes an open prefix with synthetic fork closers.
 *
 * @param {readonly any[]} events full session event log, including inherited events
 * @param {string} messageId durable user-message id
 * @returns {{ok: true, seq: number, atSeq: number, text: string, images: any[], content: any[]}
 *   | {ok: false, code: string, message: string}}
 */
export function planRewrite(events, messageId) {
  if (typeof messageId !== 'string' || messageId === '') {
    return { ok: false, code: 'bad-request', message: '缺少 messageId。' }
  }
  const event = findMessage(events, messageId)
  const analysis = analyzeMessage(event)
  if (!analysis.ok) return analysis
  const seq = event.seq
  if (!Number.isSafeInteger(seq) || seq <= 0) {
    return { ok: false, code: 'cannot-fork', message: '这条消息之前没有可供分叉的历史，无法重发。' }
  }
  if (!Array.isArray(events) || !events.some((entry) => entry?.seq === seq - 1)) {
    return { ok: false, code: 'cannot-fork', message: '会话日志不完整，找不到这条消息之前的位置。' }
  }
  return {
    ok: true,
    seq,
    atSeq: seq - 1,
    text: analysis.text,
    images: analysis.images,
    content: analysis.content,
  }
}

/**
 * Build Host `PromptContentPart[]` for the edited message.
 *
 * All original text blocks are replaced by one edited text block at the first
 * text position. Images stay in order, are read before any fork happens, and
 * are sent as browser-style encoded image parts so the Host re-admits them.
 *
 * @param {ReturnType<typeof planRewrite> & {ok: true}} plan
 * @param {string} editedText textarea value
 * @param {(ref: any) => Promise<string>} loadImageBase64 image bytes loader
 * @returns {Promise<{ok: true, content: any[]} | {ok: false, code: string, message: string, detail?: string}>}
 */
export async function buildPromptContent(plan, editedText, loadImageBase64) {
  if (typeof editedText !== 'string') {
    return { ok: false, code: 'bad-request', message: '重发内容必须是文本。' }
  }
  if (editedText.length > MAX_EDIT_TEXT_LENGTH) {
    return { ok: false, code: 'bad-request', message: `重发内容过长（最多 ${MAX_EDIT_TEXT_LENGTH} 个字符）。` }
  }
  if (editedText.trim() === '' && plan.images.length === 0) {
    return { ok: false, code: 'empty-text', message: '请输入要重发的内容，或保留至少一张图片。' }
  }
  const includeText = editedText.trim() !== ''
  const parts = []
  let inserted = false
  for (const block of plan.content) {
    if (block?.type === 'text') {
      if (!inserted) {
        if (includeText) parts.push({ type: 'text', text: editedText })
        inserted = true
      }
      continue
    }
    if (block?.type !== 'image') continue
    let data
    try {
      data = await loadImageBase64(block.attachment)
    } catch (error) {
      return {
        ok: false,
        code: 'image-unavailable',
        message: '无法读取原消息中的图片，因此没有创建分支。',
        detail: messageOf(error),
      }
    }
    if (typeof data !== 'string' || data === '') {
      return { ok: false, code: 'image-unavailable', message: '无法读取原消息中的图片，因此没有创建分支。' }
    }
    const part = { type: 'image', mediaType: block.attachment.mediaType, data }
    if (typeof block.attachment.name === 'string' && block.attachment.name !== '') {
      part.name = block.attachment.name
    }
    parts.push(part)
  }
  if (!inserted && includeText) parts.unshift({ type: 'text', text: editedText })
  return { ok: true, content: parts }
}

/**
 * Bump a fork title the same way DSH's own fork controller does.
 * @param {string} title
 * @returns {string}
 */
function bumpedTitle(title) {
  const ascii = /^(.*?)\((\d+)\)$/u.exec(title)
  if (ascii?.[1] !== undefined && ascii[2] !== undefined) {
    return `${ascii[1]}(${BigInt(ascii[2]) + 1n})`
  }
  const fullWidth = /^(.*?)（(\d+)）$/u.exec(title)
  if (fullWidth?.[1] !== undefined && fullWidth[2] !== undefined) {
    return `${fullWidth[1]}（${BigInt(fullWidth[2]) + 1n}）`
  }
  return `${title} (1)`
}

/**
 * Pick a unique numbered title for the new branch.
 * @param {string} title parent durable title
 * @param {Iterable<string>} taken durable titles currently in the session list
 * @returns {string}
 */
export function incrementedForkTitle(title, taken) {
  const used = taken instanceof Set ? taken : new Set(taken)
  let next = bumpedTitle(title)
  for (let guard = 0; guard < 10_000 && used.has(next); guard += 1) next = bumpedTitle(next)
  return next
}

/**
 * Copy only the display metadata of an image across the local API boundary.
 * @param {any} ref durable image attachment reference
 */
export function imageView(ref) {
  return {
    ...(typeof ref?.name === 'string' && ref.name !== '' ? { name: ref.name } : {}),
    ...(typeof ref?.mediaType === 'string' ? { mediaType: ref.mediaType } : {}),
    ...(Number.isFinite(ref?.width) ? { width: ref.width } : {}),
    ...(Number.isFinite(ref?.height) ? { height: ref.height } : {}),
  }
}

export { messageOf }
