import { Link } from 'react-router-dom'
import { ShoppingBag, ArrowLeft, ArrowRight, Banknote } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useLang } from '../context/LanguageContext'
import { useSeo } from '../hooks/useSeo'
import { useCartSync } from '../hooks/useCartSync'
import { formatPrice } from '../lib/format'
import { CartLine, FreeShippingProgress } from '../components/layout/CartDrawer'
import { EmptyState } from '../components/ui/Feedback'

export default function Cart() {
  const { items, subtotal, count } = useCart()
  const { lang, t, isRTL } = useLang()
  useSeo({ title: t('cart.title'), noindex: true })
  const syncing = useCartSync()
  const Arrow = isRTL ? ArrowLeft : ArrowRight

  if (!items.length) {
    return (
      <div className="container-page py-10">
        <EmptyState
          icon={ShoppingBag}
          title={t('cart.empty')}
          text={t('cart.emptySub')}
          action={
            <Link to="/shop" className="btn-primary">
              {t('common.shopNow')}
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="container-page pb-16 pt-8 sm:pt-12">
      <h1 className="font-display text-4xl font-semibold text-plum-800">
        {t('cart.title')} <span className="text-xl font-normal text-plum-400">({t('cart.items', { n: count })})</span>
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className={`card px-4 sm:px-6 ${syncing ? 'opacity-60' : ''}`}>
          <ul className="divide-y divide-rose-200/70">
            {items.map((item) => (
              <CartLine key={item.id} item={item} />
            ))}
          </ul>
        </div>

        <aside className="card flex flex-col gap-4 p-5 sm:p-6 lg:sticky lg:top-28">
          <FreeShippingProgress subtotal={subtotal} />
          <div className="flex items-center justify-between text-plum-600">
            <span>{t('cart.subtotal')}</span>
            <span className="font-semibold text-plum-800">{formatPrice(subtotal, lang)}</span>
          </div>
          <div className="flex items-center justify-between text-sm text-plum-500">
            <span>{t('cart.shipping')}</span>
            <span>{t('cart.shippingAtCheckout')}</span>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-rose-50 px-3.5 py-3 text-sm text-plum-600">
            <Banknote className="size-5 shrink-0 text-rose-500" strokeWidth={1.6} />
            {t('checkout.cod')}
          </div>
          <Link to="/checkout" className="btn-primary w-full">
            {t('cart.checkout')} <Arrow className="size-4" />
          </Link>
          <Link to="/shop" className="btn-ghost w-full">
            {t('cart.continue')}
          </Link>
        </aside>
      </div>
    </div>
  )
}
