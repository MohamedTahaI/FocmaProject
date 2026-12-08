import crypto from 'node:crypto'
import { env } from '../config/env.js'
import { one, run } from '../db/index.js'
import { randomToken, sha256 } from '../utils/crypto.js'

export const COOKIE_NAME = 'focma_sid'
export const CSRF_COOKIE = 'focma_csrf'
export const CSRF_HEADER = 'x-csrf-token'

const cookieBase = () => ({
  httpOnly: true,
  secure: env.isProd,        // requires https in production
  sameSite: env.isProd ? 'none' : 'lax',
  path: '/',
})

/**
 * Issues a brand-new session. Called only after BOTH factors pass, and it
 * always mints a fresh id — an attacker-supplied cookie can never be upgraded
 * into an authenticated one (session fixation).
 */
export function issue(res, admin, req) {
  const token = randomToken(32)
  const csrf = randomToken(24)
  const id = crypto.randomUUID()

  run(
    `INSERT INTO sessions (id, admin_id, token_hash, csrf_hash, ip, user_agent, expires_at, reauth_at)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now'))`,
    [id, admin.id, sha256(token), sha256(csrf),
      req.ip || null, String(req.get('user-agent') || '').slice(0, 300),
      `+${env.sessionTtlMinutes} minutes`]
  )

  const maxAge = env.sessionTtlMinutes * 60 * 1000
  // The session token is HttpOnly so script cannot read it. The CSRF token is
  // deliberately readable, because the SPA must echo it back in a header.
  res.cookie(COOKIE_NAME, token, { ...cookieBase(), maxAge })
  res.cookie(CSRF_COOKIE, csrf, { ...cookieBase(), httpOnly: false, maxAge })

  return { id, csrf }
}

/** Returns { session, admin } for a live, unexpired, unrevoked session. */
export function resolve(token) {
  if (!token) return null
  const row = one(
    `SELECT s.*, a.id AS a_id, a.email, a.name, a.phone, a.role, a.is_active
       FROM sessions s JOIN admins a ON a.id = s.admin_id
      WHERE s.token_hash = ?
        AND s.revoked_at IS NULL
        AND datetime(s.expires_at) > datetime('now')`,
    [sha256(token)]
  )
  if (!row || !row.is_active) return null
  return {
    session: { id: row.id, csrfHash: row.csrf_hash, reauthAt: row.reauth_at, expiresAt: row.expires_at },
    admin: { id: row.a_id, email: row.email, name: row.name, phone: row.phone, role: row.role },
  }
}

/**
 * Hands the SPA a fresh, usable CSRF token whenever it checks who is signed
 * in (page load, refresh, new tab). The stored hash moves forward each call,
 * so the SPA never has to rely on reading a cookie the browser may not
 * expose to script (e.g. when the API is on another domain).
 */
export function rotateCsrf(res, session) {
  const csrf = randomToken(24)
  run(`UPDATE sessions SET csrf_hash = ? WHERE id = ?`, [sha256(csrf), session.id])
  const maxAge = Math.max(0, new Date(session.expiresAt).getTime() - Date.now())
  res.cookie(CSRF_COOKIE, csrf, { ...cookieBase(), httpOnly: false, maxAge })
  return csrf
}

export const revoke = (id) =>
  run(`UPDATE sessions SET revoked_at = datetime('now') WHERE id = ? AND revoked_at IS NULL`, [id])

/** Used after a password change: every other session is dropped. */
export const revokeAllForAdmin = (adminId, exceptId = null) =>
  run(
    `UPDATE sessions SET revoked_at = datetime('now')
      WHERE admin_id = ? AND revoked_at IS NULL AND id IS NOT ?`,
    [adminId, exceptId]
  )

export const markReauthenticated = (id) =>
  run(`UPDATE sessions SET reauth_at = datetime('now') WHERE id = ?`, [id])

/**
 * Sensitive operations require a recent re-authentication, not merely a valid
 * session left open on a shared machine.
 */
export function reauthFresh(session, withinMinutes = 10) {
  if (!session?.reauthAt) return false
  const r = one(`SELECT CAST((julianday('now') - julianday(?)) * 1440 AS REAL) AS m`, [session.reauthAt])
  return (r?.m ?? 1e9) <= withinMinutes
}

export function clearCookies(res) {
  res.clearCookie(COOKIE_NAME, cookieBase())
  res.clearCookie(CSRF_COOKIE, { ...cookieBase(), httpOnly: false })
}

/** Housekeeping so the table does not grow without bound. */
export const purgeExpired = () =>
  run(`DELETE FROM sessions WHERE datetime(expires_at) < datetime('now', '-7 days')`)
