import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import en from './en.js'
import ar from './ar.js'
import { formatDate, formatDateTime, formatNumber, formatPrice, localized } from './format.js'

const BUNDLES = { en, ar }
export const LANGS = ['en', 'ar']
const STORAGE_KEY = 'focma_lang'

const LanguageContext = createContext(null)

const readStored = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (LANGS.includes(saved)) return saved
  } catch { /* private mode, or storage disabled */ }
  return null
}

/** Follow the browser only when the visitor has never chosen. */
const detect = () => {
  const stored = readStored()
  if (stored) return stored
  const preferred = typeof navigator === 'undefined' ? '' : (navigator.language || '')
  return preferred.toLowerCase().startsWith('ar') ? 'ar' : 'en'
}

/** Walks a dotted path: pick(en, 'nav.shop'). */
const pick = (bundle, path) => path.split('.').reduce((node, key) => (node == null ? undefined : node[key]), bundle)

const fill = (template, vars) =>
  String(template).replace(/\{(\w+)\}/g, (whole, key) =>
    (vars && vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : whole))

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(detect)
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  // The <html> element carries the language and direction, which is what
  // assistive tech reads and what the [dir="rtl"] CSS hangs off.
  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('lang', lang)
    root.setAttribute('dir', dir)
    // A class as well, because a few vendor rules are easier to target that way.
    root.classList.toggle('is-rtl', dir === 'rtl')
    document.body?.classList.toggle('is-rtl', dir === 'rtl')

    const title = pick(BUNDLES[lang], 'meta.title')
    if (title) document.title = title
    const description = document.querySelector('meta[name="description"]')
    if (description) description.setAttribute('content', pick(BUNDLES[lang], 'meta.description') || '')
  }, [lang, dir])

  const setLang = useCallback((next) => {
    if (!LANGS.includes(next)) return
    setLangState(next)
    try { localStorage.setItem(STORAGE_KEY, next) } catch { /* nothing we can do */ }
  }, [])

  /**
   * t('nav.shop') / t('shop.productCount', { count: 3 })
   *
   * Falls back to English, then to the key itself — a missing Arabic string
   * shows readable English rather than "shop.productCount".
   */
  const t = useCallback((key, vars) => {
    const value = pick(BUNDLES[lang], key)
    const resolved = value === undefined ? pick(BUNDLES.en, key) : value
    if (resolved === undefined) {
      if (import.meta.env.DEV) console.warn('[i18n] missing key:', key)
      return key
    }
    return typeof resolved === 'string' ? fill(resolved, vars) : resolved
  }, [lang])

  /** Simple plural helper: t/tn share the same key plus a `Plural` variant. */
  const tn = useCallback((key, count, vars) =>
    t(count === 1 ? key : `${key}Plural`, { count, ...vars }), [t])

  const value = useMemo(() => ({
    lang,
    dir,
    isRtl: dir === 'rtl',
    setLang,
    t,
    tn,
    price: (n) => formatPrice(n, lang, { en: pick(en, 'common.currency'), ar: pick(ar, 'common.currency') }),
    num: (n) => formatNumber(n, lang),
    date: (v) => formatDate(v, lang),
    dateTime: (v) => formatDateTime(v, lang),
    localized: (record, field) => localized(record, field, lang),
    /**
     * Turns an ApiError into a sentence in the current language.
     *
     * The backend sends a stable code (PRODUCT_NOT_FOUND, INVALID_CODE, …)
     * alongside its English message. The code is what gets translated; the
     * server sentence is only a fallback for a code with no entry yet, so a
     * new backend error degrades to English rather than to nothing.
     */
    apiError: (err) => {
      if (!err) return pick(BUNDLES[lang], 'errors.SERVER_ERROR')
      const byCode = err.code && pick(BUNDLES[lang], `errors.${err.code}`)
      if (byCode) return byCode
      if (err.status === 0) return pick(BUNDLES[lang], 'errors.NETWORK')
      return err.message || pick(BUNDLES[lang], 'errors.SERVER_ERROR')
    },
    /**
     * A product badge, which is catalogue content. A product can carry its
     * own badgeAr; failing that, the short recurring badges have a known
     * translation so an entry written before Arabic existed does not leave an
     * English chip on the Arabic site.
     */
    badge: (record) => {
      const own = localized(record, 'badge', lang)
      if (lang !== 'ar') return own
      if (record?.badgeAr) return record.badgeAr
      return pick(BUNDLES.ar.badges, own) || own
    },
  }), [lang, dir, setLang, t, tn])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLang() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLang must be used inside a LanguageProvider')
  return ctx
}

/** The language chosen right now, for code that runs outside React. */
export const currentLang = () => readStored() || detect()
