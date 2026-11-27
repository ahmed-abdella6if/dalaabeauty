import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { effectivePrice } from '../lib/format'
import { track } from '../lib/analytics'

const CartContext = createContext(null)
const STORAGE_KEY = 'dalaa.cart.v1'

/** Snapshot of product fields kept in the cart (display only — the server recomputes prices). */
function snapshot(p) {
  return {
    id: p.id,
    slug: p.slug,
    name_ar: p.name_ar,
    name_en: p.name_en,
    price: Number(p.price),
    discount_price: p.discount_price == null ? null : Number(p.discount_price),
    stock: p.stock,
    image: p.images?.[0]?.url || null,
  }
}

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(raw) ? raw.filter((i) => i && i.id && i.quantity > 0) : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load)
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      /* storage full / private mode */
    }
  }, [items])

  // keep tabs in sync
  useEffect(() => {
    const onStorage = (e) => e.key === STORAGE_KEY && setItems(load())
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const add = useCallback((product, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === product.id)
      const max = Math.max(0, Number(product.stock ?? 99))
      if (existing) {
        return prev.map((i) =>
          i.id === product.id ? { ...i, ...snapshot(product), quantity: Math.min(max, i.quantity + quantity) } : i,
        )
      }
      return [...prev, { ...snapshot(product), quantity: Math.min(max, quantity) }]
    })
    track('add_to_cart', { item_id: product.id, item_name: product.name_en, quantity, price: effectivePrice(product) })
  }, [])

  const setQuantity = useCallback((id, quantity) => {
    setItems((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, quantity: Math.max(0, Math.min(quantity, i.stock ?? 99)) } : i))
        .filter((i) => i.quantity > 0),
    )
  }, [])

  const remove = useCallback((id) => {
    setItems((prev) => prev.filter((i) => i.id !== id))
    track('remove_from_cart', { item_id: id })
  }, [])

  const clear = useCallback(() => setItems([]), [])

  /** Refresh snapshots with live DB products; drops unavailable ones and clamps quantities. */
  const sync = useCallback(
    (liveProducts) => {
      const byId = new Map(liveProducts.map((p) => [p.id, p]))
      let changed = false
      const next = []
      for (const i of items) {
        const p = byId.get(i.id)
        if (!p || !p.is_active || p.stock <= 0) {
          changed = true
          continue
        }
        const quantity = Math.min(i.quantity, p.stock)
        if (quantity !== i.quantity) changed = true
        next.push({ ...snapshot(p), quantity })
      }
      setItems(next)
      return changed
    },
    [items],
  )

  const count = items.reduce((s, i) => s + i.quantity, 0)
  const subtotal = items.reduce((s, i) => s + effectivePrice(i) * i.quantity, 0)

  const value = useMemo(
    () => ({ items, count, subtotal, add, setQuantity, remove, clear, sync, drawerOpen, setDrawerOpen }),
    [items, count, subtotal, add, setQuantity, remove, clear, sync, drawerOpen],
  )
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  return useContext(CartContext)
}
