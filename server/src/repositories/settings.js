import { one, run } from '../db/index.js'

/**
 * Editable storefront content, stored as JSON per key.
 *
 * DEFAULTS hold exactly what the storefront shipped with, so an untouched
 * install renders identically and there is always something sensible to fall
 * back to if a row is missing or malformed.
 */
export const DEFAULTS = {
  hero: {
    title: 'Sanctified',
    // The weave name is a product name, so it is not translated.
    titleAr: 'Sanctified',
    description:
      'This season’s hottest trend in handcrafted style — our Sanctified weave delivers bold texture and everyday durability in one design. It’s the look everyone’s wearing right now, and our best-selling piece, hands down.',
    descriptionAr:
      'أبرز صيحة هذا الموسم في الأناقة اليدوية — نسيج Sanctified يمنحك ملمسًا بارزًا ومتانة للاستخدام اليومي في تصميم واحد. إنه الشكل الذي يلبسه الجميع الآن، وقطعتنا الأكثر بيعًا بلا منافس.',
    ctaLabel: 'Shop Now',
    ctaLabelAr: 'تسوّق الآن',
    ctaProductId: 'sanctified',
    images: [
      'images/products/product1-c1.jpeg',
      'images/products/product1-c2.jpeg',
      'images/products/product1-c3.jpeg',
      'images/products/product1-c4.jpeg',
    ],
    autoplayMs: 5200,
  },
}

export function get(key) {
  const row = one('SELECT value FROM site_settings WHERE key = ?', [key])
  if (!row) return DEFAULTS[key] ?? null
  try {
    const parsed = JSON.parse(row.value)
    // Merge over defaults so a field added later is never undefined.
    return { ...(DEFAULTS[key] || {}), ...parsed }
  } catch {
    return DEFAULTS[key] ?? null
  }
}

export function set(key, value, adminId = null) {
  run(
    `INSERT INTO site_settings (key, value, updated_by) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value,
                                    updated_at = datetime('now'),
                                    updated_by = excluded.updated_by`,
    [key, JSON.stringify(value), adminId]
  )
  return get(key)
}

export const reset = (key) => {
  run('DELETE FROM site_settings WHERE key = ?', [key])
  return DEFAULTS[key] ?? null
}

export const updatedAt = (key) =>
  one('SELECT updated_at FROM site_settings WHERE key = ?', [key])?.updated_at ?? null
