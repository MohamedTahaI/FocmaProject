import { all, one, run, transaction } from '../db/index.js'

// Prices are stored as integer minor units (piastres) to avoid float drift.
export const toMinor = (major) => Math.round(Number(major) * 100)
export const toMajor = (minor) => Number(minor) / 100

const parseJson = (value, fallback) => {
  try {
    const v = JSON.parse(value)
    return Array.isArray(v) ? v : fallback
  } catch {
    return fallback
  }
}

/** DB row -> API shape. `price`/`oldPrice` come back in major units. */
export function toApi(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    // Both languages travel to the client, which picks per reader. That keeps
    // one cacheable response for everyone instead of one per language.
    nameAr: row.name_ar || '',
    subtitle: row.subtitle,
    subtitleAr: row.subtitle_ar || '',
    price: toMajor(row.price),
    oldPrice: row.old_price == null ? null : toMajor(row.old_price),
    badge: row.badge,
    badgeAr: row.badge_ar || '',
    description: row.description,
    descriptionAr: row.description_ar || '',
    details: parseJson(row.details, []),
    detailsAr: parseJson(row.details_ar, []),
    images: parseJson(row.images, []),
    featured: !!row.featured,
    inStock: !!row.in_stock,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

const LIVE = 'deleted_at IS NULL'

/** Public catalogue: in stock, not deleted, in admin-defined order. */
export const listPublic = () =>
  all(`SELECT * FROM products WHERE ${LIVE} AND in_stock = 1 ORDER BY sort_order ASC, rowid ASC`).map(toApi)

/** Admin listing includes hidden products but still excludes soft-deleted. */
export const listAll = () =>
  all(`SELECT * FROM products WHERE ${LIVE} ORDER BY sort_order ASC, rowid ASC`).map(toApi)

export const findById = (id) => toApi(one(`SELECT * FROM products WHERE id = ? AND ${LIVE}`, [id]))

/** Raw row including soft-deleted — used when validating an order's items. */
export const findRowAnyState = (id) => one('SELECT * FROM products WHERE id = ?', [id])

export const existsId = (id) => !!one('SELECT 1 AS x FROM products WHERE id = ?', [id])

export function insert(p) {
  const nextOrder = one(`SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM products`).n
  run(
    `INSERT INTO products
       (id, name, name_ar, subtitle, subtitle_ar, price, old_price,
        badge, badge_ar, description, description_ar, details, details_ar,
        images, featured, in_stock, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      p.id, p.name, p.nameAr ?? '', p.subtitle ?? '', p.subtitleAr ?? '',
      toMinor(p.price),
      p.oldPrice == null ? null : toMinor(p.oldPrice),
      p.badge ?? '', p.badgeAr ?? '',
      p.description ?? '', p.descriptionAr ?? '',
      JSON.stringify(p.details ?? []), JSON.stringify(p.detailsAr ?? []),
      JSON.stringify(p.images ?? []),
      p.featured ? 1 : 0, p.inStock === false ? 0 : 1,
      p.sortOrder ?? nextOrder,
    ]
  )
  return findById(p.id)
}

export function update(id, p) {
  run(
    `UPDATE products SET
       name = ?, name_ar = ?, subtitle = ?, subtitle_ar = ?,
       price = ?, old_price = ?, badge = ?, badge_ar = ?,
       description = ?, description_ar = ?,
       details = ?, details_ar = ?, images = ?, featured = ?, in_stock = ?,
       -- COALESCE so an edit that does not mention the position keeps it: the
       -- admin form does not send sortOrder, and without this every save would
       -- drop the product to the top of the shop.
       sort_order = COALESCE(?, sort_order),
       updated_at = datetime('now')
     WHERE id = ? AND ${LIVE}`,
    [
      p.name, p.nameAr ?? '', p.subtitle ?? '', p.subtitleAr ?? '',
      toMinor(p.price),
      p.oldPrice == null ? null : toMinor(p.oldPrice),
      p.badge ?? '', p.badgeAr ?? '',
      p.description ?? '', p.descriptionAr ?? '',
      JSON.stringify(p.details ?? []), JSON.stringify(p.detailsAr ?? []),
      JSON.stringify(p.images ?? []),
      p.featured ? 1 : 0, p.inStock === false ? 0 : 1,
      p.sortOrder ?? null, id,
    ]
  )
  return findById(id)
}

/**
 * Soft delete. Order history references products, so the row is kept and simply
 * hidden — historical orders keep their product link and stay readable.
 */
export const softDelete = (id) =>
  run(`UPDATE products SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = ? AND ${LIVE}`, [id])

export const restore = (id) =>
  run(`UPDATE products SET deleted_at = NULL, updated_at = datetime('now') WHERE id = ?`, [id])

/**
 * Writes the shop order. The position is the index in `ids`, applied in one
 * transaction so a failure part-way cannot leave the catalogue half-sorted.
 */
export const reorder = (ids) => transaction(() => {
  ids.forEach((id, index) => {
    run(`UPDATE products SET sort_order = ?, updated_at = datetime('now') WHERE id = ? AND ${LIVE}`, [index, id])
  })
})

/** Ids of every live product, in the current shop order. */
export const liveIds = () => all(`SELECT id FROM products WHERE ${LIVE} ORDER BY sort_order ASC, rowid ASC`).map((r) => r.id)

export const countLive = () => one(`SELECT COUNT(*) AS n FROM products WHERE ${LIVE}`).n
export const countActive = () => one(`SELECT COUNT(*) AS n FROM products WHERE ${LIVE} AND in_stock = 1`).n
