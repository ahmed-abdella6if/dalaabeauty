import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Gift } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { useSeo } from '../hooks/useSeo'
import { useAsync } from '../hooks/useAsync'
import { fetchPackages, fetchProducts } from '../lib/api'
import { effectivePrice, formatPrice, loc } from '../lib/format'
import ProductImage from '../components/product/ProductImage'
import { Bow, Spark } from '../components/ui/Ornaments'

export default function HammamRitual() {
  const { lang, t, isRTL } = useLang()
  const Arrow = isRTL ? ArrowLeft : ArrowRight
  useSeo({ title: t('ritual.title'), description: t('ritual.intro') })
  const { data: products = [] } = useAsync(() => fetchProducts(), [])
  const { data: packages = [] } = useAsync(() => fetchPackages(), [])
  const bySlug = new Map(products.map((p) => [p.slug, p]))
  const mainPackage = [...packages].sort((a, b) => Number(b.is_featured) - Number(a.is_featured))[0]
  const steps = t('ritual.steps')

  return (
    <div className="pb-20">
      <div className="relative overflow-hidden border-b border-rose-200/60 bg-rose-50">
        <div className="bg-zellige absolute inset-0 opacity-60" aria-hidden="true" />
        <Bow className="absolute end-6 top-6 w-14 text-plum-400/60 sm:w-20" />
        <div className="container-page relative py-10 text-center sm:py-14">
          <span className="eyebrow">
            <Spark className="size-3.5" /> {t('ritual.eyebrow')}
          </span>
          <h1 className="mt-2 font-display text-4xl font-semibold text-plum-800 sm:text-5xl">{t('ritual.title')}</h1>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-plum-500">{t('ritual.intro')}</p>
        </div>
      </div>

      <div className="container-page max-w-3xl pt-10">
        <ol className="relative space-y-5 before:absolute before:inset-y-4 before:start-[23px] before:w-px before:bg-rose-200 sm:before:start-[27px]">
          {steps.map((step, i) => {
            const product = step.product ? bySlug.get(step.product) : null
            return (
              <li key={step.title} className="relative flex gap-4 sm:gap-5">
                <span className="arch relative z-10 inline-flex h-14 w-12 shrink-0 items-end justify-center bg-plum-600 pb-2 font-display text-xl font-semibold text-cream-50 sm:h-16 sm:w-14">
                  {(i + 1).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                </span>
                <div className="card min-w-0 flex-1 p-5 sm:p-6">
                  <h2 className="font-display text-xl font-semibold text-plum-800 sm:text-2xl">{step.title}</h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-plum-600">{step.text}</p>
                  {product && (
                    <Link
                      to={`/product/${product.slug}`}
                      className="mt-4 flex items-center gap-3 rounded-2xl bg-rose-50 p-2.5 ring-1 ring-rose-200/70 transition hover:ring-rose-400"
                    >
                      <ProductImage src={product.images?.[0]?.url} alt="" className="size-14 shrink-0 rounded-xl" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] text-plum-400">{t('ritual.productLabel')}</span>
                        <span className="line-clamp-2 text-sm font-medium leading-snug text-plum-800">{loc(product, 'name', lang)}</span>
                        <span className="mt-0.5 block text-sm font-semibold text-plum-700">{formatPrice(effectivePrice(product), lang)}</span>
                      </span>
                      <Arrow className="size-4 shrink-0 text-plum-400" />
                    </Link>
                  )}
                </div>
              </li>
            )
          })}
        </ol>

        <div className="mt-10 flex flex-col items-center gap-4 text-center">
          <p className="font-display text-2xl font-semibold text-rose-500">{t('ritual.outro')}</p>
          {mainPackage && (
            <Link to={`/package/${mainPackage.slug}`} className="btn-primary">
              <Gift className="size-5" /> {t('ritual.packageCta')} — {formatPrice(mainPackage.package_price, lang)}
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
