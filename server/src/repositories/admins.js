import { one, run } from '../db/index.js'
import { hashPassword } from '../utils/crypto.js'

const LOCK_THRESHOLD = 8
const LOCK_MINUTES = 15

export const findByEmail = (email) =>
  one('SELECT * FROM admins WHERE lower(email) = lower(?)', [String(email || '').trim()])

export const findById = (id) => one('SELECT * FROM admins WHERE id = ?', [id])

/** Safe projection — the hash never leaves this module. */
export const toApi = (row) => row && ({
  id: row.id,
  email: row.email,
  name: row.name,
  phone: row.phone,
  role: row.role,
  createdAt: row.created_at,
})

export function create({ email, name, phone, password, role = 'ADMIN' }) {
  const res = run(
    `INSERT INTO admins (email, name, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)`,
    [String(email).trim().toLowerCase(), name, phone || '', hashPassword(password), role]
  )
  return findById(Number(res.lastInsertRowid))
}

export const setPassword = (id, password) =>
  run(`UPDATE admins SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`, [hashPassword(password), id])

export const setProfile = (id, { name, phone }) =>
  run(`UPDATE admins SET name = ?, phone = ?, updated_at = datetime('now') WHERE id = ?`, [name, phone || '', id])

/**
 * Account-level throttling. Deliberately a short cool-off rather than a
 * permanent lock, so a stranger cannot lock the owner out of their own shop.
 */
export function registerFailedLogin(id) {
  run('UPDATE admins SET failed_logins = failed_logins + 1 WHERE id = ?', [id])
  const row = findById(id)
  if (row && row.failed_logins >= LOCK_THRESHOLD) {
    run(`UPDATE admins SET locked_until = datetime('now', ?) , failed_logins = 0 WHERE id = ?`,
      [`+${LOCK_MINUTES} minutes`, id])
  }
}

export const clearFailedLogins = (id) =>
  run('UPDATE admins SET failed_logins = 0, locked_until = NULL WHERE id = ?', [id])

export function lockRemainingSeconds(row) {
  if (!row?.locked_until) return 0
  const r = one(`SELECT CAST((julianday(?) - julianday('now')) * 86400 AS INTEGER) AS s`, [row.locked_until])
  return Math.max(r?.s ?? 0, 0)
}

export const count = () => one('SELECT COUNT(*) AS n FROM admins').n
