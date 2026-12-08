import crypto from 'node:crypto'

// ---------------------------------------------------------------- passwords --
// scrypt from node:crypto — memory-hard, standardised, and available without a
// native build step (which is why it is used here in place of Argon2id).
const SCRYPT = { N: 2 ** 15, r: 8, p: 1, keylen: 64 }

export function hashPassword(plain) {
  const salt = crypto.randomBytes(16)
  const key = crypto.scryptSync(plain, salt, SCRYPT.keylen, {
    N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: 256 * 1024 * 1024,
  })
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64'), key.toString('base64')].join('$')
}

export function verifyPassword(plain, stored) {
  try {
    const [scheme, N, r, p, saltB64, keyB64] = String(stored).split('$')
    if (scheme !== 'scrypt') return false
    const salt = Buffer.from(saltB64, 'base64')
    const expected = Buffer.from(keyB64, 'base64')
    const actual = crypto.scryptSync(plain, salt, expected.length, {
      N: Number(N), r: Number(r), p: Number(p), maxmem: 256 * 1024 * 1024,
    })
    // Constant time: never leak how much of the hash matched.
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

/** Minimum policy for a password that guards the whole shop. */
export function passwordProblems(password) {
  const p = String(password || '')
  const out = []
  if (p.length < 12) out.push('at least 12 characters')
  if (!/[a-z]/.test(p)) out.push('a lowercase letter')
  if (!/[A-Z]/.test(p)) out.push('an uppercase letter')
  if (!/[0-9]/.test(p)) out.push('a number')
  if (!/[^A-Za-z0-9]/.test(p)) out.push('a symbol')
  // Cheap guard against the passwords that actually get used.
  const common = ['password', 'admin', '123456', 'qwerty', 'letmein', 'welcome', 'focma']
  if (common.some((c) => p.toLowerCase().includes(c))) out.push('no common words like "password" or "admin"')
  return out
}

// ------------------------------------------------------------------ tokens --
export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url')
export const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex')

export function safeEqualHex(a, b) {
  const ba = Buffer.from(String(a), 'utf8')
  const bb = Buffer.from(String(b), 'utf8')
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb)
}

// --------------------------------------------------------------------- otp --
/** Cryptographically secure numeric code, zero padded. */
export function generateOtp(length = 6) {
  const max = 10 ** length
  return String(crypto.randomInt(0, max)).padStart(length, '0')
}

// ---------------------------------------------------------------- order id --
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ' // no I, L, O, U

/**
 * ORD-YYYYMMDD-XXXXXX — sortable by eye, but the suffix is 6 random Crockford
 * characters (~1 in 10^9) so order codes cannot be guessed or enumerated.
 */
export function generateOrderCode(date = new Date()) {
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  let suffix = ''
  for (let i = 0; i < 6; i++) suffix += CROCKFORD[crypto.randomInt(0, CROCKFORD.length)]
  return `ORD-${y}${m}${d}-${suffix}`
}
