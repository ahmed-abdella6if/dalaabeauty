import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, Trash2, X } from 'lucide-react'
import { useCart, MAX_PER_ITEM } from '../../context/CartContext'
import { useLang } from '../../context/LanguageContext'
import { useStore } from '../../context/StoreContext'
import { effectivePrice, formatPrice, loc } from '../../lib/format'
import { freeShippingRemaining } from '../../lib/shipping'
import ProductImage from '../product/ProductImage'
import QuantitySelector from '../product/QuantitySelector'
import { EmptyState } from '../ui/Feedback'

export function FreeShippingProgress({ subtotal }) {
  const { lang, t } = useLang()
  const { settings } = useStore() || {}
  const left = freeShippingRemaining(settings, subtotal)
  if (left == null) return null
  const pct = Math.min(100, (Number(subtotal) / Number(settings.free_shipping_min || 1)) * 100)
  return (
    <div className="rounded-2xl bg-rose-50 p-3.5">
      <p className="mb-2 text-sm text-plum-600">
        {left > 0 ? t('cart.freeShippingLeft', { amount: formatPrice(left, lang) }) : t('cart.freeShippingReached')}
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-rose-200">
        <div className="h-full rounded-full bg-plum-500 transition-all duration-700" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function CartLine({ item, compact = false }) {
  const { lang, t } = useLang()
  const { setQuantity, remove } = useCart()
  const name = loc(item, 'name', lang)
  const href = item.kind === 'package' ? `/package/${item.slug}` : `/product/${item.slug}`
  return (
    <li className="flex gap-3.5 py-4">
      <Link to={href} className="shrink-0">
        <ProductImage src={item.image} alt={name} className={`${compact ? 'h-24 w-20' : 'h-28 w-24'} rounded-2xl`} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link to={href} className="line-clamp-2 font-display text-[17px] font-semibold leading-snug text-plum-800">
            {name}
          </Link>
          <button
            onClick={() => remove(item.key)}
            className="-me-2 -mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-plum-300 transition hover:bg-rose-100 hover:text-plum-600"
            aria-label={t('cart.remove')}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
        <span className="mt-0.5 flex items-center gap-2 text-sm text-plum-400">
          {item.kind === 'package' && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-plum-600">{t('packages.badge')}</span>}
          {formatPrice(effectivePrice(item), lang)}
        </span>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <QuantitySelector size="sm" value={item.quantity} max={Math.max(1, Math.min(MAX_PER_ITEM, item.stock ?? MAX_PER_ITEM))} onChange={(q) => setQuantity(item.key, q)} />
          <span className="font-semibold text-plum-700">{formatPrice(effectivePrice(item) * item.quantity, lang)}</span>
        </div>
      </div>
    </li>
  )
}

export default function CartDrawer() {
  const { items, subtotal, count, drawerOpen, setDrawerOpen } = useCart()
  const { lang, t } = useLang()
  const navigate = useNavigate()
  const close = () => setDrawerOpen(false)

  useEffect(() => {
    if (!drawerOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawerOpen])

  return (
    <div className={`fixed inset-0 z-[60] transition-[visibility] duration-300 ${drawerOpen ? 'visible' : 'pointer-events-none invisible'}`} aria-hidden={!drawerOpen}>
      <div
        className={`absolute inset-0 bg-plum-900/40 backdrop-blur-sm transition-opacity duration-300 ${drawerOpen ? 'opacity-100' : 'opacity-0'}`}
        onClick={close}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t('cart.title')}
        className={`absolute inset-y-0 end-0 flex w-full max-w-md flex-col bg-cream-100 shadow-2xl transition-transform duration-300 ease-out ${
          drawerOpen ? 'translate-x-0' : 'ltr:translate-x-full rtl:-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-rose-200/70 px-5">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-plum-800">
            <ShoppingBag className="size-5 text-rose-500" strokeWidth={1.7} />
            {t('cart.title')}
            {count > 0 && <span className="text-sm font-normal text-plum-400">({count})</span>}
          </h2>
          <button className="icon-btn -me-2" onClick={close} aria-label={t('common.close')}>
            <X className="size-6" strokeWidth={1.6} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState
              icon={ShoppingBag}
              title={t('cart.empty')}
              text={t('cart.emptySub')}
              action={
                <button
                  className="btn-primary"
                  onClick={() => {
                    close()
                    navigate('/shop')
                  }}
                >
                  {t('common.shopNow')}
                </button>
              }
            />
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto overscroll-contain px-5">
              <div className="pt-4">
                <FreeShippingProgress subtotal={subtotal} />
              </div>
              <ul className="divide-y divide-rose-200/70">
                {items.map((item) => (
                  <CartLine key={item.key} item={item} compact />
                ))}
              </ul>
            </div>
            <div className="safe-bottom shrink-0 border-t border-rose-200/70 bg-cream-50 px-5 pt-4">
              <div className="mb-1 flex items-center justify-between text-plum-600">
                <span>{t('cart.subtotal')}</span>
                <span className="text-lg font-semibold text-plum-800">{formatPrice(subtotal, lang)}</span>
              </div>
              <p className="mb-4 text-xs text-plum-400">
                {t('cart.shipping')}: {t('cart.shippingAtCheckout')}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <Link to="/cart" onClick={close} className="btn-outline">
                  {t('cart.viewCart')}
                </Link>
                <Link to="/checkout" onClick={close} className="btn-primary">
                  {t('cart.checkout')}
                </Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
