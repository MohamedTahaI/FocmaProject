import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
export const ROOT = path.resolve(HERE, '..', '..')

const bool = (v) => v === 'true' || v === '1'
const int = (v, fallback) => {
  const n = Number.parseInt(v ?? '', 10)
  return Number.isFinite(n) ? n : fallback
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  get isProd() { return this.nodeEnv === 'production' },
  port: int(process.env.PORT, 4000),

  databaseUrl: path.resolve(ROOT, process.env.DATABASE_URL || './data/focma.db'),

  // Explicit origin list — never a wildcard, because the admin API uses cookies.
  origins: (process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',').map((s) => s.trim()).filter(Boolean),

  sessionSecret: process.env.SESSION_SECRET || '',
  sessionTtlMinutes: int(process.env.SESSION_TTL_MINUTES, 60),

  admin: {
    email: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
    name: process.env.ADMIN_NAME || 'FOCMA Admin',
    phone: (process.env.ADMIN_PHONE || '').trim(),
    password: process.env.ADMIN_PASSWORD || '',
  },

  otp: {
    provider: (process.env.OTP_PROVIDER || 'dev').toLowerCase(),
    ttlMinutes: int(process.env.OTP_TTL_MINUTES, 5),
    maxAttempts: int(process.env.OTP_MAX_ATTEMPTS, 5),
    length: 6,
  },

  whatsapp: {
    apiKey: process.env.WHATSAPP_API_KEY || '',
    phoneId: process.env.WHATSAPP_PHONE_ID || '',
    template: process.env.WHATSAPP_TEMPLATE || 'focma_admin_otp',
  },

  trustProxy: bool(process.env.TRUST_PROXY),
}

/**
 * Fails fast on a misconfigured deployment rather than starting up insecure.
 * Called from server.js before the port is bound.
 */
export function assertConfig() {
  const problems = []

  if (!env.sessionSecret || env.sessionSecret.length < 32) {
    problems.push('SESSION_SECRET must be set to at least 32 characters')
  }
  if (!env.origins.length) problems.push('FRONTEND_URL must list at least one origin')

  if (env.isProd) {
    // The development OTP provider writes codes to a local file. That must
    // never be how production authenticates.
    if (env.otp.provider === 'dev') {
      problems.push('OTP_PROVIDER=dev is refused when NODE_ENV=production — configure a real provider')
    }
    if (env.otp.provider === 'cloud' && (!env.whatsapp.apiKey || !env.whatsapp.phoneId)) {
      problems.push('OTP_PROVIDER=cloud requires WHATSAPP_API_KEY and WHATSAPP_PHONE_ID')
    }
    if (env.origins.some((o) => o.startsWith('http://') && !o.includes('localhost'))) {
      problems.push('FRONTEND_URL must use https in production')
    }
  }

  if (problems.length) {
    throw new Error('Invalid configuration:\n  - ' + problems.join('\n  - '))
  }
}
