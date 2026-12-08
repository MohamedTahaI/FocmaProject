import * as products from '../repositories/products.js'
import * as audit from '../services/audit.js'
import { CODES, conflict, notFound, ok } from '../utils/http.js'

const slugify = (s) => String(s).toLowerCase().trim()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)

// ------------------------------------------------------------------ public --
export function listPublic(_req, res) {
  return ok(res, { currency: 'EGP', products: products.listPublic() })
}

export function getPublic(req, res) {
  const p = products.findById(req.params.id)
  if (!p || !p.inStock) throw notFound('Product not found', { code: CODES.PRODUCT_NOT_FOUND })
  return ok(res, { product: p })
}

// ------------------------------------------------------------------- admin --
export function listAdmin(_req, res) {
  return ok(res, { products: products.listAll() })
}

export function create(req, res) {
  const body = req.body
  const id = body.id || slugify(body.name)
  if (!id) throw conflict('Could not derive an id from that name', { code: CODES.ID_INVALID })
  if (products.existsId(id)) throw conflict('A product with that id already exists', { code: CODES.ID_TAKEN })

  const created = products.insert({ ...body, id })
  audit.log({
    action: audit.ACTIONS.PRODUCT_CREATED, req, resource: 'product', resourceId: id,
    detail: { name: created.name, price: created.price },
  })
  res.status(201)
  return ok(res, { product: created })
}

export function update(req, res) {
  const { id } = req.params
  const existing = products.findById(id)
  if (!existing) throw notFound('Product not found', { code: CODES.PRODUCT_NOT_FOUND })

  const updated = products.update(id, req.body)
  audit.log({
    action: audit.ACTIONS.PRODUCT_UPDATED, req, resource: 'product', resourceId: id,
    detail: { name: updated.name, priceFrom: existing.price, priceTo: updated.price },
  })
  return ok(res, { product: updated })
}

/**
 * Archive rather than erase: order_items reference products, and a real
 * deletion would strip the link from historical orders.
 */
export function remove(req, res) {
  const { id } = req.params
  const existing = products.findById(id)
  if (!existing) throw notFound('Product not found', { code: CODES.PRODUCT_NOT_FOUND })

  products.softDelete(id)
  audit.log({
    action: audit.ACTIONS.PRODUCT_DELETED, req, resource: 'product', resourceId: id,
    detail: { name: existing.name },
  })
  return ok(res, { archived: true, id })
}

/**
 * Sets the order products appear in on the shop page.
 *
 * The body must list every live product exactly once. Accepting a partial list
 * would silently renumber the omitted ones, and checking the whole set here
 * also rejects ids the client invented or duplicated.
 */
export function reorder(req, res) {
  const { ids } = req.body
  const live = products.liveIds()

  const unique = new Set(ids)
  const sameSize = unique.size === ids.length && ids.length === live.length
  const sameMembers = sameSize && live.every((id) => unique.has(id))
  if (!sameMembers) throw conflict('That list does not match the current products. Reload and try again.', { code: CODES.ORDER_CONFLICT })

  products.reorder(ids)
  audit.log({
    action: audit.ACTIONS.PRODUCTS_REORDERED, req, resource: 'product',
    detail: { count: ids.length },
  })
  return ok(res, { products: products.listAll() })
}

export function restore(req, res) {
  const { id } = req.params
  if (!products.findRowAnyState(id)) throw notFound('Product not found', { code: CODES.PRODUCT_NOT_FOUND })
  products.restore(id)
  audit.log({ action: audit.ACTIONS.PRODUCT_RESTORED, req, resource: 'product', resourceId: id })
  return ok(res, { product: products.findById(id) })
}
