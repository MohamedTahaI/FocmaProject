import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { db, all, run } from './index.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))

/**
 * Columns added to tables that already exist in the wild.
 *
 * schema.sql uses CREATE TABLE IF NOT EXISTS, which does nothing to a table
 * that is already there — so new columns have to be applied with ALTER TABLE.
 * Each entry is checked against PRAGMA table_info first, making this safe to
 * run on every boot.
 */
const ADDED_COLUMNS = [
  // Arabic copy for the catalogue. Empty means "fall back to English".
  ['products', 'name_ar', `TEXT NOT NULL DEFAULT ''`],
  ['products', 'subtitle_ar', `TEXT NOT NULL DEFAULT ''`],
  ['products', 'badge_ar', `TEXT NOT NULL DEFAULT ''`],
  ['products', 'description_ar', `TEXT NOT NULL DEFAULT ''`],
  ['products', 'details_ar', `TEXT NOT NULL DEFAULT '[]'`],
  ['orders', 'phone_normalized', `TEXT NOT NULL DEFAULT ''`],
  ['orders', 'cart_hash', `TEXT NOT NULL DEFAULT ''`],
  ['orders', 'idempotency_key', 'TEXT'],
  ['orders', 'client_ip', 'TEXT'],
  ['orders', 'security_state', `TEXT NOT NULL DEFAULT 'NORMAL'`],
  ['orders', 'security_notes', `TEXT NOT NULL DEFAULT '[]'`],
]

/** Indexes that depend on the columns above, so they run after the ALTERs. */
const LATE_INDEXES = [
  `CREATE INDEX IF NOT EXISTS idx_orders_phone_day ON orders(phone_normalized, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_dupe ON orders(phone_normalized, cart_hash, created_at)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idem ON orders(idempotency_key) WHERE idempotency_key IS NOT NULL`,
]

const columnsOf = (table) => all(`PRAGMA table_info(${table})`).map((c) => c.name)

export function runMigrations() {
  // schema.sql never references the added columns, so it is safe on both a
  // fresh database and an existing one.
  const sql = fs.readFileSync(path.join(HERE, 'schema.sql'), 'utf8')
    .split('\n')
    .filter((line) => !/idx_orders_phone_day|idx_orders_dupe|idx_orders_idem/.test(line))
    .join('\n')
  db.exec(sql)

  const applied = []
  for (const [table, column, definition] of ADDED_COLUMNS) {
    if (columnsOf(table).includes(column)) continue
    run(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
    applied.push(`${table}.${column}`)
  }

  for (const statement of LATE_INDEXES) db.exec(statement)

  // Backfill the normalised phone for rows created before the column existed,
  // otherwise historical orders would not count toward a customer's limit.
  const stale = all(`SELECT id, customer_phone FROM orders WHERE phone_normalized = ''`)
  for (const row of stale) {
    const digits = String(row.customer_phone || '').replace(/\D/g, '').replace(/^0+/, '')
    const normalized = digits.startsWith('20') ? digits : `20${digits.replace(/^20/, '')}`
    run('UPDATE orders SET phone_normalized = ? WHERE id = ?', [normalized, row.id])
  }

  return { applied, backfilled: stale.length }
}

if (process.argv[1] && process.argv[1].endsWith('migrate.js')) {
  const result = runMigrations()
  console.log('migrations applied')
  if (result.applied.length) console.log('  added columns:', result.applied.join(', '))
  if (result.backfilled) console.log('  backfilled phone_normalized on', result.backfilled, 'order(s)')
}
