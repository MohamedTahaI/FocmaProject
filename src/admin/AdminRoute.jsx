import { useEffect } from 'react'
import { AdminAuthProvider, useAdminAuth } from './AdminAuthContext.jsx'
import AdminLogin from './AdminLogin.jsx'
import AdminDashboard from './AdminDashboard.jsx'

/**
 * Renders the login screen or the dashboard depending on what the SERVER says
 * about the current session.
 *
 * This gate is convenience only. Hiding the dashboard in the browser is not
 * security — every admin endpoint independently verifies the session, so a
 * hand-crafted request without one is rejected regardless of what the UI shows.
 */
function AdminGate() {
  const { status } = useAdminAuth()

  if (status === 'checking') {
    return (
      <div className="admin-auth">
        <div className="admin-auth-card admin-auth-card-plain">
          <p className="admin-note">Checking your session…</p>
        </div>
      </div>
    )
  }

  return status === 'signedIn' ? <AdminDashboard /> : <AdminLogin />
}

/**
 * Loads the dashboard stylesheet on demand, so storefront visitors never
 * download it and it cannot affect the public pages.
 */
function useAdminStylesheet() {
  useEffect(() => {
    const ID = 'focma-admin-css'
    if (document.getElementById(ID)) return undefined
    const link = document.createElement('link')
    link.id = ID
    link.rel = 'stylesheet'
    // Document-relative, matching how every other asset is referenced. The
    // build id defeats browser caching, which had served an old admin.css
    // against new markup (two chevrons on one dropdown, for one).
    // Guarded because a dev server started before this define existed would
    // otherwise throw a ReferenceError here until it is restarted.
    const version = typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : 'dev'
    link.href = `vendor/css/admin.css?v=${version}`
    document.head.appendChild(link)

    // The storefront reserves 88px at the top of <body> for its fixed header.
    // The dashboard has no such header, so that class removes the gap — and
    // removing it again on unmount restores the storefront's own spacing.
    document.body.classList.add('is-admin')

    return () => {
      link.remove()
      document.body.classList.remove('is-admin')
    }
  }, [])
}

function AdminRoute() {
  useAdminStylesheet()
  return (
    <AdminAuthProvider>
      <AdminGate />
    </AdminAuthProvider>
  )
}

export default AdminRoute
