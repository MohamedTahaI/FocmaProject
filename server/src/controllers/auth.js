import crypto from 'node:crypto'
import { env } from '../config/env.js'
import * as admins from '../repositories/admins.js'
import * as sessions from '../services/session.js'
import * as otp from '../services/otp.js'
import * as audit from '../services/audit.js'
import { sendOtp } from '../services/whatsapp.js'
import { verifyPassword } from '../utils/crypto.js'
import { AppError, CODES, badRequest, ok, unauthorized } from '../utils/http.js'

// A login attempt that has cleared the password but not yet the code. Held in
// memory only, so it dies with the process and never persists a half-login.
const challenges = new Map()
const CHALLENGE_TTL_MS = 10 * 60 * 1000

function newChallenge(adminId, purpose) {
  const id = crypto.randomUUID()
  challenges.set(id, { adminId, purpose, createdAt: Date.now() })
  return id
}

function takeChallenge(id) {
  const c = challenges.get(id)
  if (!c) return null
  if (Date.now() - c.createdAt > CHALLENGE_TTL_MS) {
    challenges.delete(id)
    return null
  }
  return c
}

setInterval(() => {
  const cutoff = Date.now() - CHALLENGE_TTL_MS
  for (const [id, c] of challenges) if (c.createdAt < cutoff) challenges.delete(id)
}, 60_000).unref()

/** Masked hint so the admin knows where the code went, without leaking it. */
const maskPhone = (phone) => {
  const d = String(phone || '').replace(/\D/g, '')
  return d.length < 4 ? '••••' : `•••• •••• ${d.slice(-3)}`
}

// Deliberately identical for "no such account" and "wrong password".
const GENERIC = 'Those credentials are not valid'

/** Step 1 — email + password. Never creates a session on its own. */
export async function login(req, res) {
  const { email, password } = req.body
  const admin = admins.findByEmail(email)

  // Always spend comparable time, so response timing does not reveal whether
  // the account exists.
  const stored = admin?.password_hash || 'scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAA'
  const passwordOk = verifyPassword(password, stored)

  if (!admin || !admin.is_active || !passwordOk) {
    if (admin) {
      admins.registerFailedLogin(admin.id)
      audit.log({ action: audit.ACTIONS.LOGIN_FAILED, req, adminId: admin.id, detail: { email } })
    } else {
      audit.log({ action: audit.ACTIONS.LOGIN_FAILED, req, detail: { email } })
    }
    throw unauthorized(GENERIC, { code: CODES.INVALID_CREDENTIALS })
  }

  const locked = admins.lockRemainingSeconds(admin)
  if (locked > 0) {
    audit.log({ action: audit.ACTIONS.LOGIN_LOCKED, req, adminId: admin.id })
    throw new AppError(429, `Too many attempts. Try again in about ${Math.ceil(locked / 60)} minute(s).`)
  }

  admins.clearFailedLogins(admin.id)

  const code = otp.issue(admin.id, 'login')
  const challenge = newChallenge(admin.id, 'login')

  try {
    await sendOtp(admin.phone, code, req.body.lang)
  } catch (err) {
    // Do not leak provider internals; the code is already unusable to us.
    audit.log({ action: audit.ACTIONS.OTP_SEND_FAILED, req, adminId: admin.id, detail: { reason: err.message } })
    otp.invalidateAll(admin.id, 'login')
    throw new AppError(502, 'Could not send your verification code. Please try again.')
  }

  audit.log({ action: audit.ACTIONS.OTP_REQUESTED, req, adminId: admin.id, detail: { purpose: 'login' } })

  return ok(res, {
    stage: 'otp',
    challenge,
    sentTo: maskPhone(admin.phone),
    expiresInMinutes: env.otp.ttlMinutes,
    // Development convenience only, and only when the dev provider is active.
    ...(env.isProd || env.otp.provider !== 'dev' ? {} : { devHint: 'OTP written to server/data/dev-otp.log' }),
  })
}

/** Step 2 — the code. Only here is a session created. */
export function verifyOtp(req, res) {
  const { challenge, code } = req.body
  const pending = takeChallenge(challenge)
  if (!pending || pending.purpose !== 'login') throw unauthorized('That login attempt has expired. Please start again.', { code: CODES.CODE_EXPIRED })

  const result = otp.verify(pending.adminId, 'login', code)
  if (!result.ok) {
    audit.log({ action: audit.ACTIONS.OTP_FAILED, req, adminId: pending.adminId, detail: { reason: result.reason } })
    if (result.reason === 'too_many_attempts' || result.reason === 'expired' || result.reason === 'no_code') {
      challenges.delete(challenge)
      throw unauthorized('That code is no longer valid. Please start again.', { code: CODES.CODE_EXPIRED })
    }
    throw unauthorized('That code is not correct', { code: CODES.INVALID_CODE })
  }

  challenges.delete(challenge)
  const admin = admins.findById(pending.adminId)
  if (!admin || !admin.is_active) throw unauthorized(GENERIC, { code: CODES.INVALID_CREDENTIALS })

  // Fresh session id after authentication — no fixation.
  const { csrf } = sessions.issue(res, admin, req)
  audit.log({ action: audit.ACTIONS.LOGIN_SUCCESS, req, adminId: admin.id })

  return ok(res, { admin: admins.toApi(admin), csrfToken: csrf })
}

/** Re-authentication for sensitive operations: password, then code. */
export async function reauthStart(req, res) {
  const { password } = req.body
  const admin = admins.findById(req.admin.id)
  if (!admin || !verifyPassword(password, admin.password_hash)) {
    audit.log({ action: audit.ACTIONS.LOGIN_FAILED, req, adminId: req.admin.id, detail: { stage: 'reauth' } })
    throw unauthorized('That password is not correct', { code: CODES.PASSWORD_WRONG })
  }

  const code = otp.issue(admin.id, 'reauth')
  const challenge = newChallenge(admin.id, 'reauth')
  try {
    await sendOtp(admin.phone, code, req.body.lang)
  } catch (err) {
    audit.log({ action: audit.ACTIONS.OTP_SEND_FAILED, req, adminId: admin.id, detail: { reason: err.message } })
    otp.invalidateAll(admin.id, 'reauth')
    throw new AppError(502, 'Could not send your verification code. Please try again.')
  }

  audit.log({ action: audit.ACTIONS.OTP_REQUESTED, req, adminId: admin.id, detail: { purpose: 'reauth' } })
  return ok(res, { stage: 'otp', challenge, sentTo: maskPhone(admin.phone), expiresInMinutes: env.otp.ttlMinutes })
}

export function reauthVerify(req, res) {
  const { challenge, code } = req.body
  const pending = takeChallenge(challenge)
  if (!pending || pending.purpose !== 'reauth' || pending.adminId !== req.admin.id) {
    throw unauthorized('That request has expired. Please try again.', { code: CODES.CODE_EXPIRED })
  }

  const result = otp.verify(pending.adminId, 'reauth', code)
  if (!result.ok) {
    audit.log({ action: audit.ACTIONS.OTP_FAILED, req, detail: { reason: result.reason, purpose: 'reauth' } })
    throw unauthorized('That code is not correct', { code: CODES.INVALID_CODE })
  }

  challenges.delete(challenge)
  sessions.markReauthenticated(req.session.id)
  audit.log({ action: audit.ACTIONS.REAUTH, req })
  return ok(res, { reauthenticated: true })
}

export function me(req, res) {
  if (!req.admin) throw unauthorized('Not authenticated', { code: CODES.UNAUTHORIZED })
  const csrf = sessions.rotateCsrf(res, req.session)
  return ok(res, { admin: req.admin, sessionExpiresAt: req.session.expiresAt, csrfToken: csrf })
}

export function logout(req, res) {
  if (req.session) {
    sessions.revoke(req.session.id)
    audit.log({ action: audit.ACTIONS.LOGOUT, req })
  }
  sessions.clearCookies(res)
  return ok(res, { loggedOut: true })
}
