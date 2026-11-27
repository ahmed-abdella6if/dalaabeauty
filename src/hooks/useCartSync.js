import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useCart } from '../context/CartContext'
import { useLang } from '../context/LanguageContext'
import { fetchProductsByIds } from '../lib/api'

/** Refreshes cart items with live prices/stock from the database once per page visit. */
export function useCartSync() {
  const { items, sync } = useCart()
  const { t } = useLang()
  const [syncing, setSyncing] = useState(items.length > 0)
  const done = useRef(false)

  useEffect(() => {
    if (done.current) return
    done.current = true
    if (!items.length) {
      setSyncing(false)
      return
    }
    fetchProductsByIds(items.map((i) => i.id))
      .then((live) => {
        if (sync(live)) toast.info(t('cart.adjusted'))
      })
      .catch((e) => console.error(e))
      .finally(() => setSyncing(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return syncing
}
