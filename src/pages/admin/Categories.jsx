import { useRef, useState } from 'react'
import { Plus, Pencil, Trash2, X, ImagePlus, FolderOpen } from 'lucide-react'
import { toast } from 'sonner'
import { useLang } from '../../context/LanguageContext'
import { useStore } from '../../context/StoreContext'
import { useAsync } from '../../hooks/useAsync'
import { fetchCategories, fetchAdminProducts } from '../../lib/api'
import { supabase } from '../../lib/supabase'
import { loc, slugify } from '../../lib/format'
import { FormField, PageHeader, Toggle, useConfirm, uploadImage } from '../../components/admin/ui'
import ProductImage from '../../components/product/ProductImage'
import { EmptyState, ErrorState, Spinner } from '../../components/ui/Feedback'

const EMPTY = { name_ar: '', name_en: '', description_ar: '', description_en: '', slug: '', image_url: '', sort_order: 0, is_active: true }

function Editor({ initial, onClose, onSaved }) {
  const { t } = useLang()
  const [v, setV] = useState({ ...EMPTY, ...initial })
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [err, setErr] = useState({})
  const fileRef = useRef(null)
  const isNew = !initial?.id
  const bind = (k) => ({ value: v[k] ?? '', onChange: (e) => setV((s) => ({ ...s, [k]: e.target.value, ...(k === 'name_en' && isNew ? { slug: slugify(e.target.value) } : {}) })) })

  async function save(e) {
    e.preventDefault()
    const errors = {}
    if (!v.name_ar.trim()) errors.name_ar = t('common.required')
    if (!v.name_en.trim()) errors.name_en = t('common.required')
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.slug)) errors.slug = t('admin.products.slugHint')
    setErr(errors)
    if (Object.keys(errors).length) return
    setSaving(true)
    const payload = {
      name_ar: v.name_ar.trim(),
      name_en: v.name_en.trim(),
      description_ar: v.description_ar?.trim() || null,
      description_en: v.description_en?.trim() || null,
      slug: v.slug,
      image_url: v.image_url || null,
      sort_order: parseInt(v.sort_order, 10) || 0,
      is_active: v.is_active,
    }
    const { error } = isNew ? await supabase.from('categories').insert(payload) : await supabase.from('categories').update(payload).eq('id', initial.id)
    setSaving(false)
    if (error) {
      if (error.code === '23505') setErr({ slug: t('admin.products.slugTaken') })
      return toast.error(t('admin.saveError'))
    }
    toast.success(t('admin.categories.saved'))
    onSaved()
  }

  async function onFile(file) {
    if (!file) return
    setUploading(true)
    try {
      const { url } = await uploadImage(file, 'categories')
      setV((s) => ({ ...s, image_url: url }))
    } catch (e) {
      toast.error(e.message === 'TOO_BIG' ? t('admin.upload.tooBig') : t('admin.upload.failed'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-plum-900/40 backdrop-blur-sm" onClick={onClose} />
      <form onSubmit={save} className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl animate-fade-up sm:rounded-3xl sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-plum-800">{isNew ? t('admin.categories.add') : t('common.edit')}</h2>
          <button type="button" onClick={onClose} className="icon-btn -me-2" aria-label={t('common.close')}>
            <X className="size-5" />
          </button>
        </div>
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={`${t('admin.categories.nameAr')} *`} error={err.name_ar}>
              <input className="input" dir="rtl" {...bind('name_ar')} />
            </FormField>
            <FormField label={`${t('admin.categories.nameEn')} *`} error={err.name_en}>
              <input className="input" dir="ltr" {...bind('name_en')} />
            </FormField>
          </div>
          <FormField label={t('admin.categories.descAr')}>
            <textarea className="input" rows={2} dir="rtl" {...bind('description_ar')} />
          </FormField>
          <FormField label={t('admin.categories.descEn')}>
            <textarea className="input" rows={2} dir="ltr" {...bind('description_en')} />
          </FormField>
          <div className="grid grid-cols-[1fr_110px] gap-4">
            <FormField label={t('admin.categories.slug')} error={err.slug}>
              <input className="input" dir="ltr" value={v.slug} onChange={(e) => setV((s) => ({ ...s, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))} />
            </FormField>
            <FormField label={t('admin.products.sortOrder')}>
              <input className="input" type="number" dir="ltr" {...bind('sort_order')} />
            </FormField>
          </div>
          <FormField label={t('admin.categories.image')} group>
            <div className="flex items-center gap-3">
              <ProductImage src={v.image_url} alt="" className="size-20 rounded-2xl" />
              <button type="button" className="btn-outline btn-sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                {uploading ? <Spinner className="size-4" /> : <ImagePlus className="size-4" />} {t('admin.settings.general.upload')}
              </button>
              {v.image_url && (
                <button type="button" className="btn-ghost btn-sm" onClick={() => setV((s) => ({ ...s, image_url: '' }))}>
                  {t('admin.settings.general.remove')}
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
            </div>
          </FormField>
          <Toggle id="cat-active" label={t('admin.categories.active')} checked={v.is_active} onChange={(x) => setV((s) => ({ ...s, is_active: x }))} />
        </div>
        <button type="submit" className="btn-primary mt-6 w-full" disabled={saving || uploading}>
          {saving ? <Spinner /> : t('common.save')}
        </button>
      </form>
    </div>
  )
}

export default function Categories() {
  const { lang, t } = useLang()
  const confirm = useConfirm()
  const store = useStore()
  const { data, loading, error, reload } = useAsync(() => Promise.all([fetchCategories(), fetchAdminProducts()]), [])
  const [editing, setEditing] = useState(null)
  const [cats, products] = data || [[], []]

  async function remove(c) {
    if (!(await confirm(t('admin.categories.deleteConfirm', { name: loc(c, 'name', lang) }), { danger: true, confirmLabel: t('common.delete') }))) return
    const { error } = await supabase.from('categories').delete().eq('id', c.id)
    if (error) return toast.error(t('admin.saveError'))
    toast.success(t('admin.categories.deleted'))
    reload()
    store.reload()
  }

  return (
    <>
      <PageHeader
        title={t('admin.categories.title')}
        actions={
          <button className="btn-primary btn-sm" onClick={() => setEditing({})}>
            <Plus className="size-4" /> {t('admin.categories.add')}
          </button>
        }
      />
      {error ? (
        <ErrorState onRetry={reload} />
      ) : loading && !data ? (
        <div className="flex justify-center py-16 text-plum-400"><Spinner className="size-7" /></div>
      ) : !cats.length ? (
        <EmptyState icon={FolderOpen} title={t('admin.categories.empty')} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {cats.map((c) => (
            <li key={c.id} className={`flex items-center gap-4 rounded-3xl bg-white p-4 ring-1 ring-rose-100 ${!c.is_active ? 'opacity-60' : ''}`}>
              <ProductImage src={c.image_url} alt="" className="size-16 shrink-0 rounded-2xl" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-plum-800">{loc(c, 'name', lang)}</p>
                <p className="truncate text-xs text-plum-400">{loc(c, 'name', lang === 'ar' ? 'en' : 'ar')} · /{c.slug}</p>
                <p className="mt-1 text-xs text-rose-600">{t('admin.categories.products', { n: products.filter((p) => p.category_id === c.id).length })}</p>
              </div>
              <button className="icon-btn size-9" onClick={() => setEditing(c)} aria-label={t('common.edit')}>
                <Pencil className="size-[18px]" />
              </button>
              <button className="icon-btn size-9 text-red-500 hover:bg-red-50" onClick={() => remove(c)} aria-label={t('common.delete')}>
                <Trash2 className="size-[18px]" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <Editor
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
            store.reload()
          }}
        />
      )}
    </>
  )
}
