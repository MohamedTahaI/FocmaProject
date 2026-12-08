import crypto from 'node:crypto'
import { env } from '../config/env.js'
import { one, run } from '../db/index.js'
import { generateOtp, sha256, safeEqualHex } from '../utils/crypto.js'

/**
 * Issues a one-time code. Only its SHA-256 is stored, and any previous code for
 * the same admin+purpose is invalidated first so exactly one can ever be live.
 */
export function issue(adminId, purpose = 'login') {
  run(
    `UPDATE otp_codes SET invalidated_at = datetime('now')
      WHERE admin_id = ? AND purpose = ? AND consumed_at IS NULL AND invalidated_at IS NULL`,
    [adminId, purpose]
  )

  const code = generateOtp(env.otp.length)
  run(
    `INSERT INTO otp_codes (id, admin_id, purpose, code_hash, expires_at)
     VALUES (?, ?, ?, ?, datetime('now', ?))`,
    [crypto.randomUUID(), adminId, purpose, sha256(code), `+${env.otp.ttlMinutes} minutes`]
  )

  // Returned only so the caller can hand it to the delivery provider. It is
  // never logged, never persisted in the clear and never sent in a response.
  return code
}

const liveRow = (adminId, purpose) =>
  one(
    `SELECT * FROM otp_codes
      WHERE admin_id = ? AND purpose = ? AND consumed_at IS NULL AND invalidated_at IS NULL
      ORDER BY rowid DESC LIMIT 1`,
    [adminId, purpose]
  )

/**
 * Single-use verification. Returns a reason code rather than a boolean so the
 * caller can rate-limit and audit, but the HTTP layer still returns one generic
 * message to the client.
 */
export function verify(adminId, purpose, submitted) {
  const row = liveRow(adminId, purpose)
  if (!row) return { ok: false, reason: 'no_code' }

  const expired = one(`SELECT datetime(?) <= datetime('now') AS e`, [row.expires_at]).e
  if (expired) {
    run(`UPDATE otp_codes SET invalidated_at = datetime('now') WHERE id = ?`, [row.id])
    return { ok: false, reason: 'expired' }
  }

  if (row.attempts >= env.otp.maxAttempts) {
    run(`UPDATE otp_codes SET invalidated_at = datetime('now') WHERE id = ?`, [row.id])
    return { ok: false, reason: 'too_many_attempts' }
  }

  run('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?', [row.id])

  const clean = String(submitted || '').replace(/\D/g, '')
  if (clean.length !== env.otp.length || !safeEqualHex(sha256(clean), row.code_hash)) {
    const after = one('SELECT attempts FROM otp_codes WHERE id = ?', [row.id])
    if (after && after.attempts >= env.otp.maxAttempts) {
      run(`UPDATE otp_codes SET invalidated_at = datetime('now') WHERE id = ?`, [row.id])
    }
    return { ok: false, reason: 'mismatch' }
  }

  // Consume immediately: replaying the same code must fail.
  run(`UPDATE otp_codes SET consumed_at = datetime('now') WHERE id = ?`, [row.id])
  return { ok: true }
}

export const invalidateAll = (adminId, purpose) =>
  run(
    `UPDATE otp_codes SET invalidated_at = datetime('now')
      WHERE admin_id = ? AND purpose = ? AND consumed_at IS NULL AND invalidated_at IS NULL`,
    [adminId, purpose]
  )

export const purgeOld = () =>
  run(`DELETE FROM otp_codes WHERE datetime(created_at) < datetime('now', '-1 day')`)
