import { Link, useLocation } from 'react-router-dom'

const navItems = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/about', label: 'About us' },
  { to: '/services', label: 'Services' },
  { to: '/blog', label: 'Blog' },
  { to: '/contact', label: 'Contact us' },
]

function Header() {
  const { pathname } = useLocation()
  // Placeholder for now — will come from real cart state once the add-to-cart flow is built.
  const cartCount = 0

  const closeOffcanvas = () => {
    const el = document.getElementById('navbarsFurni')
    const instance = el && window.bootstrap?.Offcanvas?.getInstance(el)
    instance?.hide()
  }

  return (
    <>
    <nav className="custom-navbar navbar navbar navbar-expand-lg navbar-dark bg-dark" aria-label="FOCMA navigation bar">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center" to="/">
          <img src="/images/logo.png" alt="FOCMA" className="navbar-brand-logo me-2" />
          <span className="brand-text">FOCMA</span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="offcanvas"
          data-bs-target="#navbarsFurni"
          aria-controls="navbarsFurni"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="offcanvas offcanvas-end" tabIndex="-1" id="navbarsFurni" aria-labelledby="navbarsFurniLabel">
          <div className="offcanvas-header">
            <span className="offcanvas-title" id="navbarsFurniLabel">Menu</span>
            <button type="button" className="btn-close btn-close-white" data-bs-dismiss="offcanvas" aria-label="Close"></button>
          </div>
          <div className="offcanvas-body">
            <ul className="custom-navbar-nav navbar-nav ms-lg-auto mb-2 mb-lg-0">
              {navItems.map((item) => (
                <li key={item.to} className={pathname === item.to ? 'active' : ''}>
                  <Link className="nav-link" to={item.to}>{item.label}</Link>
                </li>
              ))}
            </ul>

            <ul className="custom-navbar-cta navbar-nav mb-2 mb-lg-0 ms-lg-5">
              <li>
                <Link className="nav-shop-btn" to="/cart">
                  <span className="nav-shop-btn-icon">
                    <img src="/images/cart.svg" alt="" />
                    <span className="cart-badge">{cartCount}</span>
                  </span>
                  <span>Cart</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </nav>

    <Link className="cart-fab" to="/cart" aria-label="Cart">
      <img src="/images/cart.svg" alt="" />
      <span className="cart-badge">{cartCount}</span>
    </Link>
    </>
  )
}

export default Header
