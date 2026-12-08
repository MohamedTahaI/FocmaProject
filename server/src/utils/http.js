/**
 * Error with an HTTP status that the error middleware is allowed to surface.
 *
 * `extra.code` is a stable identifier (PRODUCT_NOT_FOUND, INVALID_CODE, …).
 * The message stays as the English fallback and for server logs; the frontend
 * translates the code, so the reader sees their own language and the wording
 * can change without breaking any client.
 */
export class AppError extends Error {
  constructor(status, message, extra = {}) {
    super(message)
    this.status = status
    this.expose = true
    Object.assign(this, extra)
  }
}

/** Codes the frontend has translations for. */
export const CODES = {
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  SERVER_ERROR: 'SERVER_ERROR',
  RATE_LIMITED: 'RATE_LIMITED',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  INVALID_CODE: 'INVALID_CODE',
  CODE_EXPIRED: 'CODE_EXPIRED',
  PASSWORD_WRONG: 'PASSWORD_WRONG',
  PASSWORD_WEAK: 'PASSWORD_WEAK',
  CSRF_INVALID: 'CSRF_INVALID',
  REAUTH_REQUIRED: 'REAUTH_REQUIRED',
  PRODUCT_NOT_FOUND: 'PRODUCT_NOT_FOUND',
  ORDER_NOT_FOUND: 'ORDER_NOT_FOUND',
  ID_TAKEN: 'ID_TAKEN',
  ID_INVALID: 'ID_INVALID',
  ORDER_CONFLICT: 'ORDER_CONFLICT',
  CART_EMPTY: 'CART_EMPTY',
  ITEMS_UNAVAILABLE: 'ITEMS_UNAVAILABLE',
  QUANTITY_TOO_HIGH: 'QUANTITY_TOO_HIGH',
  DELETE_FIRST: 'DELETE_FIRST',
  INVALID_JSON: 'INVALID_JSON',
  BODY_TOO_LARGE: 'BODY_TOO_LARGE',
  ORIGIN_NOT_ALLOWED: 'ORIGIN_NOT_ALLOWED',
}

const withCode = (status, fallbackCode) => (m, extra = {}) =>
  new AppError(status, m, { code: extra.code || fallbackCode, ...extra })

export const badRequest = (m = 'Invalid request', extra) => withCode(400, CODES.VALIDATION_FAILED)(m, extra)
export const unauthorized = (m = 'Not authenticated', extra) => withCode(401, CODES.UNAUTHORIZED)(m, extra)
export const forbidden = (m = 'Not allowed', extra) => withCode(403, CODES.FORBIDDEN)(m, extra)
export const notFound = (m = 'Not found', extra) => withCode(404, CODES.NOT_FOUND)(m, extra)
export const conflict = (m = 'Conflict', extra) => withCode(409, CODES.ORDER_CONFLICT)(m, extra)
export const tooMany = (m = 'Too many requests', extra) => withCode(429, CODES.TOO_MANY_REQUESTS)(m, extra)

/** Wraps an async handler so rejections reach the error middleware. */
export const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

export const ok = (res, data = {}) => res.json({ success: true, ...data })

/** Client IP, honouring a proxy only when explicitly trusted. */
export const clientIp = (req) => req.ip || req.socket?.remoteAddress || null
export const userAgent = (req) => String(req.get('user-agent') || '').slice(0, 300)
