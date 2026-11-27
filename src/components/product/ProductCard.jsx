import { Link } from 'react-router-dom'
import { ShoppingBag, Check } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useLang } from '../../context/LanguageContext'
import { useCart } from '../../context/CartContext'
import { discountPercent, loc } from '../../lib/format'
import ProductImage from './ProductImage'
import Price from './Price'

export default function ProductCard({ product, eager = false }) {
  const { lang, t } = useLang()
  const { add, setDrawerOpen } = useCart()
  const [justAdded, setJustAdded] = useState(false)
  const name = loc(product, 'name', lang)
  const pct = discountPercent(product)
  const soldOut = product.stock <= 0
  const img = product.images?.[0]?.url
  const img2 = product.images?.[1]?.url
  const isPackage = product.kind === 'package'
  const href = isPackage ? `/package/${product.slug}` : `/product/${product.slug}`

  function handleAdd(e) {
    e.preventDefault()
    if (soldOut) return
    add(product, 1)
    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 1400)
    toast.success(t('common.added'), {
      description: name,
      action: { label: t('cart.viewCart'), onClick: () => setDrawerOpen(true) },
    })
  }

  return (
    <article className="group relative flex flex-col">
      <Link to={href} className="relative block" aria-label={name}>
        <div className="arch relative overflow-hidden bg-rose-50 ring-1 ring-rose-200/60 transition duration-500 group-hover:ring-rose-300 group-hover:shadow-[0_20px_40px_-24px_rgba(122,68,80,0.55)]">
          <ProductImage
            src={img}
            alt={name}
            eager={eager}
            sizes="(min-width:1024px) 25vw, 50vw"
            className="aspect-[4/5] transition duration-700 group-hover:scale-[1.04]"
          />
          {img2 && (
            <img
              src={img2}
              alt=""
              loading="lazy"
              className="absolute inset-0 hidden h-full w-full object-cover opacity-0 transition duration-700 group-hover:opacity-100 md:block"
            />
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-between px-3">
          {pct > 0 ? (
            <span className="rounded-full bg-plum-600 px-2.5 py-1 text-[11px] font-semibold text-cream-50 shadow-sm">
              {t('common.off', { n: pct })}
            </span>
          ) : product.is_featured ? (
            <span className="rounded-full bg-cream-50/90 px-2.5 py-1 text-[11px] font-medium text-plum-600 backdrop-blur">
              ✦ {t('common.featured')}
            </span>
          ) : (
            <span />
          )}
        </div>

        {soldOut && (
          <div className="absolute inset-0 arch flex items-end justify-center bg-cream-100/50 pb-6 backdrop-grayscale">
            <span className="rounded-full bg-plum-800/85 px-4 py-1.5 text-xs font-medium text-cream-50">{t('common.outOfStock')}</span>
          </div>
        )}
      </Link>

      <div className="mt-3 flex flex-1 flex-col gap-1.5 px-0.5">
        {isPackage ? (
          <span className="text-[11px] font-medium uppercase tracking-wider text-rose-600">
            ✦ {t('packages.badge')} · {t('packages.pieces', { n: product.components?.reduce((n, c) => n + c.quantity, 0) || 0 })}
          </span>
        ) : (
          product.category && (
            <span className="text-[11px] font-medium uppercase tracking-wider text-rose-600">{loc(product.category, 'name', lang)}</span>
          )
        )}
        <Link to={href} className="line-clamp-2 font-display text-[17px] font-semibold leading-snug text-plum-800 transition hover:text-plum-600 sm:text-lg">
          {name}
        </Link>
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <Price product={product} size="sm" />
          <button
            type="button"
            onClick={handleAdd}
            disabled={soldOut}
            aria-label={t('common.addToCart')}
            title={t('common.addToCart')}
            className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full transition duration-300 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 ${
              justAdded ? 'bg-rose-400 text-plum-900' : 'bg-plum-600 text-cream-50 hover:bg-plum-700'
            }`}
          >
            {justAdded ? <Check className="size-[18px]" /> : <ShoppingBag className="size-[18px]" />}
          </button>
        </div>
      </div>
    </article>
  )
}
