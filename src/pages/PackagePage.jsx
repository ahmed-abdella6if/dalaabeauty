import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ShoppingBag, Truck, PhoneCall, Check, PackageX, Gift } from 'lucide-react'
import { toast } from 'sonner'
import { useLang } from '../context/LanguageContext'
import { useCart, MAX_PER_ITEM } from '../context/CartContext'
import { useSeo } from '../hooks/useSeo'
import { useAsync } from '../hooks/useAsync'
import { fetchPackageBySlug, fetchPackages } from '../lib/api'
import { discountPercent, effectivePrice, formatPrice, loc } from '../lib/format'
import { track } from '../lib/analytics'
import ProductImage from '../components/product/ProductImage'
import Price from '../components/product/Price'
import QuantitySelector from '../components/product/QuantitySelector'
import ProductRail from '../components/home/ProductRail'
import { EmptyState, ErrorState } from '../components/ui/Feedback'
import { SectionHeading } from '../components/ui/Ornaments'
import { Gallery, InfoBlock } from './ProductPage'

export default function PackagePage() {
  const { slug } = useParams()
  const { lang, t } = useLang()
  const { add, items } = useCart()
  const navigate = useNavigate()
  const [qty, setQty] = useState(1)

  const { data: pkg, loading, error, reload } = useAsync(() => fetchPackageBySlug(slug), [slug])
  const { data: others = [] } = useAsync(() => fetchPackages(), [])
  const name = loc(pkg, 'name', lang)

  useSeo({
    title: pkg ? name : loading ? '' : t('packages.notFound'),
    description: pkg ? loc(pkg, 'description', lang).slice(0, 155) : undefined,
    image: pkg?.images?.[0]?.url,
  })

  useEffect(() => {
    setQty(1)
    if (pkg) track('view_item', { item_id: pkg.id, item_name: pkg.name_en, item_category: 'package', price: pkg.package_price })
  }, [pkg])

  if (loading) {
    return (
      <div className="container-page grid gap-8 py-8 lg:grid-cols-2 lg:gap-14 lg:py-14">
        <div className="skeleton arch aspect-[4/5]" />
        <div className="space-y-4 pt-4">
          <div className="skeleton h-10 w-3/4" />
          <div className="skeleton h-7 w-32" />
          <div className="skeleton h-40 w-full" />
        </div>
      </div>
    )
  }
  if (error) return <ErrorState onRetry={reload} />
  if (!pkg) {
    return (
      <EmptyState
        icon={PackageX}
        title={t('packages.notFound')}
        action={<Link to="/packages" className="btn-primary">{t('packages.backToPackages')}</Link>}
      />
    )
  }

  const inCart = items.find((i) => i.kind === 'package' && i.id === pkg.id)?.quantity || 0
  const available = Math.max(0, Math.min(pkg.stock, MAX_PER_ITEM) - inCart)
  const soldOut = pkg.stock <= 0
  const pct = discountPercent(pkg)
  const saving = pkg.discount_price != null ? pkg.price - pkg.discount_price : 0
  const related = others.filter((p) => p.id !== pkg.id).slice(0, 4)

  function handleAdd(goCheckout = false) {
    if (soldOut) return
    if (available <= 0) return toast.error(t('product.maxStock', { n: Math.min(pkg.stock, MAX_PER_ITEM) }))
    const q = Math.min(qty, available)
    add(pkg, q)
    if (goCheckout) return navigate('/checkout')
    toast.success(t('common.added'), { description: `${name} × ${q}` })
  }

  return (
    <div className="pb-28 lg:pb-16">
      <nav className="container-page flex items-center gap-1.5 py-4 text-sm text-plum-400" aria-label="breadcrumb">
        <Link to="/" className="hover:text-plum-700">{t('common.home')}</Link>
        <span>/</span>
        <Link to="/packages" className="hover:text-plum-700">{t('packages.title')}</Link>
      </nav>

      <div className="container-page grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="relative min-w-0">
          <Gallery images={pkg.images} name={name} />
          {pct > 0 && (
            <span className="absolute start-4 top-4 rounded-full bg-plum-600 px-3 py-1.5 text-xs font-semibold text-cream-50">
              {t('common.off', { n: pct })}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-col">
          <span className="eyebrow w-fit">
            <Gift className="size-3.5" /> {t('packages.badge')}
          </span>
          <h1 className="mt-2 font-display text-[34px] font-semibold leading-tight text-plum-800 sm:text-5xl">{name}</h1>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Price product={pkg} size="lg" />
            {saving > 0 && (
              <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-plum-600">
                {t('packages.save', { amount: formatPrice(saving, lang) })}
              </span>
            )}
          </div>

          <div className="mt-4 text-sm">
            {soldOut ? (
              <span className="inline-flex items-center gap-1.5 text-red-600">
                <span className="size-2 rounded-full bg-red-500" /> {t('packages.unavailable')}
              </span>
            ) : pkg.stock <= 5 ? (
              <span className="inline-flex items-center gap-1.5 text-amber-700">
                <span className="size-2 animate-pulse rounded-full bg-amber-500" /> {t('common.onlyLeft', { n: pkg.stock })}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <Check className="size-4" /> {t('common.inStock')}
              </span>
            )}
          </div>

          {/* contents */}
          <div className="mt-6 rounded-3xl bg-cream-50 p-4 ring-1 ring-rose-200/70 sm:p-5">
            <h2 className="mb-3 font-display text-lg font-semibold text-plum-800">{t('packages.includes')}</h2>
            <ul className="divide-y divide-rose-100">
              {pkg.components.map(({ product, quantity }) => (
                <li key={product.id}>
                  <Link to={`/product/${product.slug}`} className="flex items-center gap-3 py-2.5 transition hover:opacity-80">
                    <ProductImage src={product.images?.[0]?.url} alt="" className="size-14 shrink-0 rounded-2xl" />
                    <span className="min-w-0 flex-1 text-[15px] font-medium text-plum-700">{loc(product, 'name', lang)}</span>
                    <span className="rounded-full bg-rose-100 px-2.5 py-1 text-sm font-semibold text-plum-600">× {quantity}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {pkg.items_value > pkg.package_price && (
              <p className="mt-3 flex justify-between border-t border-dashed border-rose-200 pt-3 text-sm text-plum-500">
                <span>{t('packages.itemsValue')}</span>
                <span className="line-through">{formatPrice(pkg.items_value, lang)}</span>
              </p>
            )}
          </div>

          <div className="mt-6 hidden flex-wrap items-center gap-3 lg:flex">
            <QuantitySelector value={qty} onChange={setQty} max={Math.max(1, available)} />
            <button className="btn-primary flex-1" onClick={() => handleAdd(false)} disabled={soldOut}>
              <ShoppingBag className="size-5" /> {soldOut ? t('common.outOfStock') : t('common.addToCart')}
            </button>
            <button className="btn-outline w-full" onClick={() => handleAdd(true)} disabled={soldOut}>
              {t('product.buyNow')}
            </button>
          </div>

          {!soldOut && (
            <div className="mt-6 flex items-center justify-between rounded-2xl bg-cream-50 p-3 lg:hidden">
              <span className="text-sm font-medium text-plum-600">{t('common.quantity')}</span>
              <QuantitySelector value={qty} onChange={setQty} max={Math.max(1, available)} />
            </div>
          )}

          <ul className="mt-6 grid gap-2.5 rounded-3xl bg-rose-50 p-4 text-sm text-plum-600">
            <li className="flex items-center gap-3"><Truck className="size-5 shrink-0 text-rose-500" strokeWidth={1.6} /> {t('hero.badge3')}</li>
            <li className="flex items-center gap-3"><PhoneCall className="size-5 shrink-0 text-rose-500" strokeWidth={1.6} /> {t('why.3.text')}</li>
          </ul>

          {loc(pkg, 'description', lang) && (
            <div className="mt-6">
              <InfoBlock title={t('product.description')} defaultOpen>{loc(pkg, 'description', lang)}</InfoBlock>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="container-page mt-16 sm:mt-24">
          <SectionHeading title={t('product.related')} className="mb-8" />
          <ProductRail products={related} />
        </section>
      )}

      <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-rose-200/70 bg-cream-100/95 px-4 pt-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-plum-400">{name}</p>
            <span className="font-semibold text-plum-700">{formatPrice(effectivePrice(pkg), lang)}</span>
          </div>
          <button className="btn-primary flex-1 whitespace-nowrap" onClick={() => handleAdd(false)} disabled={soldOut}>
            <ShoppingBag className="size-5" /> {soldOut ? t('common.outOfStock') : t('common.addToCart')}
          </button>
        </div>
      </div>
    </div>
  )
}
