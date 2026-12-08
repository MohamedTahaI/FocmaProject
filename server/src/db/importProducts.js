/**
 * One-off import of the existing public/products.json into the database, so the
 * catalogue you already curated becomes the seed data rather than being retyped.
 *
 *   npm run import:products
 *
 * Re-running updates existing rows by id instead of duplicating them.
 */
import fs from 'node:fs'
import path from 'node:path'
import { ROOT } from '../config/env.js'
import { runMigrations } from './migrate.js'
import * as products from '../repositories/products.js'

runMigrations()

const source = path.resolve(ROOT, '..', 'public', 'products.json')
if (!fs.existsSync(source)) {
  console.error(`Could not find ${source}`)
  process.exit(1)
}

let data
try {
  data = JSON.parse(fs.readFileSync(source, 'utf8'))
} catch (err) {
  console.error('products.json is not valid JSON:', err.message)
  process.exit(1)
}

const list = Array.isArray(data.products) ? data.products : []
if (!list.length) {
  console.error('No products found in products.json')
  process.exit(1)
}

let created = 0
let updated = 0
let skipped = 0

list.forEach((p, index) => {
  if (!p?.id || !p?.name || !Array.isArray(p.images) || !p.images.length) {
    console.warn(`  skipped entry ${index + 1}: needs id, name and at least one image`)
    skipped++
    return
  }
  const record = {
    id: p.id,
    name: p.name,
    subtitle: p.subtitle ?? '',
    price: Number(p.price) || 0,
    oldPrice: p.oldPrice == null ? null : Number(p.oldPrice),
    badge: p.badge ?? '',
    description: p.description ?? '',
    details: Array.isArray(p.details) ? p.details : [],
    // Strip any leading slash so paths stay document-relative, matching the
    // storefront's own convention.
    images: p.images.map((i) => String(i).replace(/^\/+/, '')),
    featured: p.featured === true,
    inStock: p.inStock !== false,
    sortOrder: index + 1,          // preserve the order from the file
  }

  if (products.existsId(record.id)) {
    products.restore(record.id)     // un-archive if it had been removed
    products.update(record.id, record)
    updated++
  } else {
    products.insert(record)
    created++
  }
})

console.log(`\nImported from ${source}`)
console.log(`  created: ${created}`)
console.log(`  updated: ${updated}`)
if (skipped) console.log(`  skipped: ${skipped}`)
console.log(`\nCatalogue now in the database:`)
for (const p of products.listAll()) {
  console.log(`  ${String(p.sortOrder).padStart(2)}. ${p.name.padEnd(24)} EGP ${String(p.price).padStart(6)}` +
    `${p.oldPrice ? '  was ' + p.oldPrice : ''}${p.featured ? '  [home]' : ''}${p.inStock ? '' : '  (hidden)'}`)
}
