import { LANGS, useLang } from '../i18n/LanguageContext.jsx'

const LABEL = { en: 'English', ar: 'العربية' }
// Both labels are in the DOM and CSS picks one. The header has to fit beside the
// cart button at 992px, where the full names would push the row over the edge;
// in the mobile drawer and the footer there is room for them. Doing it in CSS
// keeps it free of a JS media query and of any layout shift on resize.
const SHORT = { en: 'EN', ar: 'ع' }

/**
 * Two-state language toggle, rendered as a segmented control.
 *
 * A pair of segments rather than a dropdown: with exactly two languages a
 * dropdown costs an extra tap and hides the alternative. `variant` picks the
 * palette — 'header', 'footer', or 'admin' for the dashboard.
 */
function LanguageSwitcher({ variant = 'header', className = '' }) {
  const { lang, setLang, t } = useLang()

  return (
    <div
      className={`lang-switch lang-switch-${variant} ${className}`.trim()}
      role="group"
      aria-label={t('lang.label')}
    >
      {variant === 'header' && (
        <span className="lang-switch-icon fa-solid fa-globe" aria-hidden="true"></span>
      )}
      <span className="lang-switch-track">
        {LANGS.map((code) => (
          <button
            key={code}
            type="button"
            className={`lang-switch-btn${lang === code ? ' is-active' : ''}`}
            // The label is always in its own language, so a visitor who cannot
            // read the current one can still find the other. aria-label carries
            // the full name whichever label is on screen.
            lang={code}
            title={LABEL[code]}
            aria-label={LABEL[code]}
            aria-pressed={lang === code}
            onClick={() => setLang(code)}
          >
            <span className="lang-switch-short" aria-hidden="true">{SHORT[code]}</span>
            <span className="lang-switch-full" aria-hidden="true">{LABEL[code]}</span>
          </button>
        ))}
      </span>
    </div>
  )
}

export default LanguageSwitcher
