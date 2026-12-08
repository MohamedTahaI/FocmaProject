import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'
import { env } from '../config/env.js'

fs.mkdirSync(path.dirname(env.databaseUrl), { recursive: true })

export const db = new DatabaseSync(env.databaseUrl)

// WAL for concurrent reads; foreign_keys is OFF by default in SQLite and must
// be enabled per connection or the schema's relations are not enforced.
db.exec('PRAGMA journal_mode = WAL')
db.exec('PRAGMA foreign_keys = ON')
db.exec('PRAGMA busy_timeout = 5000')

/**
 * Runs `fn` inside a transaction so multi-write operations (an order plus its
 * items) either all land or none do.
 */
export function transaction(fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (err) {
    try { db.exec('ROLLBACK') } catch { /* already rolled back */ }
    throw err
  }
}

// Every query in the app goes through these helpers with bound parameters —
// no string-concatenated SQL anywhere.
export const one = (sql, params = []) => db.prepare(sql).get(...params)
export const all = (sql, params = []) => db.prepare(sql).all(...params)
export const run = (sql, params = []) => db.prepare(sql).run(...params)
