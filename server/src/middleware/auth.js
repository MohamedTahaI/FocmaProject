import * as sessions from '../services/session.js'
import { CODES, forbidden, unauthorized } from '../utils/http.js'
import { sha256, safeEqualHex } from '../utils/crypto.js'

/**
 * Attaches req.admin / req.session when a valid session cookie is present.
 * Never rejects — used for endpoints that behave differently when signed in.
 */
export function attachSession(req, _res, next) {
  const token = req.cookies?.[sessions.COOKIE_NAME]
  const resolved = sessions.resolve(token)
  if (resolved) {
    req.admin = resolved.admin
    req.session = resolved.session
  }
  next()
}

/**
 * The actual gate for every admin endpoint. Route protection in the browser is
 * cosmetic; this is what stops an unauthenticated call to
 * DELETE /api/admin/products/:id.
 */
export function requireAdmin(req, _res, next) {
  if (!req.admin) return next(unauthorized('Not authenticated', { code: CODES.UNAUTHORIZED }))
  if (req.admin.role !== 'ADMIN') return next(forbidden('Not allowed', { code: CODES.FORBIDDEN }))
  next()
}

/**
 * CSRF for cookie-authenticated state changes: the SPA must echo the readable
 * CSRF cookie back in a header. A cross-site form post cannot set headers, so
 * it fails here even though the browser attached the session cookie.
 */
export function requireCsrf(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  if (!req.session) return next(unauthorized('Not authenticated', { code: CODES.UNAUTHORIZED }))

  const sent = req.get(sessions.CSRF_HEADER) || ''
  if (!sent || !safeEqualHex(sha256(sent), req.session.csrfHash)) {
    return next(forbidden('Invalid CSRF token', { code: CODES.CSRF_INVALID }))
  }
  next()
}

/** Guards high-risk actions behind a recent re-authentication. */
export function requireFreshAuth(withinMinutes = 10) {
  return (req, _res, next) => {
    if (!req.session) return next(unauthorized('Not authenticated', { code: CODES.UNAUTHORIZED }))
    if (!sessions.reauthFresh(req.session, withinMinutes)) {
      return next(forbidden('Please re-authenticate to perform this action', { code: CODES.REAUTH_REQUIRED }))
    }
    next()
  }
}
