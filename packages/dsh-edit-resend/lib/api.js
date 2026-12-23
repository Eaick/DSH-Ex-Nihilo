/**
 * Local same-origin JSON API for the edit-and-resend UI.
 *
 * The route is registered on `ctx.connection.fetch`, so DSH admits only the
 * authenticated browser peer. Operations are plain functions over Fetch
 * Request/Response and never append command records to the source Session.
 */
import { randomUUID as nodeRandomUUID } from 'node:crypto'
import {
  MAX_EDIT_TEXT_LENGTH,
  RewriteError,
  buildPromptContent,
  imageView,
  incrementedForkTitle,
  messageOf,
  planRewrite,
} from './rewrite.js'

/** Exact shared-API route. */
export const API_PATH = '/api/dsh-edit-resend'
/** Payload version understood by the shipped Client. */
export const API_VERSION = 1

const TIMEOUT_MS = 5_000

function json(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

function fail(status, code, message, detail) {
  return json(status, {
    version: API_VERSION,
    ok: false,
    error: {
      code,
      message,
      ...(detail === undefined ? {} : { detail }),
    },
  })
}

function statusForCode(code) {
  if (code === 'bad-request') return 400
  if (code === 'message-not-found' || code === 'session-not-found') return 404
  if (code === 'cannot-fork') return 409
  if (code === 'fork-failed' || code === 'send-failed' || code === 'session-read-failed') return 502
  if (code === 'controller-unavailable') return 503
  return 422
}

function cleanId(value, name) {
  if (typeof value !== 'string') throw new RewriteError('bad-request', `${name} 必须是字符串。`)
  const trimmed = value.trim()
  if (trimmed === '' || trimmed.length > 200) throw new RewriteError('bad-request', `${name} 无效。`)
  return trimmed
}

/**
 * Create the Fetch handler bound to the live Host services.
 * @param {{ctx: any, warn?: (text: string) => void, randomUUID?: () => string}} options
 */
export function createEditResendHandler({ ctx, warn = () => {}, randomUUID = nodeRandomUUID }) {
  const controllerOf = () => {
    const controller = ctx.get?.('sessionController')
    if (controller === undefined || controller === null || typeof controller.fork !== 'function'
      || typeof controller.prompt !== 'function') {
      throw new RewriteError('controller-unavailable', '宿主没有暴露会话控制器，无法新建分支并重发。')
    }
    return controller
  }

  const sessionOf = (sessionId) => {
    let agent
    try {
      agent = ctx.agents.get(sessionId)
    } catch {
      agent = undefined
    }
    const session = agent?.session
    if (session === undefined || session === null) {
      throw new RewriteError('session-not-found', '找不到这个会话；它可能已经关闭或尚未加载。')
    }
    return session
  }

  const eventsOf = async (session) => {
    try {
      if (typeof session.readEvents === 'function') return await session.readEvents()
      if (typeof session.snapshotEvents === 'function') return session.snapshotEvents()
      throw new Error('Session exposes no event reader')
    } catch (error) {
      throw new RewriteError('session-read-failed', '读取会话记录失败。', messageOf(error))
    }
  }

  const planOf = async (session, messageId) => {
    const plan = planRewrite(await eventsOf(session), messageId)
    if (!plan.ok) throw new RewriteError(plan.code, plan.message)
    return plan
  }

  const titleOf = async (controller, session, sessionId) => {
    try {
      const snapshot = ctx.get?.('sessionTitle')?.get?.(session)
      if (typeof snapshot?.title === 'string' && snapshot.title !== '') return snapshot.title
    } catch {
      /* fall back to the session list */
    }
    try {
      const signal = typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(TIMEOUT_MS) : undefined
      const listed = await controller.list({}, signal)
      const item = Array.isArray(listed?.items) ? listed.items.find((entry) => entry?.sessionId === sessionId) : undefined
      const title = item?.projections?.values?.title
      return typeof title === 'string' && title !== '' ? title : undefined
    } catch (error) {
      warn(`edit-resend: reading parent title failed: ${messageOf(error)}`)
      return undefined
    }
  }

  const renameBranch = async (controller, session, sessionId, childId) => {
    const parentTitle = await titleOf(controller, session, sessionId)
    if (parentTitle === undefined) return undefined
    let taken = new Set()
    try {
      const signal = typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(TIMEOUT_MS) : undefined
      const listed = await controller.list({}, signal)
      if (Array.isArray(listed?.items)) {
        for (const item of listed.items) {
          const title = item?.projections?.values?.title
          if (typeof title === 'string' && title !== '') taken.add(title)
        }
      }
    } catch (error) {
      warn(`edit-resend: reading titles for deduplication failed: ${messageOf(error)}`)
    }
    taken = taken instanceof Set ? taken : new Set()
    const title = incrementedForkTitle(parentTitle, taken)
    if (typeof controller.rename !== 'function') return undefined
    try {
      await controller.rename({ sessionId: childId, title })
      return title
    } catch (error) {
      warn(`edit-resend: branch rename failed: ${messageOf(error)}`)
      return undefined
    }
  }

  const readImageData = async (ref) => {
    if (typeof ctx.attachments?.readImage !== 'function') {
      throw new Error('attachments service is unavailable')
    }
    const stored = await ctx.attachments.readImage(ref)
    const bytes = stored?.data
    if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0) {
      throw new Error('stored image has no bytes')
    }
    return Buffer.from(bytes).toString('base64')
  }

  const readAction = async (body) => {
    const sessionId = cleanId(body.sessionId, 'sessionId')
    const messageId = cleanId(body.messageId, 'messageId')
    const session = sessionOf(sessionId)
    const plan = await planOf(session, messageId)
    return {
      version: API_VERSION,
      ok: true,
      text: plan.text,
      images: plan.images.map(imageView),
    }
  }

  const resendAction = async (body) => {
    const sessionId = cleanId(body.sessionId, 'sessionId')
    const messageId = cleanId(body.messageId, 'messageId')
    if (typeof body.text !== 'string') throw new RewriteError('bad-request', 'text 必须是字符串。')
    if (body.text.length > MAX_EDIT_TEXT_LENGTH) {
      throw new RewriteError('bad-request', `重发内容过长（最多 ${MAX_EDIT_TEXT_LENGTH} 个字符）。`)
    }
    const timeZone = typeof body.clientTimeZone === 'string' && body.clientTimeZone !== ''
      ? body.clientTimeZone
      : undefined
    const controller = controllerOf()
    const session = sessionOf(sessionId)
    const plan = await planOf(session, messageId)
    const built = await buildPromptContent(plan, body.text, readImageData)
    if (!built.ok) throw new RewriteError(built.code, built.message, built.detail)

    let forked
    try {
      forked = await controller.fork({ sessionId, atSeq: plan.atSeq })
    } catch (error) {
      throw new RewriteError('fork-failed', '新建分支失败。', messageOf(error))
    }
    const childId = typeof forked?.sessionId === 'string' && forked.sessionId !== '' ? forked.sessionId : undefined
    if (childId === undefined) throw new RewriteError('fork-failed', '新建分支失败：宿主没有返回新会话 id。')

    const title = await renameBranch(controller, session, sessionId, childId)
    try {
      const signal = new AbortController().signal
      const accepted = await controller.prompt({
        requestId: randomUUID(),
        sessionId: childId,
        mode: 'queue',
        content: built.content,
        ...(timeZone === undefined ? {} : { clientTimeZone: timeZone }),
      }, signal)
      if (accepted?.accepted !== true) throw new Error('Host did not acknowledge the prompt')
    } catch (error) {
      const reason = messageOf(error)
      warn(`edit-resend: prompt on child ${childId} failed: ${reason}`)
      throw new RewriteError('send-failed', '新分支已创建，但重发失败。', {
        childId,
        ...(title === undefined ? {} : { title }),
        reason,
      })
    }
    return {
      version: API_VERSION,
      ok: true,
      childId,
      ...(title === undefined ? {} : { title }),
    }
  }

  return async function handleEditResend(request) {
    if (request?.method !== 'POST') {
      return fail(405, 'method-not-allowed', '只支持 POST。')
    }
    let body
    try {
      body = await request.json()
    } catch {
      return fail(400, 'bad-request', '请求体必须是 JSON。')
    }
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      return fail(400, 'bad-request', '请求体必须是 JSON 对象。')
    }
    if (body.version !== API_VERSION) {
      return fail(400, 'bad-request', '不支持的接口版本。')
    }
    try {
      if (body.action === 'read') return json(200, await readAction(body))
      if (body.action === 'resend') return json(200, await resendAction(body))
      return fail(400, 'bad-request', '未知 action。')
    } catch (error) {
      if (error instanceof RewriteError) {
        return fail(statusForCode(error.code), error.code, error.message, error.detail)
      }
      warn(`edit-resend: unexpected API failure: ${messageOf(error)}`)
      return fail(500, 'host-error', '插件内部错误。', messageOf(error))
    }
  }
}
