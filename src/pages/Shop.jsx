import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, X, SlidersHorizontal, PackageSearch } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { useStore } from '../context/StoreContext'
import { useSeo } from '../hooks/useSeo'
import { useAsync } from '../hooks/useAsync'
import { fetchProducts } from '../lib/api'
import { effectivePrice, loc } from '../lib/format'
import { track } from '../lib/analytics'
import ProductRail from '../components/home/ProductRail'
import { EmptyState, ErrorState } from '../components/ui/Feedback'
import { Spark } from '../components/ui/Ornaments'

function normalize(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ً-ْ]/g, '')
}

export default function Shop() {
  const { lang, t } = useLang()
  const { categories } = useStore() || {}
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') || '')
  const categorySlug = params.get('category') || ''
  const sort = params.get('sort') || 'default'

  const activeCategory = categories?.find((c) => c.slug === categorySlug)
  useSeo({ title: activeCategory ? loc(activeCategory, 'name', lang) : t('shop.title'), description: t('seo.shopDesc') })

  const { data: products = [], loading, error, reload } = useAsync(() => fetchProducts(), [])

  // debounce query → URL
  useEffect(() => {
    const id = setTimeout(() => {
      const next = new URLSearchParams(params)
      if (query.trim()) next.set('q', query.trim())
      else next.delete('q')
      if (next.toString() !== params.toString()) setParams(next, { replace: true })
      if (query.trim().length > 1) track('search', { search_term: query.trim() })
    }, 300)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  function setParam(key, value) {
    const next = new URLSearchParams(params)
    if (value && value !== 'default') next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const filtered = useMemo(() => {
    let list = [...products]
    if (activeCategory) list = list.filter((p) => p.category_id === activeCategory.id)
    const q = normalize(query.trim())
    if (q) {
      list = list.filter((p) =>
        normalize([p.name_ar, p.name_en, p.short_description_ar, p.short_description_en, p.category?.name_ar, p.category?.name_en].join(' ')).includes(q),
      )
    }
    if (sort === 'price-asc') list.sort((a, b) => effectivePrice(a) - effectivePrice(b))
    if (sort === 'price-desc') list.sort((a, b) => effectivePrice(b) - effectivePrice(a))
    if (sort === 'newest') list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    return list
  }, [products, activeCategory, query, sort])

  const hasFilters = Boolean(query || categorySlug || sort !== 'default')

  return (
    <div className="pb-20">
      {/* page header */}
      <div className="relative overflow-hidden border-b border-rose-200/60 bg-rose-50">
        <div className="bg-zellige absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="container-page relative py-10 text-center sm:py-14">
          <span className="eyebrow">
            <Spark className="size-3.5" /> Dalaa Beauty
          </span>
          <h1 className="mt-2 font-display text-4xl font-semibold text-plum-800 sm:text-5xl">
            {activeCategory ? loc(activeCategory, 'name', lang) : t('shop.title')}
          </h1>
          {activeCategory && loc(activeCategory, 'description', lang) && (
            <p className="mx-auto mt-3 max-w-lg text-plum-500">{loc(activeCategory, 'description', lang)}</p>
          )}
        </div>
      </div>

      {/* toolbar */}
      <div className="sticky top-16 z-20 border-b border-rose-200/60 bg-cream-100/95 backdrop-blur-md sm:top-[72px]">
        <div className="container-page flex flex-col gap-3 py-3">
          <div className="flex gap-2">
            <label className="relative flex-1">
              <span className="sr-only">{t('common.search')}</span>
              <Search className="pointer-events-none absolute start-4 top-1/2 size-[18px] -translate-y-1/2 text-plum-300" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('shop.searchPlaceholder')}
                className="input min-h-11 rounded-full ps-11 pe-10"
                enterKeyHint="search"
              />
              {query && (
                <button onClick={() => setQuery('')} className="absolute end-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-plum-400 hover:bg-rose-100" aria-label={t('common.close')}>
                  <X className="size-4" />
                </button>
              )}
            </label>
            <label className="relative">
              <span className="sr-only">{t('shop.sort')}</span>
              <SlidersHorizontal className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-plum-400" />
              <select value={sort} onChange={(e) => setParam('sort', e.target.value)} className="input min-h-11 w-[52px] cursor-pointer appearance-none rounded-full ps-10 pe-2 text-sm max-sm:text-transparent sm:w-auto sm:pe-6">
                <option value="default">{t('shop.sortDefault')}</option>
                <option value="price-asc">{t('shop.sortPriceAsc')}</option>
                <option value="price-desc">{t('shop.sortPriceDesc')}</option>
                <option value="newest">{t('shop.sortNewest')}</option>
              </select>
            </label>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {[{ id: '', slug: '', name_ar: t('common.all'), name_en: t('common.all') }, ...(categories || [])].map((c) => {
              const active = c.slug === categorySlug
              return (
                <button
                  key={c.slug || 'all'}
                  onClick={() => setParam('category', c.slug)}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm transition ${
                    active ? 'bg-plum-600 text-cream-50 shadow-sm' : 'bg-cream-50 text-plum-600 ring-1 ring-rose-200 hover:ring-rose-400'
                  }`}
                  aria-pressed={active}
                >
                  {loc(c, 'name', lang)}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="container-page pt-6">
        {!loading && !error && (
          <div className="mb-5 flex items-center justify-between text-sm text-plum-400">
            <span>{t('shop.results', { n: filtered.length })}</span>
            {hasFilters && (
              <button
                className="text-plum-600 underline-offset-4 hover:underline"
                onClick={() => {
                  setQuery('')
                  setParams({}, { replace: true })
                }}
              >
                {t('shop.clear')}
              </button>
            )}
          </div>
        )}

        {error ? (
          <ErrorState onRetry={reload} />
        ) : !loading && filtered.length === 0 ? (
          <EmptyState icon={PackageSearch} title={t('shop.noResults')} text={t('shop.noResultsSub')} />
        ) : (
          <ProductRail layout="grid" products={filtered} loading={loading} skeletons={8} />
        )}
      </div>
    </div>
  )
}
