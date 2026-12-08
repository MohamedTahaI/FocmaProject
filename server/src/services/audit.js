import { all, run } from '../db/index.js'
import { clientIp, userAgent } from '../utils/http.js'

export const ACTIONS = {
  LOGIN_SUCCESS: 'auth.login.success',
  LOGIN_FAILED: 'auth.login.failed',
  LOGIN_LOCKED: 'auth.login.locked',
  OTP_REQUESTED: 'auth.otp.requested',
  OTP_FAILED: 'auth.otp.failed',
  OTP_SEND_FAILED: 'auth.otp.send_failed',
  LOGOUT: 'auth.logout',
  REAUTH: 'auth.reauth',
  PASSWORD_CHANGED: 'account.password.changed',
  PROFILE_UPDATED: 'account.profile.updated',
  PRODUCT_CREATED: 'product.created',
  PRODUCT_UPDATED: 'product.updated',
  PRODUCT_DELETED: 'product.deleted',
  PRODUCT_RESTORED: 'product.restored',
  PRODUCTS_REORDERED: 'products.reordered',
  ORDER_CREATED: 'order.created',
  ORDER_STATUS_CHANGED: 'order.status.changed',
  ORDER_PAYMENT_CHANGED: 'order.payment.changed',
  ORDER_DELETED: 'order.deleted',
  ORDER_RESTORED: 'order.restored',
  ORDER_PURGED: 'order.purged',
  CONTENT_UPDATED: 'content.updated',
  CONTENT_RESET: 'content.reset',
}

// Anything whose value must never reach the log, at any nesting level.
const FORBIDDEN = /pass|secret|token|otp|code|authorization|cookie|hash|key/i

function scrub(detail) {
  if (!detail || typeof detail !== 'object') return null
  const out = {}
  for (const [k, v] of Object.entries(detail)) {
    if (FORBIDDEN.test(k)) { out[k] = '[redacted]'; continue }
    if (v && typeof v === 'object') { out[k] = scrub(v); continue }
    out[k] = typeof v === 'string' ? v.slice(0, 200) : v
  }
  return out
}

/**
 * Appends an audit entry. Never throws — a logging failure must not take down
 * the operation being logged.
 */
export function log({ action, req = null, adminId = null, resource = null, resourceId = null, detail = null }) {
  try {
    run(
      `INSERT INTO audit_log (action, admin_id, resource, resource_id, detail, ip, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        action,
        adminId ?? req?.admin?.id ?? null,
        resource,
        resourceId == null ? null : String(resourceId),
        detail ? JSON.stringify(scrub(detail)) : null,
        req ? clientIp(req) : null,
        req ? userAgent(req) : null,
      ]
    )
  } catch (err) {
    console.error('[audit] failed to write entry:', err.message)
  }
}

export const list = ({ limit = 50, offset = 0 } = {}) =>
  all(
    `SELECT l.*, a.email AS admin_email FROM audit_log l
       LEFT JOIN admins a ON a.id = l.admin_id
      ORDER BY l.id DESC LIMIT ? OFFSET ?`,
    [Math.min(Math.max(Number(limit) || 50, 1), 200), Math.max(Number(offset) || 0, 0)]
  ).map((r) => ({
    id: r.id,
    action: r.action,
    admin: r.admin_email,
    resource: r.resource,
    resourceId: r.resource_id,
    detail: r.detail ? JSON.parse(r.detail) : null,
    ip: r.ip,
    userAgent: r.user_agent,
    createdAt: r.created_at,
  }))
