import { Router } from 'express'

import * as authCtl from '../controllers/auth.js'
import * as productCtl from '../controllers/products.js'
import * as orderCtl from '../controllers/orders.js'
import * as accountCtl from '../controllers/account.js'
import * as contentCtl from '../controllers/content.js'

import { attachSession, requireAdmin, requireCsrf, requireFreshAuth } from '../middleware/auth.js'
import { validateBody, validateQuery, schemas } from '../middleware/validate.js'
import * as limit from '../middleware/rateLimit.js'
import { asyncRoute } from '../utils/http.js'

const r = Router()
const a = asyncRoute

r.get('/health', (_req, res) => res.json({ success: true, status: 'ok' }))

// ------------------------------------------------------------------ public --
r.get('/products', limit.publicLimiter, a(productCtl.listPublic))
r.get('/products/:id', limit.publicLimiter, a(productCtl.getPublic))
r.post('/orders', limit.orderLimiter, validateBody(schemas.createOrder), a(orderCtl.create))
r.get('/orders/track/:code', limit.publicLimiter, a(orderCtl.trackByCode))
r.get('/content/hero', limit.publicLimiter, a(contentCtl.getHeroPublic))

// -------------------------------------------------------------------- auth --
r.post('/auth/login', limit.loginLimiter, validateBody(schemas.login), a(authCtl.login))
r.post('/auth/verify-otp', limit.otpVerifyLimiter, validateBody(schemas.otp), a(authCtl.verifyOtp))

// Everything below needs a session. attachSession runs first so req.admin is
// available; requireAdmin is the gate that actually rejects.
r.use(attachSession)

r.get('/auth/me', a(authCtl.me))
r.post('/auth/logout', requireAdmin, requireCsrf, a(authCtl.logout))

r.post('/auth/reauth', requireAdmin, requireCsrf, limit.otpRequestLimiter,
  validateBody(schemas.reauth), a(authCtl.reauthStart))
r.post('/auth/reauth/verify', requireAdmin, requireCsrf, limit.otpVerifyLimiter,
  validateBody(schemas.otp), a(authCtl.reauthVerify))

// ------------------------------------------------------------------- admin --
const admin = Router()
admin.use(requireAdmin, requireCsrf, limit.adminWriteLimiter)

admin.get('/overview', a(accountCtl.overview))
admin.get('/audit', a(accountCtl.auditTrail))

admin.get('/products', a(productCtl.listAdmin))
admin.post('/products', validateBody(schemas.product), a(productCtl.create))
// Declared before '/products/:id' so the literal path is not captured as an id.
admin.put('/products/order', validateBody(schemas.productOrder), a(productCtl.reorder))
admin.put('/products/:id', validateBody(schemas.product), a(productCtl.update))
admin.delete('/products/:id', a(productCtl.remove))
admin.post('/products/:id/restore', a(productCtl.restore))

admin.get('/orders', validateQuery(schemas.orderQuery), a(orderCtl.list))
admin.get('/orders/:id', a(orderCtl.getOne))
admin.patch('/orders/:id/status', validateBody(schemas.orderStatus), a(orderCtl.setStatus))
admin.patch('/orders/:id/payment', validateBody(schemas.paymentStatus), a(orderCtl.setPaymentStatus))
admin.delete('/orders/:id', a(orderCtl.remove))
admin.post('/orders/:id/restore', a(orderCtl.restore))
// Irreversible, so it needs a recent re-authentication on top of the session.
admin.delete('/orders/:id/purge', requireFreshAuth(10), a(orderCtl.purge))

admin.get('/content/hero', a(contentCtl.getHeroAdmin))
admin.put('/content/hero', validateBody(schemas.hero), a(contentCtl.updateHero))
admin.post('/content/hero/reset', a(contentCtl.resetHero))

admin.get('/account', a(accountCtl.getProfile))
admin.put('/account', validateBody(schemas.profile), a(accountCtl.updateProfile))
admin.put('/account/password', requireFreshAuth(10),
  validateBody(schemas.changePassword), a(accountCtl.changePassword))

r.use('/admin', admin)

export default r
