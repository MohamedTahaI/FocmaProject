import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const CartContext = createContext(null)

// Products carry a numeric `priceNumber` straight from products.json. The string
// fallback covers a hand-edited entry that only has a display price.
function parsePrice(product) {
  if (Number.isFinite(product?.priceNumber)) return product.priceNumber
  const n = Number(String(product?.price ?? '').replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) ? n : 0
}

const STORAGE_KEY = 'focma-cart'

// Keep the cart across reloads. Wrapped because storage can throw in private
// windows or when site data is blocked.
function readStored() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStored)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Nothing we can do if storage is unavailable; the cart still works in-session.
    }
  }, [items])

  const addItem = useCallback((product, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id)
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + qty } : item
        )
      }
      return [
        ...prev,
        {
          id: product.id,
          // Both names are stored, so the cart reads correctly in either
          // language including after a reload from localStorage. Entries saved
          // before this change have no nameAr and fall back to name.
          name: product.title,
          nameAr: product.titleAr || '',
          img: product.images[0],
          price: parsePrice(product),
          qty,
        },
      ]
    })
  }, [])

  const changeQty = useCallback((id, delta) => {
    setItems((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    )
  }, [])

  const removeItem = useCallback((id) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  // Emptied once an order has been placed.
  const clear = useCallback(() => setItems([]), [])

  const value = useMemo(() => {
    const count = items.reduce((sum, item) => sum + item.qty, 0)
    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0)
    return { items, count, total, addItem, changeQty, removeItem, clear }
  }, [items, addItem, changeQty, removeItem, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside a CartProvider')
  return ctx
}
