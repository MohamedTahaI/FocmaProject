import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'

import { env } from './config/env.js'
import routes from './routes/index.js'
import { generalLimiter } from './middleware/rateLimit.js'
import { errorHandler, notFoundHandler } from './middleware/error.js'

export function createApp() {
  const app = express()

  // Only honour X-Forwarded-* when we are actually behind a proxy, otherwise a
  // client could spoof its IP and defeat the rate limiters.
  app.set('trust proxy', env.trustProxy ? 1 : false)
  app.disable('x-powered-by')

  app.use(helmet({
    // This is a JSON API: it never renders HTML, so lock scripting off
    // entirely. The storefront is served separately and keeps its own headers.
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'same-site' },
    referrerPolicy: { policy: 'no-referrer' },
    hsts: env.isProd ? { maxAge: 15552000, includeSubDomains: true } : false,
  }))
  app.use(helmet.noSniff())
  app.use(helmet.frameguard({ action: 'deny' }))

  // Explicit allow-list. Never '*', because these endpoints use cookies.
  app.use(cors({
    origin(origin, cb) {
      // Same-origin/tooling requests arrive without an Origin header.
      if (!origin) return cb(null, true)
      if (env.origins.includes(origin)) return cb(null, true)
      return cb(new Error('Origin not allowed by CORS'))
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    maxAge: 600,
  }))

  // Small bodies only — no reason for an admin payload to be large.
  app.use(express.json({ limit: '64kb' }))
  app.use(express.urlencoded({ extended: false, limit: '16kb' }))
  app.use(cookieParser())

  app.use(generalLimiter)

  app.use('/api', routes)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
