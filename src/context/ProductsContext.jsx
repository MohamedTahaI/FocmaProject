import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { API_BASE, isApiConfigured } from '../admin/api.js'

const ProductsContext = createContext(null)

// products.json is fetched at runtime rather than bundled, so the catalogue can
// be edited straight on the server (File Manager -> products.json) and picked up
// on the next page load with no rebuild.
//
// import.meta.env.BASE_URL keeps this working from the domain root, a subfolder
// and file:// alike — the same reason the asset paths are document-relative.
const SOURCE = `${import.meta.env.BASE_URL}products.json`

const CURRENCY_FALLBACK = 'EGP'

const text = (value) => (value === null || value === undefined ? '' : String(value).trim())
const list = (value) => (Array.isArray(value) ? value.filter(Boolean).map(String) : [])

/**
 * Normalises one raw entry into the shape the components expect, so a missing
 * or misspelled optional field can never crash the site.
 *
 * Every translatable field is carried in both languages: `title`/`titleAr`,
 * `description`/`descriptionAr` and so on. Components read them through
 * `localized()`, which falls back to the base field when the Arabic one is
 * empty — so a product with no Arabic copy still renders on the Arabic site.
 *
 * Prices stay numeric here. Formatting them depends on the chosen language, so
 * it belongs in the component that renders them, not in this cache.
 */
function normalise(raw, currency) {
  const images = Array.isArray(raw.images) ? raw.images.filter((i) => typeof i === 'string' && i.trim()) : []
  const priceNumber = Number(raw.price)
  const oldNumber = Number(raw.oldPrice)
  const price = Number.isFinite(priceNumber) ? priceNumber : 0
  return {
    id: text(raw.id),
    title: text(raw.name ?? raw.title),
    titleAr: text(raw.nameAr ?? raw.titleAr),
    subtitle: text(raw.subtitle),
    subtitleAr: text(raw.subtitleAr),
    priceNumber: price,
    currency,
    // Only treat it as a discount when it is actually higher than the price.
    oldPriceNumber: Number.isFinite(oldNumber) && oldNumber > price ? oldNumber : null,
    badge: text(raw.badge),
    badgeAr: text(raw.badgeAr),
    description: text(raw.description),
    descriptionAr: text(raw.descriptionAr),
    details: list(raw.details),
    detailsAr: list(raw.detailsAr),
    images,
    featured: raw.featured === true,
  }
}

export function ProductsProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', products: [], error: null })

  useEffect(() => {
    let alive = true

    // Prefer the API when one is configured — that is the live catalogue the
    // dashboard edits. Fall back to products.json so a purely static deployment
    // (no backend) still shows the shop rather than an empty page.
    const fromApi = () => fetch(`${API_BASE}/products`, { credentials: 'omit' })
      .then((r) => {
        if (!r.ok) throw new Error(`API returned ${r.status}`)
        return r.json()
      })
      .then((d) => ({ currency: d.currency, products: d.products, origin: 'api' }))

    const fromFile = () => fetch(`${SOURCE}?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error(`products.json returned ${r.status}`)
        return r.json()
      })
      .then((d) => ({ ...d, origin: 'file' }))

    const load = isApiConfigured()
      ? fromApi().catch(fromFile)
      : fromFile()

    load
      .then((data) => {
        if (!alive) return
        const currency = data.currency || CURRENCY_FALLBACK
        const rows = Array.isArray(data.products) ? data.products : []
        const products = rows
          // A product with no id or no image cannot be rendered or linked.
          .filter((p) => p && p.id && p.inStock !== false)
          .map((p) => normalise(p, currency))
          .filter((p) => p.id && p.images.length > 0)
        setState({ status: 'ready', products, error: null, origin: data.origin })
      })
      .catch((err) => {
        if (!alive) return
        setState({ status: 'error', products: [], error: err.message })
      })
    return () => { alive = false }
  }, [])

  const value = useMemo(() => ({
    ...state,
    // Home falls back to the first few products when nothing is flagged featured.
    featured: state.products.filter((p) => p.featured),
    getProductById: (id) => state.products.find((p) => p.id === id),
  }), [state])

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>
}

export function useProducts() {
  const ctx = useContext(ProductsContext)
  if (!ctx) throw new Error('useProducts must be used inside a ProductsProvider')
  return ctx
}
