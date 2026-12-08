import rateLimit from 'express-rate-limit'

const base = {
  standardHeaders: true,
  legacyHeaders: false,
  // One generic shape for every throttle response.
  handler: (_req, res) => res.status(429).json({ success: false, code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' }),
}

/** Broad ceiling for the whole API. */
export const generalLimiter = rateLimit({ ...base, windowMs: 60_000, limit: 300 })

/** Public catalogue is cheap but should still not be hammered. */
export const publicLimiter = rateLimit({ ...base, windowMs: 60_000, limit: 120 })

/** Password submission: tight, per IP. */
export const loginLimiter = rateLimit({ ...base, windowMs: 10 * 60_000, limit: 10 })

/** Requesting a code — the expensive, abusable side of MFA. */
export const otpRequestLimiter = rateLimit({ ...base, windowMs: 10 * 60_000, limit: 5 })

/** Guessing a code. */
export const otpVerifyLimiter = rateLimit({ ...base, windowMs: 10 * 60_000, limit: 10 })

/** Authenticated admin mutations. */
export const adminWriteLimiter = rateLimit({ ...base, windowMs: 60_000, limit: 60 })

/** Customers placing orders. */
export const orderLimiter = rateLimit({ ...base, windowMs: 60 * 60_000, limit: 20 })
