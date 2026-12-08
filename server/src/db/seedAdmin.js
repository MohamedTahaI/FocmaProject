/**
 * Creates (or updates) the single admin account from environment variables.
 * There is deliberately no public registration endpoint — the only way an admin
 * comes into existence is by running this script with server-side config.
 *
 *   npm run seed:admin
 */
import { env, assertConfig } from '../config/env.js'
import { runMigrations } from './migrate.js'
import * as admins from '../repositories/admins.js'
import { passwordProblems } from '../utils/crypto.js'

assertConfig()
runMigrations()

const { email, name, phone, password } = env.admin
const missing = []
if (!email) missing.push('ADMIN_EMAIL')
if (!password) missing.push('ADMIN_PASSWORD')
if (!phone) missing.push('ADMIN_PHONE (the WhatsApp number that receives the login code)')

if (missing.length) {
  console.error('Cannot seed the admin account. Missing in .env:\n  - ' + missing.join('\n  - '))
  process.exit(1)
}

const problems = passwordProblems(password)
if (problems.length) {
  console.error('ADMIN_PASSWORD is too weak. It needs: ' + problems.join(', '))
  process.exit(1)
}

const existing = admins.findByEmail(email)
if (existing) {
  admins.setProfile(existing.id, { name, phone })
  admins.setPassword(existing.id, password)
  admins.clearFailedLogins(existing.id)
  console.log(`Updated existing admin: ${email}`)
} else {
  const created = admins.create({ email, name, phone, password })
  console.log(`Created admin: ${created.email} (id ${created.id})`)
}

console.log('\nRemove ADMIN_PASSWORD from .env now — it is no longer needed.')
console.log('The password is stored only as a scrypt hash.')
