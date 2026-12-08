import * as orders from '../repositories/orders.js'
import * as products from '../repositories/products.js'
import * as audit from '../services/audit.js'
import { CODES, badRequest, forbidden, notFound, ok } from '../utils/http.js'

/**
 * Customer checkout.
 *
 * The request carries only product ids and quantities. Prices, line totals and
 * the order total are all read from the products table here — a client cannot
 * influence what anything costs.
 */
export function create(req, res) {
  const { customer, notes, items } = req.body

  // Collapse duplicate ids so quantity limits cannot be bypassed by repeating
  // the same product across several lines.
  const wanted = new Map()
  for (const item of items) {
    wanted.set(item.productId, (wanted.get(item.productId) || 0) + item.quantity)
  }

  const lines = []
  const rejected = []
  for (const [productId, quantity] of wanted) {
    const p = products.findById(productId)          // live, non-deleted only
    if (!p || !p.inStock) { rejected.push(productId); continue }
    if (quantity > 20) throw badRequest(`Maximum 20 per item (${p.name})`, { code: CODES.QUANTITY_TOO_HIGH })
    lines.push({
      productId: p.id,
      name: p.name,
      unitPrice: products.toMinor(p.price),          // server-side price
      quantity,
    })
  }

  if (rejected.length) throw badRequest('Some items are no longer available', { code: CODES.ITEMS_UNAVAILABLE, fields: { items: rejected.join(', ') } })
  if (!lines.length) throw badRequest('Your cart is empty', { code: CODES.CART_EMPTY })

  const order = orders.create({ customer, notes, lines })

  audit.log({
    action: audit.ACTIONS.ORDER_CREATED, req, resource: 'order', resourceId: order.code,
    detail: { items: order.items.length, total: order.total },
  })

  res.status(201)
  // Only what the customer needs back — no internal numeric id.
  return ok(res, {
    order: { code: order.code, total: order.total, currency: order.currency, status: order.status, items: order.items },
  })
}

/** Public lookup by code, so a customer can check their own order. */
export function trackByCode(req, res) {
  const order = orders.findByCode(String(req.params.code || '').toUpperCase())
  if (!order || order.deletedAt) throw notFound('Order not found', { code: CODES.ORDER_NOT_FOUND })
  return ok(res, {
    order: {
      code: order.code, status: order.status, total: order.total, currency: order.currency,
      createdAt: order.createdAt, items: order.items,
    },
  })
}

// ------------------------------------------------------------------- admin --
export function list(req, res) {
  const q = req.validatedQuery
  const result = orders.search({ ...q, includeDeleted: q.includeDeleted === '1' })
  return ok(res, result)
}

export function getOne(req, res) {
  const order = orders.findById(Number(req.params.id))
  if (!order) throw notFound('Order not found', { code: CODES.ORDER_NOT_FOUND })
  return ok(res, { order })
}

export function setStatus(req, res) {
  const id = Number(req.params.id)
  const existing = orders.findById(id)
  if (!existing) throw notFound('Order not found', { code: CODES.ORDER_NOT_FOUND })

  orders.updateStatus(id, req.body.status)
  audit.log({
    action: audit.ACTIONS.ORDER_STATUS_CHANGED, req, resource: 'order', resourceId: existing.code,
    detail: { from: existing.status, to: req.body.status },
  })
  return ok(res, { order: orders.findById(id) })
}

export function setPaymentStatus(req, res) {
  const id = Number(req.params.id)
  const existing = orders.findById(id)
  if (!existing) throw notFound('Order not found', { code: CODES.ORDER_NOT_FOUND })

  orders.updatePaymentStatus(id, req.body.paymentStatus)
  audit.log({
    action: audit.ACTIONS.ORDER_PAYMENT_CHANGED, req, resource: 'order', resourceId: existing.code,
    detail: { from: existing.paymentStatus, to: req.body.paymentStatus },
  })
  return ok(res, { order: orders.findById(id) })
}

/** Soft delete — recoverable, and keeps the record for accounting. */
export function remove(req, res) {
  const id = Number(req.params.id)
  const existing = orders.findById(id)
  if (!existing) throw notFound('Order not found', { code: CODES.ORDER_NOT_FOUND })

  orders.softDelete(id)
  audit.log({
    action: audit.ACTIONS.ORDER_DELETED, req, resource: 'order', resourceId: existing.code,
    detail: { status: existing.status, total: existing.total },
  })
  return ok(res, { deleted: true, code: existing.code })
}

export function restore(req, res) {
  const id = Number(req.params.id)
  const existing = orders.findById(id)
  if (!existing) throw notFound('Order not found', { code: CODES.ORDER_NOT_FOUND })
  orders.restore(id)
  audit.log({ action: audit.ACTIONS.ORDER_RESTORED, req, resource: 'order', resourceId: existing.code })
  return ok(res, { order: orders.findById(id) })
}

/**
 * Permanent erase. Separate endpoint, requires a fresh re-authentication, and
 * only for an order already soft-deleted — so it can never be a single
 * mis-click.
 */
export function purge(req, res) {
  const id = Number(req.params.id)
  const existing = orders.findById(id)
  if (!existing) throw notFound('Order not found', { code: CODES.ORDER_NOT_FOUND })
  if (!existing.deletedAt) throw forbidden('Delete the order first, then it can be permanently removed', { code: CODES.DELETE_FIRST })

  orders.hardDelete(id)
  audit.log({
    action: audit.ACTIONS.ORDER_PURGED, req, resource: 'order', resourceId: existing.code,
    detail: { total: existing.total },
  })
  return ok(res, { purged: true, code: existing.code })
}
