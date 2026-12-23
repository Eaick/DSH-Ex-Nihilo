/**
 * Host half of dshen-edit-resend.
 *
 * The browser half adds an action beside each user message's copy control.
 * This half exposes one authenticated local JSON route: it reads a durable
 * user message, forks the session at the boundary before it, and sends the
 * edited content through DSH's own session controller.
 */
import { API_PATH, createEditResendHandler } from './lib/api.js'
import { messageOf } from './lib/rewrite.js'

export const name = 'dshen-edit-resend'
export const inject = ['agents', 'attachments']

/**
 * @param {any} ctx Host context
 */
export function apply(ctx) {
  const warn = (text) => {
    try {
      ctx.logger?.warn?.(`edit-resend: ${text}`)
    } catch {
      /* logging must never break the route */
    }
  }
  const handle = createEditResendHandler({ ctx, warn })
  let disposeRoute = () => {}

  // `connection` is mounted late on a cold start. Re-register when Web services
  // become available, disposing the previous registration if they are replaced.
  const mountRoute = (scope) => {
    const connection = scope?.connection ?? ctx.get?.('connection')
    if (connection === undefined || typeof connection.fetch?.register !== 'function') {
      warn('no connection service, so edit-and-resend has no local route')
      return
    }
    try {
      disposeRoute()
    } catch {
      /* the replaced service may already have disposed the old route */
    }
    disposeRoute = ctx.effect(() => connection.fetch.register({
      path: API_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: handle,
    }), 'edit-resend: local API route')
  }

  if (typeof ctx.inject === 'function') ctx.inject(['connection'], mountRoute)
  else mountRoute(ctx)
}
