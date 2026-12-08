import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useFavorites } from '../context/FavoritesContext'
import { useLang } from '../i18n/LanguageContext.jsx'
import LanguageSwitcher from './LanguageSwitcher.jsx'

// Labels are translation keys, resolved at render time so switching language
// updates the nav without a reload.
const navItems = [
  { to: '/', key: 'nav.home' },
  { to: '/shop', key: 'nav.shop' },
  { to: '/about', key: 'nav.about' },
  { to: '/services', key: 'nav.services' },
  { to: '/contact', key: 'nav.contact' },
]

const SCROLL_THRESHOLD = 24

function Header() {
  const { pathname } = useLocation()
  const { count: cartCount } = useCart()
  const { count: favCount } = useFavorites()
  const { t, num, isRtl } = useLang()
  const [scrolled, setScrolled] = useState(false)

  const closeOffcanvas = () => {
    const el = document.getElementById('navbarsFurni')
    const instance = el && window.bootstrap?.Offcanvas?.getInstance(el)
    instance?.hide()
  }

  // Drives the solid -> translucent/blurred header transition.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLL_THRESHOLD)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
    <nav
      className={`custom-navbar navbar navbar navbar-expand-lg navbar-dark bg-dark${scrolled ? ' is-scrolled' : ''}`}
      aria-label={t('nav.menu')}
    >
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center" to="/">
          <img src="images/logo.png" alt="FOCMA" className="navbar-brand-logo me-2" />
          <span className="brand-text">FOCMA</span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="offcanvas"
          data-bs-target="#navbarsFurni"
          aria-controls="navbarsFurni"
          aria-label={t('nav.openMenu')}
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        {/* The drawer opens from the side the language reads towards. */}
        <div
          className={`offcanvas ${isRtl ? 'offcanvas-start' : 'offcanvas-end'}`}
          tabIndex="-1"
          id="navbarsFurni"
          aria-labelledby="navbarsFurniLabel"
        >
          <div className="offcanvas-header">
            <span className="offcanvas-title" id="navbarsFurniLabel">{t('nav.menu')}</span>
            <button type="button" className="btn-close btn-close-white" data-bs-dismiss="offcanvas" aria-label={t('common.close')}></button>
          </div>
          <div className="offcanvas-body">
            <ul className="custom-navbar-nav navbar-nav ms-lg-auto mb-2 mb-lg-0">
              {navItems.map((item) => (
                <li key={item.to} className={pathname === item.to ? 'active' : ''}>
                  <Link className="nav-link" to={item.to} onClick={closeOffcanvas}>{t(item.key)}</Link>
                </li>
              ))}
            </ul>

            <ul className="custom-navbar-cta navbar-nav mb-2 mb-lg-0 ms-lg-5">
              <li>
                <Link className="nav-fav-btn" to="/favorites" onClick={closeOffcanvas} aria-label={t('nav.favorites')}>
                  <span className="nav-fav-btn-icon">
                    <span className="fa-solid fa-heart" aria-hidden="true"></span>
                    {favCount > 0 && <span className="fav-badge">{num(favCount)}</span>}
                  </span>
                  <span className="nav-fav-btn-label">{t('nav.favorites')}</span>
                </Link>
              </li>
              <li>
                <Link className="nav-shop-btn" to="/cart" onClick={closeOffcanvas}>
                  <span className="nav-shop-btn-icon">
                    <img src="images/cart.svg" alt="" />
                    <span className="cart-badge">{num(cartCount)}</span>
                  </span>
                  <span>{t('nav.cart')}</span>
                </Link>
              </li>
              <li className="custom-navbar-lang">
                <LanguageSwitcher variant="header" />
              </li>
            </ul>
          </div>
        </div>
      </div>
    </nav>

    <Link className="cart-fab" to="/cart" aria-label={t('nav.cart')}>
      <img src="images/cart.svg" alt="" />
      <span className="cart-badge">{num(cartCount)}</span>
    </Link>
    </>
  )
}

export default Header
