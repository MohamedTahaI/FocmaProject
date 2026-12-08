import { useState } from 'react'
import { useAdminAuth } from './AdminAuthContext.jsx'
import { useLang } from '../i18n/LanguageContext.jsx'
import LanguageSwitcher from '../components/LanguageSwitcher.jsx'
import OverviewPanel from './panels/OverviewPanel.jsx'
import ProductsPanel from './panels/ProductsPanel.jsx'
import HeroPanel from './panels/HeroPanel.jsx'
import OrdersPanel from './panels/OrdersPanel.jsx'
import AccountPanel from './panels/AccountPanel.jsx'
import SecurityPanel from './panels/SecurityPanel.jsx'

// The key doubles as the translation key under dashboard.nav.
const SECTIONS = [
  { key: 'overview', icon: 'fa-gauge-high', Panel: OverviewPanel },
  { key: 'products', icon: 'fa-box', Panel: ProductsPanel },
  { key: 'hero', icon: 'fa-image', Panel: HeroPanel },
  { key: 'orders', icon: 'fa-receipt', Panel: OrdersPanel },
  { key: 'account', icon: 'fa-user', Panel: AccountPanel },
  { key: 'security', icon: 'fa-shield', Panel: SecurityPanel },
]

function AdminDashboard() {
  const { admin, logout } = useAdminAuth()
  const { t } = useLang()
  const [active, setActive] = useState('overview')
  const [navOpen, setNavOpen] = useState(false)

  const current = SECTIONS.find((s) => s.key === active) || SECTIONS[0]
  const Panel = current.Panel

  const go = (key) => { setActive(key); setNavOpen(false) }

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar${navOpen ? ' is-open' : ''}`}>
        <div className="admin-sidebar-brand">
          <img src="images/logo.png" alt="" />
          <div>
            <strong>FOCMA</strong>
            <small>{t('dashboard.title')}</small>
          </div>
        </div>

        <nav className="admin-nav">
          {SECTIONS.map((s) => (
            <button key={s.key} type="button"
              className={`admin-nav-item${active === s.key ? ' is-active' : ''}`}
              onClick={() => go(s.key)}>
              <span className={`fa-solid ${s.icon}`} aria-hidden="true"></span>
              {t(`dashboard.nav.${s.key}`)}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-foot">
          <LanguageSwitcher variant="admin" className="admin-sidebar-lang" />
          <div className="admin-who">
            <span className="admin-who-name">{admin?.name}</span>
            {/* An email address reads left to right in any language. */}
            <span className="admin-who-email" dir="ltr">{admin?.email}</span>
          </div>
          <button className="admin-btn admin-btn-ghost admin-btn-block" type="button" onClick={logout}>
            {/* Font Awesome 6.0.0-beta3 has no left-from-bracket variant, so the
                same glyph is mirrored in CSS for RTL. */}
            <span className="fa-solid fa-arrow-right-from-bracket admin-mirror-rtl" aria-hidden="true"></span>{' '}
            {t('auth.logout')}
          </button>
        </div>
      </aside>

      {navOpen && <div className="admin-scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />}

      <main className="admin-main">
        <header className="admin-topbar">
          <button className="admin-burger" type="button" onClick={() => setNavOpen((v) => !v)} aria-label={t('nav.menu')}>
            <span className="fa-solid fa-bars" aria-hidden="true"></span>
          </button>
          <h1>{t(`dashboard.nav.${current.key}`)}</h1>
          <a className="admin-topbar-link" href="#/" target="_blank" rel="noreferrer">
            {t('dashboard.viewStore')} <span className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></span>
          </a>
        </header>

        <div className="admin-content">
          <Panel />
        </div>
      </main>
    </div>
  )
}

export default AdminDashboard
