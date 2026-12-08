import * as admins from '../repositories/admins.js'
import * as sessions from '../services/session.js'
import * as audit from '../services/audit.js'
import { passwordProblems, verifyPassword } from '../utils/crypto.js'
import { CODES, badRequest, ok, unauthorized } from '../utils/http.js'
import { list as listAudit } from '../services/audit.js'
import * as orders from '../repositories/orders.js'
import * as products from '../repositories/products.js'

export function getProfile(req, res) {
  return ok(res, { admin: admins.toApi(admins.findById(req.admin.id)) })
}

export function updateProfile(req, res) {
  admins.setProfile(req.admin.id, req.body)
  audit.log({ action: audit.ACTIONS.PROFILE_UPDATED, req, detail: { name: req.body.name } })
  return ok(res, { admin: admins.toApi(admins.findById(req.admin.id)) })
}

/**
 * Password change. Requires the current password AND a fresh re-authentication
 * (enforced by middleware), then drops every other session.
 */
export function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body
  const admin = admins.findById(req.admin.id)

  if (!admin || !verifyPassword(currentPassword, admin.password_hash)) {
    audit.log({ action: audit.ACTIONS.LOGIN_FAILED, req, detail: { stage: 'change_password' } })
    throw unauthorized('Your current password is not correct', { code: CODES.PASSWORD_WRONG })
  }

  const problems = passwordProblems(newPassword)
  if (problems.length) {
    throw badRequest('That password is not strong enough', {
      code: CODES.PASSWORD_WEAK,
      fields: { newPassword: `Needs ${problems.join(', ')}` },
    })
  }

  admins.setPassword(admin.id, newPassword)
  // A password change invalidates everywhere else it was signed in.
  sessions.revokeAllForAdmin(admin.id, req.session.id)
  audit.log({ action: audit.ACTIONS.PASSWORD_CHANGED, req })

  return ok(res, { changed: true, otherSessionsRevoked: true })
}

/** Dashboard overview — every figure computed from the database. */
export function overview(_req, res) {
  const orderStats = orders.stats()
  return ok(res, {
    products: {
      total: products.countLive(),
      active: products.countActive(),
      hidden: products.countLive() - products.countActive(),
    },
    orders: {
      total: orderStats.totalOrders,
      pending: orderStats.byStatus.PENDING,
      confirmed: orderStats.byStatus.CONFIRMED,
      processing: orderStats.byStatus.PROCESSING,
      shipped: orderStats.byStatus.SHIPPED,
      completed: orderStats.byStatus.COMPLETED,
      cancelled: orderStats.byStatus.CANCELLED,
    },
    revenue: {
      currency: 'EGP',
      completed: orderStats.completedRevenue,
      openPipeline: orderStats.openPipeline,
    },
    recentOrders: orders.recent(8).map((o) => ({
      code: o.code, customer: o.customer.name, total: o.total,
      status: o.status, createdAt: o.createdAt, items: o.items.length,
    })),
  })
}

export function auditTrail(req, res) {
  const limit = Number(req.query.limit) || 50
  const offset = Number(req.query.offset) || 0
  return ok(res, { entries: listAudit({ limit, offset }) })
}
