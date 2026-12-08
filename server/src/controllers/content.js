import * as settings from '../repositories/settings.js'
import * as products from '../repositories/products.js'
import * as audit from '../services/audit.js'
import { CODES, badRequest, ok } from '../utils/http.js'

/** Public: the storefront reads its hero content from here. */
export function getHeroPublic(_req, res) {
  return ok(res, { hero: settings.get('hero') })
}

export function getHeroAdmin(_req, res) {
  return ok(res, {
    hero: settings.get('hero'),
    defaults: settings.DEFAULTS.hero,
    updatedAt: settings.updatedAt('hero'),
    // So the dashboard can offer a product picker for the button target.
    products: products.listAll().map((p) => ({ id: p.id, name: p.name })),
  })
}

export function updateHero(req, res) {
  const body = req.body

  // The CTA must point at a product that exists, or nowhere at all — otherwise
  // the button would lead to a "not found" page.
  if (body.ctaProductId && !products.findById(body.ctaProductId)) {
    throw badRequest('Choose a product that exists for the button link', {
      code: CODES.PRODUCT_NOT_FOUND,
      fields: { ctaProductId: 'That product was not found' },
    })
  }

  const saved = settings.set('hero', body, req.admin.id)
  audit.log({
    action: audit.ACTIONS.CONTENT_UPDATED, req, resource: 'content', resourceId: 'hero',
    detail: { title: saved.title, images: saved.images.length },
  })
  return ok(res, { hero: saved })
}

export function resetHero(req, res) {
  const restored = settings.reset('hero')
  audit.log({
    action: audit.ACTIONS.CONTENT_RESET, req, resource: 'content', resourceId: 'hero',
  })
  return ok(res, { hero: restored })
}
