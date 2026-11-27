import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Star, Eye, EyeOff, PackageOpen } from 'lucide-react'
import { toast } from 'sonner'
import { useLang } from '../../context/LanguageContext'
import { useAsync } from '../../hooks/useAsync'
import { fetchAdminProducts } from '../../lib/api'
import { supabase } from '../../lib/supabase'
import { formatPrice, hasDiscount, loc } from '../../lib/format'
import { PageHeader, useConfirm, removeStorageFile } from '../../components/admin/ui'
import ProductImage from '../../components/product/ProductImage'
import { EmptyState, ErrorState, Spinner } from '../../components/ui/Feedback'

export default function Products() {
  const { lang, t } = useLang()
  const confirm = useConfirm()
  const { data: products, loading, error, reload } = useAsync(() => fetchAdminProducts(), [])
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(null)

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return products || []
    return (products || []).filter((p) => `${p.name_ar} ${p.name_en} ${p.slug}`.toLowerCase().includes(q))
  }, [products, query])

  async function patch(p, values) {
    setBusy(p.id)
    const { error } = await supabase.from('products').update(values).eq('id', p.id)
    setBusy(null)
    if (error) return toast.error(t('admin.saveError'))
    toast.success(t('admin.products.saved'))
    reload()
  }

  async function remove(p) {
    if (!(await confirm(t('admin.products.deleteConfirm', { name: loc(p, 'name', lang) }), { danger: true, confirmLabel: t('common.delete') }))) return
    setBusy(p.id)
    const { error } = await supabase.from('products').delete().eq('id', p.id)
    if (!error) await Promise.all((p.images || []).map((i) => removeStorageFile(i.storage_path)))
    setBusy(null)
    if (error) return toast.error(t('admin.saveError'))
    toast.success(t('admin.products.deleted'))
    reload()
  }

  return (
    <>
      <PageHeader
        title={t('admin.products.title')}
        actions={
          <Link to="/admin/products/new" className="btn-primary btn-sm">
            <Plus className="size-4" /> {t('admin.products.add')}
          </Link>
        }
      />

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-plum-300" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('admin.products.search')} className="input bg-white ps-11" />
      </div>

      {error ? (
        <ErrorState onRetry={reload} />
      ) : loading && !products ? (
        <div className="flex justify-center py-16 text-plum-400"><Spinner className="size-7" /></div>
      ) : !list.length ? (
        <EmptyState
          icon={PackageOpen}
          title={t('admin.products.empty')}
          action={<Link to="/admin/products/new" className="btn-primary">{t('admin.products.add')}</Link>}
        />
      ) : (
        <ul className="grid gap-3">
          {list.map((p) => (
            <li key={p.id} className={`flex items-center gap-3 rounded-3xl bg-white p-3 ring-1 ring-rose-100 sm:gap-4 sm:p-4 ${busy === p.id ? 'opacity-60' : ''} ${!p.is_active ? 'bg-cream-50' : ''}`}>
              <Link to={`/admin/products/${p.id}`} className="shrink-0">
                <ProductImage src={p.images?.[0]?.url} alt="" className={`size-16 rounded-2xl sm:size-20 ${!p.is_active ? 'opacity-50' : ''}`} />
              </Link>
              <div className="min-w-0 flex-1">
                <Link to={`/admin/products/${p.id}`} className="block truncate font-medium text-plum-800 hover:underline">
                  {loc(p, 'name', lang)}
                </Link>
                <p className="truncate text-xs text-plum-400">{loc(p, 'name', lang === 'ar' ? 'en' : 'ar')}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-semibold text-plum-700">
                    {formatPrice(hasDiscount(p) ? p.discount_price : p.price, lang)}
                    {hasDiscount(p) && <span className="ms-1.5 text-xs font-normal text-plum-300 line-through">{formatPrice(p.price, lang)}</span>}
                  </span>
                  <span className={`text-xs ${p.stock <= 0 ? 'text-red-600' : p.stock <= 5 ? 'text-amber-700' : 'text-plum-400'}`}>
                    {t('admin.products.stock')}: {p.stock}
                  </span>
                  {!p.is_active && <span className="rounded-full bg-cream-200 px-2 py-0.5 text-[11px] text-plum-500">{t('admin.products.inactive')}</span>}
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                <button onClick={() => patch(p, { is_featured: !p.is_featured })} className={`icon-btn size-9 ${p.is_featured ? 'text-amber-500' : 'text-plum-300'}`} title={t('admin.products.featured')} aria-pressed={p.is_featured}>
                  <Star className={`size-[18px] ${p.is_featured ? 'fill-current' : ''}`} />
                </button>
                <button onClick={() => patch(p, { is_active: !p.is_active })} className="icon-btn size-9" title={p.is_active ? t('admin.products.active') : t('admin.products.inactive')}>
                  {p.is_active ? <Eye className="size-[18px]" /> : <EyeOff className="size-[18px] text-plum-300" />}
                </button>
                <Link to={`/admin/products/${p.id}`} className="icon-btn size-9 hidden sm:inline-flex" title={t('common.edit')}>
                  <Pencil className="size-[18px]" />
                </Link>
                <button onClick={() => remove(p)} className="icon-btn size-9 text-red-500 hover:bg-red-50" title={t('common.delete')}>
                  <Trash2 className="size-[18px]" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
