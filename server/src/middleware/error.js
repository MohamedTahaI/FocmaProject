import { env } from '../config/env.js'
import { CODES } from '../utils/http.js'

export function notFoundHandler(_req, res) {
  res.status(404).json({ success: false, code: CODES.NOT_FOUND, message: 'Not found' })
}

/**
 * Single exit point for every error. Only errors explicitly marked `expose`
 * (i.e. our own AppError) reveal their message; anything else becomes a generic
 * 500 so stack traces, SQL and file paths never reach the client.
 */
export function errorHandler(err, req, res, _next) {
  const status = Number.isInteger(err?.status) ? err.status : 500

  // body-parser attaches its own status and a message describing the parse
  // failure ("Expected property name ... at position 1"). That is internal
  // detail, so it is replaced with a fixed message.
  if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && status === 400)) {
    return res.status(400).json({ success: false, code: CODES.INVALID_JSON, message: 'Invalid JSON body' })
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ success: false, code: CODES.BODY_TOO_LARGE, message: 'Request body is too large' })
  }
  if (err?.message === 'Origin not allowed by CORS') {
    return res.status(403).json({ success: false, code: CODES.ORIGIN_NOT_ALLOWED, message: 'Origin not allowed' })
  }

  if (status >= 500) {
    console.error('[error]', req.method, req.originalUrl, '-', err?.message)
    if (!env.isProd && err?.stack) console.error(err.stack)
  }

  const body = { success: false, message: err?.expose && err.message ? err.message : 'Something went wrong' }

  // The code is what the frontend translates. A 500 never carries the internal
  // code, for the same reason it never carries the message.
  body.code = status >= 500 ? CODES.SERVER_ERROR : (err?.code || CODES.SERVER_ERROR)

  // Field-level validation feedback is safe and useful.
  if (err?.fields) body.fields = err.fields

  res.status(status).json(body)
}
