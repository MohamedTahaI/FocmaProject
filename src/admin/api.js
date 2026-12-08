/**
 * Single entry point for every call to the backend.
 *
 * - Sends cookies (credentials: 'include') so the HttpOnly session travels.
 * - Echoes the readable CSRF cookie back in a header on state changes, which is
 *   what the server checks; a cross-site form post cannot set that header.
 * - Never stores a token in localStorage.
 */

// In dev, Vite proxies /api to the backend, so a relative path is same-origin.
// In production the API lives on its own host, set at build time.
const RAW_BASE = import.meta.env.VITE_API_URL || '/api'
export const API_BASE = RAW_BASE.replace(/\/+$/, '')

export const isApiConfigured = () => Boolean(import.meta.env.VITE_API_URL) || import.meta.env.DEV

const readCookie = (name) => {
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'))
  return match ? decodeURIComponent(match[1]) : ''
}

// The CSRF cookie is only readable by script when the API shares the page's
// site. When the API lives on another domain (the common production setup),
// the browser still attaches the cookie to requests but never exposes it to
// document.cookie here — so the server hands the token back once, at login,
// and this tab remembers it for the rest of the session.
const CSRF_STORAGE_KEY = 'focma_csrf_token'
let csrfToken = ''
try { csrfToken = sessionStorage.getItem(CSRF_STORAGE_KEY) || '' } catch { /* storage unavailable */ }

export function setCsrfToken(token) {
  csrfToken = token || ''
  try {
    if (csrfToken) sessionStorage.setItem(CSRF_STORAGE_KEY, csrfToken)
    else sessionStorage.removeItem(CSRF_STORAGE_KEY)
  } catch { /* storage unavailable */ }
}

export class ApiError extends Error {
  constructor(status, message, fields, code) {
    super(message)
    this.status = status
    this.fields = fields || null
    // Stable identifier from the server (PRODUCT_NOT_FOUND, INVALID_CODE, …).
    // The UI translates this; `message` is only the English fallback.
    this.code = code || null
  }
}

async function request(method, path, body) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (!['GET', 'HEAD'].includes(method)) {
    const csrf = csrfToken || readCookie('focma_csrf')
    if (csrf) headers['X-CSRF-Token'] = csrf
  }

  let res
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    // Distinguish "server unreachable" from "server said no".
    throw new ApiError(0, 'Could not reach the server. Is the API running?', null, 'NETWORK')
  }

  let data = null
  try { data = await res.json() } catch { /* empty body */ }

  if (!res.ok) {
    throw new ApiError(res.status, data?.message || 'Something went wrong', data?.fields, data?.code)
  }
  return data
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b),
  put: (p, b) => request('PUT', p, b),
  patch: (p, b) => request('PATCH', p, b),
  del: (p) => request('DELETE', p),
}

// ------------------------------------------------------------------- public --
export const publicApi = {
  products: () => api.get('/products'),
  hero: () => api.get('/content/hero'),
  createOrder: (payload) => api.post('/orders', payload),
  trackOrder: (code) => api.get(`/orders/track/${encodeURIComponent(code)}`),
}

// -------------------------------------------------------------------- admin --
export const adminApi = {
  // The language travels with the login so the WhatsApp code arrives in it.
  login: (email, password, lang) => api.post('/auth/login', { email, password, lang }),
  verifyOtp: (challenge, code) => api.post('/auth/verify-otp', { challenge, code }),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),

  reauthStart: (password, lang) => api.post('/auth/reauth', { password, lang }),
  reauthVerify: (challenge, code) => api.post('/auth/reauth/verify', { challenge, code }),

  overview: () => api.get('/admin/overview'),
  auditTrail: (limit = 50) => api.get(`/admin/audit?limit=${limit}`),

  heroContent: () => api.get('/admin/content/hero'),
  updateHero: (h) => api.put('/admin/content/hero', h),
  resetHero: () => api.post('/admin/content/hero/reset'),

  products: () => api.get('/admin/products'),
  createProduct: (p) => api.post('/admin/products', p),
  updateProduct: (id, p) => api.put(`/admin/products/${encodeURIComponent(id)}`, p),
  deleteProduct: (id) => api.del(`/admin/products/${encodeURIComponent(id)}`),
  reorderProducts: (ids) => api.put('/admin/products/order', { ids }),

  orders: (query) => api.get(`/admin/orders?${new URLSearchParams(query)}`),
  order: (id) => api.get(`/admin/orders/${id}`),
  setOrderStatus: (id, status) => api.patch(`/admin/orders/${id}/status`, { status }),
  setPaymentStatus: (id, paymentStatus) => api.patch(`/admin/orders/${id}/payment`, { paymentStatus }),
  deleteOrder: (id) => api.del(`/admin/orders/${id}`),
  restoreOrder: (id) => api.post(`/admin/orders/${id}/restore`),

  account: () => api.get('/admin/account'),
  updateAccount: (p) => api.put('/admin/account', p),
  changePassword: (p) => api.put('/admin/account/password', p),
}
