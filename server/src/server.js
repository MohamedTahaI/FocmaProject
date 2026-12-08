import { assertConfig, env } from './config/env.js'
import { createApp } from './app.js'
import { runMigrations } from './db/migrate.js'
import * as sessions from './services/session.js'
import * as otp from './services/otp.js'
import { count as adminCount } from './repositories/admins.js'

assertConfig()
runMigrations()

if (adminCount() === 0) {
  console.warn('[warn] no admin account exists yet — run:  npm run seed:admin')
}

const app = createApp()

const server = app.listen(env.port, () => {
  console.log(`FOCMA API listening on http://localhost:${env.port}`)
  console.log(`  env       : ${env.nodeEnv}`)
  console.log(`  database  : ${env.databaseUrl}`)
  console.log(`  origins   : ${env.origins.join(', ')}`)
  console.log(`  otp via   : ${env.otp.provider}${env.otp.provider === 'dev' ? '  (development only)' : ''}`)
})

// Periodic housekeeping for expired sessions and stale codes.
const housekeeping = setInterval(() => {
  try { sessions.purgeExpired(); otp.purgeOld() } catch (e) { console.error('[housekeeping]', e.message) }
}, 60 * 60 * 1000)
housekeeping.unref()

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    console.log(`\n${signal} received, shutting down`)
    server.close(() => process.exit(0))
  })
}
