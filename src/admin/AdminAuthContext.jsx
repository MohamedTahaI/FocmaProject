import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { adminApi, setCsrfToken } from './api.js'

const AdminAuthContext = createContext(null)

/**
 * Holds who is signed in, discovered by asking the server — the browser is
 * never the authority. Nothing about the session is kept in localStorage; the
 * session lives in an HttpOnly cookie the page cannot read.
 */
export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null)
  const [status, setStatus] = useState('checking')   // checking | signedOut | signedIn

  const refresh = useCallback(async () => {
    try {
      const res = await adminApi.me()
      setCsrfToken(res.csrfToken)
      setAdmin(res.admin)
      setStatus('signedIn')
      return res.admin
    } catch {
      setAdmin(null)
      setStatus('signedOut')
      return null
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const logout = useCallback(async () => {
    try { await adminApi.logout() } catch { /* cookie is cleared regardless */ }
    setCsrfToken('')
    setAdmin(null)
    setStatus('signedOut')
  }, [])

  const value = useMemo(() => ({ admin, status, refresh, logout, setAdmin, setStatus }), [admin, status, refresh, logout])
  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) throw new Error('useAdminAuth must be used inside an AdminAuthProvider')
  return ctx
}
