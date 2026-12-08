/**
 * One place for every locale-dependent number, price and date.
 *
 * Deliberate choices, per the localisation brief:
 *
 * - Prices and counts use Western digits in both languages. Arabic-Indic
 *   numerals read well in prose but make prices harder to compare against a
 *   receipt or a WhatsApp message, and Egyptian shops write prices in Western
 *   digits. Only the currency word and the separator style change.
 * - Order codes, phone numbers, emails and URLs are never reformatted — they
 *   are identifiers, and mangling them makes them impossible to quote back.
 * - Dates are formatted for display only. The API keeps sending, and the
 *   database keeps storing, machine-readable timestamps, so sorting and
 *   filtering are unaffected.
 */

const LOCALE = { en: 'en-EG', ar: 'ar-EG' }

// ar-EG would otherwise render Arabic-Indic digits.
const numberOptions = { numberingSystem: 'latn' }

export const formatNumber = (value, lang = 'en') => {
  const n = Number(value)
  if (!Number.isFinite(n)) return ''
  return new Intl.NumberFormat(LOCALE[lang] || LOCALE.en, numberOptions).format(n)
}

/**
 * Money, with the currency word on the side the language reads from:
 * "EGP 1,250" / "1,250 جنيه".
 */
export const formatPrice = (value, lang = 'en', currency = { en: 'EGP', ar: 'جنيه' }) => {
  const amount = formatNumber(value, lang)
  if (amount === '') return ''
  return lang === 'ar' ? `${amount} ${currency.ar}` : `${currency.en} ${amount}`
}

/**
 * A timestamp for the customer or the admin to read.
 *
 * `value` is whatever the API returned ('2026-08-23 23:20:31' or an ISO
 * string). SQLite's space-separated form is not valid ISO, so the space is
 * replaced before parsing; an unparseable value is passed through untouched
 * rather than shown as "Invalid Date".
 */
export const formatDateTime = (value, lang = 'en', options) => {
  if (!value) return ''
  const iso = String(value).includes('T') ? String(value) : String(value).replace(' ', 'T')
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return String(value)

  return new Intl.DateTimeFormat(LOCALE[lang] || LOCALE.en, {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
    numberingSystem: 'latn',
    ...options,
  }).format(date)
}

export const formatDate = (value, lang = 'en') =>
  formatDateTime(value, lang, { hour: undefined, minute: undefined })

/**
 * Picks the field for the current language from a record that carries both,
 * e.g. { name, nameAr }. Falls back to the base value when the Arabic one is
 * empty, so a product with no Arabic name still shows its name.
 */
export const localized = (record, field, lang) => {
  if (!record) return ''
  if (lang === 'ar') {
    const arabic = record[`${field}Ar`]
    if (Array.isArray(arabic) ? arabic.length > 0 : arabic) return arabic
  }
  return record[field]
}
