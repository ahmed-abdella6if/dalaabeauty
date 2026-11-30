import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ShoppingBag, Truck, PhoneCall, Check, PackageX, Plus, Leaf } from 'lucide-react'
import { toast } from 'sonner'
import { useLang } from '../context/LanguageContext'
import { useCart, MAX_PER_ITEM } from '../context/CartContext'
import { useSeo } from '../hooks/useSeo'
import { useAsync } from '../hooks/useAsync'
import { fetchProductBySlug, fetchProducts } from '../lib/api'
import { discountPercent, effectivePrice, loc } from '../lib/format'
import { track } from '../lib/analytics'
import ProductImage from '../components/product/ProductImage'
import Price from '../components/product/Price'
import QuantitySelector from '../components/product/QuantitySelector'
import ProductRail from '../components/home/ProductRail'
import { EmptyState, ErrorState } from '../components/ui/Feedback'
import { SectionHeading } from '../components/ui/Ornaments'

export function Gallery({ images, name }) {
  const [index, setIndex] = useState(0)
  const scroller = useRef(null)
  const { isRTL } = useLang()
  const list = images?.length ? images : [{ id: 'placeholder', url: null }]

  function go(i) {
    setIndex(i)
    const el = scroller.current
    if (el) el.scrollTo({ left: (isRTL ? -1 : 1) * el.clientWidth * i, behavior: 'smooth' })
  }

  function onScroll() {
    const el = scroller.current
    if (!el) return
    const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth)
    if (i !== index) setIndex(i)
  }

  return (
    <div className="flex flex-col gap-3 lg:sticky lg:top-28">
      <div className="relative">
        <div
          ref={scroller}
          onScroll={onScroll}
          className="no-scrollbar arch flex snap-x snap-mandatory overflow-x-auto bg-rose-50 ring-1 ring-rose-200/70"
        >
          {list.map((img, i) => (
            <div key={img.id} className="w-full shrink-0 snap-center">
              <ProductImage src={img.url} alt={`${name} ${i + 1}`} eager={i === 0} className="aspect-[4/5] w-full" sizes="(min-width:1024px) 50vw, 100vw" />
            </div>
          ))}
        </div>
        {list.length > 1 && (
          <>
            <button
              onClick={() => go(Math.max(0, index - 1))}
              className="absolute start-3 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-cream-50/90 text-plum-700 shadow md:inline-flex"
              aria-label="previous"
            >
              {isRTL ? <ChevronRight className="size-5" /> : <ChevronLeft className="size-5" />}
            </button>
            <button
              onClick={() => go(Math.min(list.length - 1, index + 1))}
              className="absolute end-3 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-cream-50/90 text-plum-700 shadow md:inline-flex"
              aria-label="next"
            >
              {isRTL ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
            </button>
            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5 md:hidden">
              {list.map((_, i) => (
                <span key={i} className={`h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-plum-600' : 'w-1.5 bg-plum-600/30'}`} />
              ))}
            </div>
          </>
        )}
      </div>
      {list.length > 1 && (
        <div className="no-scrollbar flex gap-2.5 overflow-x-auto">
          {list.map((img, i) => (
            <button
              key={img.id}
              onClick={() => go(i)}
              className={`shrink-0 overflow-hidden rounded-2xl ring-2 transition ${i === index ? 'ring-plum-500' : 'ring-transparent opacity-70 hover:opacity-100'}`}
              aria-label={`${i + 1}`}
            >
              <ProductImage src={img.url} alt="" className="size-[72px]" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function InfoBlock({ title, children, defaultOpen = false }) {
  return (
    <details className="group border-b border-rose-200/70 py-1" open={defaultOpen}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-display text-lg font-semibold text-plum-800 [&::-webkit-details-marker]:hidden">
        {title}
        <Plus className="size-5 text-rose-500 transition duration-300 group-open:rotate-45" />
      </summary>
      <div className="pb-4 text-[15px] leading-relaxed whitespace-pre-line text-plum-600">{children}</div>
    </details>
  )
}

export default function ProductPage() {
  const { slug } = useParams()
  const { lang, t } = useLang()
  const { add, items } = useCart()
  const navigate = useNavigate()
  const [qty, setQty] = useState(1)

  const { data: product, loading, error, reload } = useAsync(() => fetchProductBySlug(slug), [slug])
  const { data: all = [] } = useAsync(() => fetchProducts(), [])

  const name = loc(product, 'name', lang)
  useSeo({
    title: product ? name : loading ? '' : t('product.notFound'),
    description: product ? loc(product, 'short_description', lang) || loc(product, 'description', lang).slice(0, 155) : undefined,
    image: product?.images?.[0]?.url,
  })

  useEffect(() => {
    setQty(1)
    if (product) track('view_item', { item_id: product.id, item_name: product.name_en, price: effectivePrice(product) })
  }, [product])

  const related = useMemo(() => {
    if (!product) return []
    const same = all.filter((p) => p.id !== product.id && p.category_id === product.category_id)
    const others = all.filter((p) => p.id !== product.id && p.category_id !== product.category_id)
    return [...same, ...others].slice(0, 4)
  }, [all, product])

  if (loading) {
    return (
      <div className="container-page grid gap-8 py-8 lg:grid-cols-2 lg:gap-14 lg:py-14">
        <div className="skeleton arch aspect-[4/5]" />
        <div className="space-y-4 pt-4">
          <div className="skeleton h-4 w-24" />
          <div className="skeleton h-10 w-3/4" />
          <div className="skeleton h-7 w-32" />
          <div className="skeleton h-24 w-full" />
          <div className="skeleton h-12 w-full rounded-full" />
        </div>
      </div>
    )
  }
  if (error) return <ErrorState onRetry={reload} />
  if (!product) {
    return (
      <EmptyState
        icon={PackageX}
        title={t('product.notFound')}
        text={t('product.notFoundSub')}
        action={
          <Link to="/shop" className="btn-primary">
            {t('product.backToShop')}
          </Link>
        }
      />
    )
  }

  const inCart = items.find((i) => i.id === product.id)?.quantity || 0
  const available = Math.max(0, Math.min(product.stock, MAX_PER_ITEM) - inCart)
  const soldOut = product.stock <= 0
  const pct = discountPercent(product)

  function handleAdd(goCheckout = false) {
    if (soldOut) return
    if (available <= 0) {
      toast.error(t('product.maxStock', { n: Math.min(product.stock, MAX_PER_ITEM) }))
      return
    }
    const q = Math.min(qty, available)
    add(product, q)
    if (goCheckout) {
      navigate('/checkout')
      return
    }
    toast.success(t('common.added'), { description: `${name} × ${q}` })
  }

  return (
    <div className="pb-28 lg:pb-16">
      <nav className="container-page flex items-center gap-1.5 overflow-hidden py-4 text-sm text-plum-400" aria-label="breadcrumb">
        <Link to="/" className="shrink-0 hover:text-plum-700">{t('common.home')}</Link>
        <span>/</span>
        <Link to="/shop" className="shrink-0 hover:text-plum-700">{t('nav.shop')}</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`/shop?category=${product.category.slug}`} className="shrink-0 hover:text-plum-700">
              {loc(product.category, 'name', lang)}
            </Link>
          </>
        )}
      </nav>

      <div className="container-page grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="relative min-w-0">
          <Gallery images={product.images} name={name} />
          {pct > 0 && (
            <span className="absolute start-4 top-4 rounded-full bg-plum-600 px-3 py-1.5 text-xs font-semibold text-cream-50">
              {t('common.off', { n: pct })}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-col">
          {product.category && (
            <Link to={`/shop?category=${product.category.slug}`} className="eyebrow w-fit">
              {loc(product.category, 'name', lang)}
            </Link>
          )}
          <h1 className="mt-2 font-display text-[34px] font-semibold leading-tight text-plum-800 sm:text-5xl">{name}</h1>
          {loc(product, 'short_description', lang) && (
            <p className="mt-2 text-plum-500">{loc(product, 'short_description', lang)}</p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Price product={product} size="lg" />
            {pct > 0 && <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-plum-600">{t('common.off', { n: pct })}</span>}
          </div>

          <div className="mt-4 flex items-center gap-2 text-sm">
            {soldOut ? (
              <span className="inline-flex items-center gap-1.5 text-red-600">
                <span className="size-2 rounded-full bg-red-500" /> {t('common.outOfStock')}
              </span>
            ) : product.stock <= 5 ? (
              <span className="inline-flex items-center gap-1.5 text-amber-700">
                <span className="size-2 animate-pulse rounded-full bg-amber-500" /> {t('common.onlyLeft', { n: product.stock })}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <Check className="size-4" /> {t('common.inStock')}
              </span>
            )}
          </div>

          {/* desktop purchase box */}
          <div className="mt-6 hidden flex-wrap items-center gap-3 lg:flex">
            <QuantitySelector value={qty} onChange={setQty} max={Math.max(1, available)} />
            <button className="btn-primary flex-1" onClick={() => handleAdd(false)} disabled={soldOut}>
              <ShoppingBag className="size-5" /> {soldOut ? t('common.outOfStock') : t('common.addToCart')}
            </button>
            <button className="btn-outline w-full" onClick={() => handleAdd(true)} disabled={soldOut}>
              {t('product.buyNow')}
            </button>
          </div>

          {/* mobile quantity */}
          {!soldOut && (
            <div className="mt-6 flex items-center justify-between rounded-2xl bg-cream-50 p-3 lg:hidden">
              <span className="text-sm font-medium text-plum-600">{t('common.quantity')}</span>
              <QuantitySelector value={qty} onChange={setQty} max={Math.max(1, available)} />
            </div>
          )}

          <ul className="mt-6 grid gap-2.5 rounded-3xl bg-rose-50 p-4 text-sm text-plum-600">
            <li className="flex items-center gap-3"><Leaf className="size-5 shrink-0 text-rose-500" strokeWidth={1.6} /> {t('hero.natural')}</li>
            <li className="flex items-center gap-3"><Truck className="size-5 shrink-0 text-rose-500" strokeWidth={1.6} /> {t('hero.badge3')}</li>
            <li className="flex items-center gap-3"><PhoneCall className="size-5 shrink-0 text-rose-500" strokeWidth={1.6} /> {t('why.3.text')}</li>
          </ul>

          <div className="mt-6">
            {loc(product, 'description', lang) && <InfoBlock title={t('product.description')} defaultOpen>{loc(product, 'description', lang)}</InfoBlock>}
            {loc(product, 'usage', lang) && (
              <InfoBlock title={t('product.usage')}>
                {loc(product, 'usage', lang)}
                <Link to="/hammam-ritual" className="mt-3 flex w-fit items-center gap-1.5 text-sm font-medium text-plum-600 underline-offset-4 hover:underline">
                  ✦ {t('ritual.fullGuide')}
                </Link>
              </InfoBlock>
            )}
            {loc(product, 'ingredients', lang) && <InfoBlock title={t('product.ingredients')}>{loc(product, 'ingredients', lang)}</InfoBlock>}
            <InfoBlock title={t('product.info')}>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
                {loc(product, 'size', lang) && (
                  <>
                    <dt className="text-plum-400">{t('product.size')}</dt>
                    <dd>{loc(product, 'size', lang)}</dd>
                  </>
                )}
                {product.category && (
                  <>
                    <dt className="text-plum-400">{t('product.category')}</dt>
                    <dd>{loc(product.category, 'name', lang)}</dd>
                  </>
                )}
                <dt className="text-plum-400">{t('product.availability')}</dt>
                <dd>{soldOut ? t('common.outOfStock') : t('common.inStock')}</dd>
              </dl>
            </InfoBlock>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="container-page mt-16 sm:mt-24">
          <SectionHeading title={t('product.related')} className="mb-8" />
          <ProductRail products={related} />
        </section>
      )}

      {/* mobile sticky add-to-cart bar */}
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-rose-200/70 bg-cream-100/95 px-4 pt-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-plum-400">{name}</p>
            <Price product={product} size="sm" />
          </div>
          <button className="btn-primary flex-1 whitespace-nowrap" onClick={() => handleAdd(false)} disabled={soldOut}>
            <ShoppingBag className="size-5" /> {soldOut ? t('common.outOfStock') : t('common.addToCart')}
          </button>
        </div>
      </div>
    </div>
  )
}
