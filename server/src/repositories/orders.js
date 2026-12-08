import { all, one, run, transaction } from '../db/index.js'
import { generateOrderCode, } from '../utils/crypto.js'
import { toMajor } from './products.js'

export const STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED']
export const PAYMENT_STATUSES = ['UNPAID', 'PAID', 'REFUNDED']

const toApi = (row, items = []) => ({
  id: row.id,
  code: row.code,
  customer: {
    name: row.customer_name,
    phone: row.customer_phone,
    email: row.customer_email,
    governorate: row.governorate,
    address: row.address,
  },
  notes: row.notes,
  subtotal: toMajor(row.subtotal),
  total: toMajor(row.total),
  currency: row.currency,
  status: row.status,
  paymentMethod: row.payment_method,
  paymentStatus: row.payment_status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  deletedAt: row.deleted_at,
  items: items.map((i) => ({
    productId: i.product_id,
    name: i.product_name,
    unitPrice: toMajor(i.unit_price),
    quantity: i.quantity,
    lineTotal: toMajor(i.line_total),
  })),
})

const itemsFor = (orderId) => all('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', [orderId])

/**
 * Creates an order and its items atomically. `lines` must already be priced
 * from the database — this layer never sees a client-supplied total.
 */
export function create({ customer, notes, lines, currency = 'EGP', paymentMethod = 'COD' }) {
  return transaction(() => {
    const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0)

    // Retry on the astronomically unlikely code collision (UNIQUE index).
    let code = generateOrderCode()
    for (let i = 0; i < 5 && one('SELECT 1 AS x FROM orders WHERE code = ?', [code]); i++) {
      code = generateOrderCode()
    }

    const res = run(
      `INSERT INTO orders
         (code, customer_name, customer_phone, customer_email, governorate, address,
          notes, subtotal, total, currency, status, payment_method, payment_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, 'UNPAID')`,
      [code, customer.name, customer.phone, customer.email ?? '', customer.governorate ?? '',
        customer.address ?? '', notes ?? '', subtotal, subtotal, currency, paymentMethod]
    )
    const orderId = Number(res.lastInsertRowid)

    for (const l of lines) {
      run(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [orderId, l.productId, l.name, l.unitPrice, l.quantity, l.unitPrice * l.quantity]
      )
    }

    return toApi(one('SELECT * FROM orders WHERE id = ?', [orderId]), itemsFor(orderId))
  })
}

export function findByCode(code) {
  const row = one('SELECT * FROM orders WHERE code = ?', [code])
  return row ? toApi(row, itemsFor(row.id)) : null
}

export function findById(id) {
  const row = one('SELECT * FROM orders WHERE id = ?', [id])
  return row ? toApi(row, itemsFor(row.id)) : null
}

/**
 * Server-side filtering, sorting and pagination — the browser never receives
 * the whole table.
 */
export function search({
  q = '', status = '', from = '', to = '', minTotal = null, maxTotal = null,
  includeDeleted = false, sort = 'newest', page = 1, pageSize = 20,
} = {}) {
  const where = []
  const params = []

  if (!includeDeleted) where.push('deleted_at IS NULL')

  if (q) {
    where.push('(code LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)')
    const like = `%${q}%`
    params.push(like, like, like)
  }
  if (status) { where.push('status = ?'); params.push(status) }
  if (from) { where.push('date(created_at) >= date(?)'); params.push(from) }
  if (to) { where.push('date(created_at) <= date(?)'); params.push(to) }
  if (minTotal != null) { where.push('total >= ?'); params.push(Math.round(minTotal * 100)) }
  if (maxTotal != null) { where.push('total <= ?'); params.push(Math.round(maxTotal * 100)) }

  const clause = where.length ? `WHERE ${where.join(' AND ')}` : ''

  // Whitelist, so the sort key can never be injected.
  const ORDER = {
    newest: 'created_at DESC, id DESC',
    oldest: 'created_at ASC, id ASC',
    highest: 'total DESC, id DESC',
    lowest: 'total ASC, id ASC',
  }
  const orderBy = ORDER[sort] || ORDER.newest

  const size = Math.min(Math.max(Number(pageSize) || 20, 1), 100)
  const current = Math.max(Number(page) || 1, 1)
  const offset = (current - 1) * size

  const total = one(`SELECT COUNT(*) AS n FROM orders ${clause}`, params).n
  const rows = all(`SELECT * FROM orders ${clause} ORDER BY ${orderBy} LIMIT ? OFFSET ?`, [...params, size, offset])

  return {
    orders: rows.map((r) => toApi(r, itemsFor(r.id))),
    page: current,
    pageSize: size,
    total,
    totalPages: Math.max(Math.ceil(total / size), 1),
  }
}

export const updateStatus = (id, status) =>
  run(`UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?`, [status, id])

export const updatePaymentStatus = (id, paymentStatus) =>
  run(`UPDATE orders SET payment_status = ?, updated_at = datetime('now') WHERE id = ?`, [paymentStatus, id])

export const softDelete = (id) =>
  run(`UPDATE orders SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = ? AND deleted_at IS NULL`, [id])

export const restore = (id) =>
  run(`UPDATE orders SET deleted_at = NULL, updated_at = datetime('now') WHERE id = ?`, [id])

/** Permanent removal — only ever reached from an explicit, re-authenticated call. */
export const hardDelete = (id) => run('DELETE FROM orders WHERE id = ?', [id])

export function stats() {
  const byStatus = all('SELECT status, COUNT(*) AS n FROM orders WHERE deleted_at IS NULL GROUP BY status')
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]))
  for (const row of byStatus) counts[row.status] = row.n

  // Revenue counts only orders that actually completed.
  const revenue = one(
    `SELECT COALESCE(SUM(total), 0) AS s FROM orders WHERE deleted_at IS NULL AND status = 'COMPLETED'`
  ).s
  const pipeline = one(
    `SELECT COALESCE(SUM(total), 0) AS s FROM orders
      WHERE deleted_at IS NULL AND status NOT IN ('CANCELLED', 'COMPLETED')`
  ).s
  const totalOrders = one('SELECT COUNT(*) AS n FROM orders WHERE deleted_at IS NULL').n

  return {
    totalOrders,
    byStatus: counts,
    completedRevenue: toMajor(revenue),
    openPipeline: toMajor(pipeline),
  }
}

export const recent = (limit = 8) =>
  all('SELECT * FROM orders WHERE deleted_at IS NULL ORDER BY created_at DESC, id DESC LIMIT ?', [limit])
    .map((r) => toApi(r, itemsFor(r.id)))
