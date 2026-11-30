import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { effectivePrice } from '../lib/format'
import { track } from '../lib/analytics'

const CartContext = createContext(null)
const STORAGE_KEY = 'dalaa.cart.v1'

/** Max of one product/package per order — the database enforces the same limit. */
export const MAX_PER_ITEM = 10
const limitFor = (stock) => Math.max(0, Math.min(MAX_PER_ITEM, Number(stock ?? MAX_PER_ITEM)))

/** A cart line is a product or a package. `key` = kind:id keeps them apart. */
export const cartKey = (item) => `${item.kind === 'package' ? 'package' : 'product'}:${item.id}`

/** Snapshot of the fields shown in the cart (display only — the server recomputes prices). */
function snapshot(p) {
  const kind = p.kind === 'package' ? 'package' : 'product'
  return {
    key: `${kind}:${p.id}`,
    kind,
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
    if (!Array.isArray(raw)) return []
    return raw
      .filter((i) => i && i.id && i.quantity > 0)
      .map((i) => ({ ...i, kind: i.kind === 'package' ? 'package' : 'product', key: cartKey(i) }))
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
    const snap = snapshot(product)
    setItems((prev) => {
      const existing = prev.find((i) => i.key === snap.key)
      const max = limitFor(product.stock)
      if (existing) {
        return prev.map((i) => (i.key === snap.key ? { ...i, ...snap, quantity: Math.min(max, i.quantity + quantity) } : i))
      }
      return [...prev, { ...snap, quantity: Math.min(max, quantity) }]
    })
    track('add_to_cart', { item_id: product.id, item_name: product.name_en, item_category: snap.kind, quantity, price: effectivePrice(product) })
  }, [])

  const setQuantity = useCallback((key, quantity) => {
    setItems((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, quantity: Math.max(0, Math.min(quantity, limitFor(i.stock))) } : i))
        .filter((i) => i.quantity > 0),
    )
  }, [])

  const remove = useCallback((key) => {
    setItems((prev) => prev.filter((i) => i.key !== key))
    track('remove_from_cart', { item_id: key })
  }, [])

  const clear = useCallback(() => setItems([]), [])

  /** Refresh snapshots with live products/packages; drops unavailable ones and clamps quantities. */
  const sync = useCallback(
    (live) => {
      const byKey = new Map(live.map((p) => [cartKey(p), p]))
      let changed = false
      const next = []
      for (const i of items) {
        const p = byKey.get(i.key)
        if (!p || !p.is_active || p.stock <= 0) {
          changed = true
          continue
        }
        const quantity = Math.min(i.quantity, limitFor(p.stock))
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
