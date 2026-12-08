import { useEffect, useMemo, useRef, useState } from 'react'
import { useLang } from '../i18n/LanguageContext.jsx'

/**
 * Month-grid date picker matching the dashboard's own styling.
 *
 * The native <input type="date"> popup cannot be styled — its calendar is drawn
 * by the browser — so it is replaced with a readonly text field plus this panel.
 * Values stay in ISO (YYYY-MM-DD) so the API contract is unchanged.
 */

// Day and month names come from Intl rather than a hand-written list, so they
// are correct in both languages without a translation table to keep in step.
const LOCALE = { en: 'en-GB', ar: 'ar-EG' }

const dayNames = (lang) => {
  const fmt = new Intl.DateTimeFormat(LOCALE[lang] || LOCALE.en, { weekday: 'short' })
  // 2024-01-07 was a Sunday, which is where the grid starts.
  return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 7 + i)))
}

const monthName = (lang, year, month) =>
  new Intl.DateTimeFormat(LOCALE[lang] || LOCALE.en, { month: 'long', numberingSystem: 'latn' })
    .format(new Date(year, month, 1))

const pad = (n) => String(n).padStart(2, '0')
const toIso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`

const parseIso = (value) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''))
  if (!m) return null
  const y = Number(m[1]); const mo = Number(m[2]) - 1; const d = Number(m[3])
  const date = new Date(y, mo, d)
  // Guards against 2026-02-31 style input.
  return date.getFullYear() === y && date.getMonth() === mo && date.getDate() === d
    ? { y, m: mo, d } : null
}

/**
 * Shown in the field: the day, the month name and the year, in the reader's
 * language. Western digits in both, so a date is easy to compare against the
 * ISO value the API stores.
 */
const forDisplay = (iso, lang) => {
  const p = parseIso(iso)
  if (!p) return ''
  return new Intl.DateTimeFormat(LOCALE[lang] || LOCALE.en, {
    day: '2-digit', month: 'short', year: 'numeric', numberingSystem: 'latn',
  }).format(new Date(p.y, p.m, p.d))
}

function DatePicker({ value, onChange, id, placeholder }) {
  const { t, lang, num } = useLang()
  const DAYS = useMemo(() => dayNames(lang), [lang])
  const [open, setOpen] = useState(false)
  const selected = parseIso(value)
  const today = new Date()
  const [view, setView] = useState(() => ({
    y: selected ? selected.y : today.getFullYear(),
    m: selected ? selected.m : today.getMonth(),
  }))
  const wrapRef = useRef(null)

  // Re-centre on the selected month whenever the field is opened.
  useEffect(() => {
    if (!open) return
    const p = parseIso(value)
    if (p) setView({ y: p.y, m: p.m })
  }, [open, value])

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const cells = useMemo(() => {
    const first = new Date(view.y, view.m, 1).getDay()
    const length = new Date(view.y, view.m + 1, 0).getDate()
    const out = []
    for (let i = 0; i < first; i++) out.push(null)
    for (let d = 1; d <= length; d++) out.push(d)
    return out
  }, [view])

  const step = (delta) => setView((v) => {
    const m = v.m + delta
    if (m < 0) return { y: v.y - 1, m: 11 }
    if (m > 11) return { y: v.y + 1, m: 0 }
    return { y: v.y, m }
  })

  const pick = (d) => {
    onChange(toIso(view.y, view.m, d))
    setOpen(false)
  }

  const isToday = (d) => today.getFullYear() === view.y && today.getMonth() === view.m && today.getDate() === d
  const isSelected = (d) => selected && selected.y === view.y && selected.m === view.m && selected.d === d

  return (
    <div className="admin-datepicker" ref={wrapRef}>
      <button
        type="button"
        id={id}
        className={`admin-datepicker-field${open ? ' is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className={value ? '' : 'is-placeholder'}>{forDisplay(value, lang) || placeholder || t('datepicker.anyDate')}</span>
        <span className="fa-solid fa-calendar-days" aria-hidden="true"></span>
      </button>

      {open && (
        <div className="admin-datepicker-panel" role="dialog" aria-label={t('datepicker.chooseDate')}>
          {/* The head keeps its physical order: the calendar grid below it runs
              left to right in both languages, so "previous" stays on the left. */}
          <div className="admin-datepicker-head" dir="ltr">
            <button type="button" onClick={() => step(-1)} aria-label={t('datepicker.previousMonth')}>
              <span className="fa-solid fa-chevron-left" aria-hidden="true"></span>
            </button>
            <strong>{monthName(lang, view.y, view.m)} {view.y}</strong>
            <button type="button" onClick={() => step(1)} aria-label={t('datepicker.nextMonth')}>
              <span className="fa-solid fa-chevron-right" aria-hidden="true"></span>
            </button>
          </div>

          <div className="admin-datepicker-grid">
            {DAYS.map((d) => <span className="admin-datepicker-dow" key={d}>{d}</span>)}
            {cells.map((d, i) => d === null
              ? <span key={`pad-${i}`} />
              : (
                <button
                  key={d}
                  type="button"
                  className={`admin-datepicker-day${isSelected(d) ? ' is-selected' : ''}${isToday(d) ? ' is-today' : ''}`}
                  onClick={() => pick(d)}
                >
                  {num(d)}
                </button>
              ))}
          </div>

          <div className="admin-datepicker-foot">
            <button type="button" onClick={() => { onChange(''); setOpen(false) }}>{t('datepicker.clear')}</button>
            <button type="button" onClick={() => {
              const n = new Date()
              onChange(toIso(n.getFullYear(), n.getMonth(), n.getDate()))
              setOpen(false)
            }}>{t('datepicker.today')}</button>
          </div>
        </div>
      )}
    </div>
  )
}

export default DatePicker
