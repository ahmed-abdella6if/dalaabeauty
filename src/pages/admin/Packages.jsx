import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, Star, Eye, EyeOff, Gift, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { useState } from 'react'
import { useLang } from '../../context/LanguageContext'
import { useAsync } from '../../hooks/useAsync'
import { fetchAdminPackages } from '../../lib/api'
import { supabase } from '../../lib/supabase'
import { formatPrice, loc } from '../../lib/format'
import { PageHeader, useConfirm } from '../../components/admin/ui'
import ProductImage from '../../components/product/ProductImage'
import { EmptyState, ErrorState, Spinner } from '../../components/ui/Feedback'

export default function Packages() {
  const { lang, t } = useLang()
  const confirm = useConfirm()
  const { data: packages, loading, error, reload } = useAsync(() => fetchAdminPackages(), [])
  const [busy, setBusy] = useState(null)

  async function patch(p, values) {
    setBusy(p.id)
    const { error } = await supabase.from('packages').update(values).eq('id', p.id)
    setBusy(null)
    if (error) return toast.error(t('admin.saveError'))
    toast.success(t('admin.packages.saved'))
    reload()
  }

  async function remove(p) {
    if (!(await confirm(t('admin.packages.deleteConfirm', { name: loc(p, 'name', lang) }), { danger: true, confirmLabel: t('common.delete') }))) return
    setBusy(p.id)
    const { error } = await supabase.from('packages').delete().eq('id', p.id)
    setBusy(null)
    if (error) return toast.error(t('admin.saveError'))
    toast.success(t('admin.packages.deleted'))
    reload()
  }

  return (
    <>
      <PageHeader
        title={t('admin.packages.title')}
        actions={
          <Link to="/admin/packages/new" className="btn-primary btn-sm">
            <Plus className="size-4" /> {t('admin.packages.add')}
          </Link>
        }
      />
      {error ? (
        <ErrorState onRetry={reload} />
      ) : loading && !packages ? (
        <div className="flex justify-center py-16 text-plum-400"><Spinner className="size-7" /></div>
      ) : !packages?.length ? (
        <EmptyState
          icon={Gift}
          title={t('admin.packages.empty')}
          text={t('admin.packages.emptySub')}
          action={<Link to="/admin/packages/new" className="btn-primary">{t('admin.packages.add')}</Link>}
        />
      ) : (
        <ul className="grid gap-3">
          {packages.map((p) => {
            const hidden = p.components.some((c) => !c.product.is_active)
            return (
              <li key={p.id} className={`flex items-center gap-3 rounded-3xl bg-white p-3 ring-1 ring-rose-100 sm:gap-4 sm:p-4 ${busy === p.id ? 'opacity-60' : ''}`}>
                <Link to={`/admin/packages/${p.id}`} className="shrink-0">
                  <ProductImage src={p.images?.[0]?.url} alt="" className={`size-16 rounded-2xl sm:size-20 ${!p.is_active ? 'opacity-50' : ''}`} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/admin/packages/${p.id}`} className="block truncate font-medium text-plum-800 hover:underline">
                    {loc(p, 'name', lang)}
                  </Link>
                  <p className="truncate text-xs text-plum-400">
                    {p.components.map((c) => `${loc(c.product, 'name', lang)} ×${c.quantity}`).join(' · ')}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-semibold text-plum-700">
                      {formatPrice(p.package_price, lang)}
                      {p.discount_price != null && <span className="ms-1.5 text-xs font-normal text-plum-300 line-through">{formatPrice(p.price, lang)}</span>}
                    </span>
                    <span className={`text-xs ${p.stock <= 0 ? 'text-red-600' : p.stock <= 5 ? 'text-amber-700' : 'text-plum-400'}`}>
                      {t('admin.packages.available', { n: p.stock })}
                    </span>
                    {!p.is_active && <span className="rounded-full bg-cream-200 px-2 py-0.5 text-[11px] text-plum-500">{t('admin.products.inactive')}</span>}
                    {hidden && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-700">
                        <AlertTriangle className="size-3.5" /> {t('admin.packages.inactiveProduct')}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                  <button onClick={() => patch(p, { is_featured: !p.is_featured })} className={`icon-btn size-9 ${p.is_featured ? 'text-amber-500' : 'text-plum-300'}`} title={t('admin.products.featured')} aria-pressed={p.is_featured}>
                    <Star className={`size-[18px] ${p.is_featured ? 'fill-current' : ''}`} />
                  </button>
                  <button onClick={() => patch(p, { is_active: !p.is_active })} className="icon-btn size-9" title={p.is_active ? t('admin.products.active') : t('admin.products.inactive')}>
                    {p.is_active ? <Eye className="size-[18px]" /> : <EyeOff className="size-[18px] text-plum-300" />}
                  </button>
                  <Link to={`/admin/packages/${p.id}`} className="icon-btn size-9 hidden sm:inline-flex" title={t('common.edit')}>
                    <Pencil className="size-[18px]" />
                  </Link>
                  <button onClick={() => remove(p)} className="icon-btn size-9 text-red-500 hover:bg-red-50" title={t('common.delete')}>
                    <Trash2 className="size-[18px]" />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
