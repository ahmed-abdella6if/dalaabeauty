import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ImagePlus, Trash2, Save, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { useLang } from '../../context/LanguageContext'
import { fetchAdminPackage, fetchAdminProducts } from '../../lib/api'
import { supabase } from '../../lib/supabase'
import { effectivePrice, formatPrice, loc, slugify } from '../../lib/format'
import { Card, FormField, Toggle, uploadImage } from '../../components/admin/ui'
import ProductImage from '../../components/product/ProductImage'
import QuantitySelector from '../../components/product/QuantitySelector'
import { PageLoader, Spinner } from '../../components/ui/Feedback'

const EMPTY = {
  name_ar: '', name_en: '', slug: '', description_ar: '', description_en: '',
  image_url: '', price: '', compare_at_price: '', sort_order: '0', is_active: true, is_featured: false,
}

export default function PackageForm() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const { lang, t, isRTL } = useLang()
  const [values, setValues] = useState(EMPTY)
  const [rows, setRows] = useState([]) // [{ product_id, quantity }]
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [errors, setErrors] = useState({})
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [picker, setPicker] = useState('')
  const fileRef = useRef(null)
  const Back = isRTL ? ArrowRight : ArrowLeft

  useEffect(() => {
    Promise.all([fetchAdminProducts(), isNew ? null : fetchAdminPackage(id)])
      .then(([prods, pkg]) => {
        setProducts(prods)
        if (!isNew) {
          if (!pkg) return navigate('/admin/packages', { replace: true })
          const v = { ...EMPTY }
          for (const k of Object.keys(EMPTY)) v[k] = pkg[k] ?? EMPTY[k]
          v.price = String(pkg.price)
          v.compare_at_price = pkg.compare_at_price == null ? '' : String(pkg.compare_at_price)
          v.sort_order = String(pkg.sort_order)
          setValues(v)
          setRows((pkg.items || []).filter((i) => i.product).map((i) => ({ product_id: i.product.id, quantity: i.quantity })))
        }
      })
      .catch(() => toast.error(t('common.error')))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])
  const itemsValue = rows.reduce((sum, r) => sum + (byId.get(r.product_id) ? effectivePrice(byId.get(r.product_id)) * r.quantity : 0), 0)
  const available = rows.length
    ? Math.max(0, Math.min(...rows.map((r) => (byId.get(r.product_id)?.is_active ? Math.floor(byId.get(r.product_id).stock / r.quantity) : 0))))
    : 0
  const price = Number(values.price || 0)
  const compare = values.compare_at_price !== '' ? Number(values.compare_at_price) : itemsValue
  const saving_ = Math.max(0, compare - price)

  function set(field, value) {
    setValues((v) => {
      const next = { ...v, [field]: value }
      if (field === 'name_en' && !slugTouched) next.slug = slugify(value)
      return next
    })
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }))
  }
  const bind = (field) => ({ value: values[field] ?? '', onChange: (e) => set(field, e.target.value) })

  function addRow(productId) {
    if (!productId) return
    setRows((r) => (r.some((x) => x.product_id === productId) ? r : [...r, { product_id: productId, quantity: 1 }]))
    setPicker('')
    if (errors.rows) setErrors((e) => ({ ...e, rows: undefined }))
  }

  async function onFile(file) {
    if (!file) return
    setUploading(true)
    try {
      const { url } = await uploadImage(file, 'packages')
      set('image_url', url)
    } catch (e) {
      toast.error(e.message === 'TOO_BIG' ? t('admin.upload.tooBig') : t('admin.upload.failed'))
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  function validate() {
    const e = {}
    if (!values.name_ar.trim()) e.name_ar = t('common.required')
    if (!values.name_en.trim()) e.name_en = t('common.required')
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(values.slug)) e.slug = t('admin.products.slugHint')
    if (values.price === '' || !(Number(values.price) >= 0)) e.price = t('common.required')
    if (values.compare_at_price !== '' && !(Number(values.compare_at_price) > Number(values.price))) e.compare_at_price = t('admin.packages.compareError')
    if (!rows.length) e.rows = t('admin.packages.needItems')
    return e
  }

  async function onSubmit(e) {
    e.preventDefault()
    const errs = validate()
    setErrors(errs)
    if (Object.keys(errs).length) return toast.error(t('admin.products.required'))
    setSaving(true)
    try {
      const payload = {
        name_ar: values.name_ar.trim(),
        name_en: values.name_en.trim(),
        slug: values.slug,
        description_ar: values.description_ar?.trim() || null,
        description_en: values.description_en?.trim() || null,
        image_url: values.image_url || null,
        price: Number(values.price),
        compare_at_price: values.compare_at_price === '' ? null : Number(values.compare_at_price),
        sort_order: parseInt(values.sort_order, 10) || 0,
        is_active: values.is_active,
        is_featured: values.is_featured,
      }
      let packageId = id
      if (isNew) {
        const { data, error } = await supabase.from('packages').insert(payload).select('id').single()
        if (error) throw error
        packageId = data.id
      } else {
        const { error } = await supabase.from('packages').update(payload).eq('id', id)
        if (error) throw error
        const { error: delErr } = await supabase.from('package_items').delete().eq('package_id', id)
        if (delErr) throw delErr
      }
      const { error: itemsErr } = await supabase
        .from('package_items')
        .insert(rows.map((r) => ({ package_id: packageId, product_id: r.product_id, quantity: r.quantity })))
      if (itemsErr) throw itemsErr
      toast.success(t('admin.packages.saved'))
      navigate('/admin/packages')
    } catch (err) {
      console.error(err)
      if (err.code === '23505') {
        setErrors((x) => ({ ...x, slug: t('admin.products.slugTaken') }))
        toast.error(t('admin.products.slugTaken'))
      } else toast.error(t('admin.saveError'), { description: err.message })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <PageLoader />
  const choices = products.filter((p) => !rows.some((r) => r.product_id === p.id))

  return (
    <form onSubmit={onSubmit} noValidate>
      <Link to="/admin/packages" className="mb-4 inline-flex items-center gap-1.5 text-sm text-plum-500 hover:text-plum-800">
        <Back className="size-4" /> {t('admin.packages.title')}
      </Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold text-plum-800">{isNew ? t('admin.packages.add') : t('admin.packages.edit')}</h1>
        {!isNew && values.is_active && (
          <a href={`/package/${values.slug}`} target="_blank" rel="noopener" className="btn-ghost btn-sm">
            <ExternalLink className="size-4" /> {t('admin.viewStore')}
          </a>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="space-y-6">
          <Card title={t('admin.packages.contents')}>
            <p className="-mt-3 mb-4 text-sm text-plum-400">{t('admin.packages.contentsHint')}</p>
            {rows.length > 0 && (
              <ul className="mb-4 divide-y divide-rose-100 rounded-2xl ring-1 ring-rose-100">
                {rows.map((r) => {
                  const p = byId.get(r.product_id)
                  if (!p) return null
                  return (
                    <li key={r.product_id} className="flex flex-wrap items-center gap-3 p-3">
                      <ProductImage src={p.images?.[0]?.url} alt="" className="size-12 shrink-0 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-plum-800">{loc(p, 'name', lang)}</p>
                        <p className="text-xs text-plum-400">
                          {formatPrice(effectivePrice(p), lang)} · {t('admin.products.stock')}: {p.stock}
                          {!p.is_active && <span className="ms-2 text-amber-700">{t('admin.packages.inactiveProduct')}</span>}
                        </p>
                      </div>
                      <QuantitySelector size="sm" min={1} max={20} value={r.quantity} onChange={(q) => setRows((rs) => rs.map((x) => (x.product_id === r.product_id ? { ...x, quantity: q } : x)))} />
                      <button type="button" className="icon-btn size-9 text-red-500 hover:bg-red-50" onClick={() => setRows((rs) => rs.filter((x) => x.product_id !== r.product_id))} aria-label={t('common.delete')}>
                        <Trash2 className="size-4" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            {choices.length > 0 && (
              <label className="flex gap-2">
                <span className="sr-only">{t('admin.packages.addProduct')}</span>
                <select className={`input ${errors.rows ? 'input-error' : ''}`} value={picker} onChange={(e) => addRow(e.target.value)}>
                  <option value="">+ {t('admin.packages.addProduct')}</option>
                  {choices.map((p) => (
                    <option key={p.id} value={p.id}>
                      {loc(p, 'name', lang)} — {formatPrice(effectivePrice(p), lang)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {errors.rows && <p className="field-error">{errors.rows}</p>}
            {rows.length > 0 && (
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <div className="rounded-2xl bg-cream-50 p-3">
                  <dt className="text-xs text-plum-400">{t('admin.packages.itemsValue')}</dt>
                  <dd className="mt-1 font-semibold text-plum-800">{formatPrice(itemsValue, lang)}</dd>
                </div>
                <div className="rounded-2xl bg-cream-50 p-3">
                  <dt className="text-xs text-plum-400">{t('admin.packages.saving')}</dt>
                  <dd className="mt-1 font-semibold text-emerald-700">{formatPrice(saving_, lang)}</dd>
                </div>
                <div className="col-span-2 rounded-2xl bg-cream-50 p-3 sm:col-span-1">
                  <dt className="text-xs text-plum-400">{t('admin.products.stock')}</dt>
                  <dd className={`mt-1 font-semibold ${available <= 0 ? 'text-red-600' : 'text-plum-800'}`}>{t('admin.packages.available', { n: available })}</dd>
                </div>
              </dl>
            )}
          </Card>

          <Card title={t('admin.products.basic')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={`${t('admin.packages.nameAr')} *`} error={errors.name_ar}>
                <input className={`input ${errors.name_ar ? 'input-error' : ''}`} dir="rtl" maxLength={160} {...bind('name_ar')} />
              </FormField>
              <FormField label={`${t('admin.packages.nameEn')} *`} error={errors.name_en}>
                <input className={`input ${errors.name_en ? 'input-error' : ''}`} dir="ltr" maxLength={160} {...bind('name_en')} />
              </FormField>
              <FormField label={t('admin.packages.descAr')} className="sm:col-span-2">
                <textarea className="input" rows={3} dir="rtl" maxLength={5000} {...bind('description_ar')} />
              </FormField>
              <FormField label={t('admin.packages.descEn')} className="sm:col-span-2">
                <textarea className="input" rows={3} dir="ltr" maxLength={5000} {...bind('description_en')} />
              </FormField>
              <FormField label={t('admin.packages.image')} hint={t('admin.packages.imageHint')} className="sm:col-span-2" group>
                <div className="flex flex-wrap items-center gap-3">
                  <ProductImage src={values.image_url} alt="" className="size-24 rounded-2xl" />
                  <button type="button" className="btn-outline btn-sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                    {uploading ? <Spinner className="size-4" /> : <ImagePlus className="size-4" />} {t('admin.settings.general.upload')}
                  </button>
                  {values.image_url && (
                    <button type="button" className="btn-ghost btn-sm" onClick={() => set('image_url', '')}>
                      {t('admin.settings.general.remove')}
                    </button>
                  )}
                  <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
                </div>
              </FormField>
            </div>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-8">
          <Card title={t('admin.products.pricing')}>
            <div className="grid gap-4">
              <FormField label={`${t('admin.packages.price')} *`} error={errors.price}>
                <input type="number" min="0" step="0.01" inputMode="decimal" dir="ltr" className={`input ${errors.price ? 'input-error' : ''}`} {...bind('price')} />
              </FormField>
              <FormField label={t('admin.packages.compare')} hint={t('admin.packages.compareHint')} error={errors.compare_at_price}>
                <input type="number" min="0" step="0.01" inputMode="decimal" dir="ltr" placeholder={itemsValue ? String(itemsValue) : ''} className={`input ${errors.compare_at_price ? 'input-error' : ''}`} {...bind('compare_at_price')} />
              </FormField>
            </div>
          </Card>
          <Card title={t('admin.products.visibility')}>
            <div className="space-y-3">
              <FormField label={t('admin.products.slug')} hint={t('admin.products.slugHint')} error={errors.slug}>
                <input
                  className={`input ${errors.slug ? 'input-error' : ''}`}
                  dir="ltr"
                  value={values.slug}
                  onChange={(e) => {
                    setSlugTouched(true)
                    set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))
                  }}
                />
              </FormField>
              <FormField label={t('admin.products.sortOrder')}>
                <input type="number" step="1" dir="ltr" className="input" {...bind('sort_order')} />
              </FormField>
              <Toggle id="pkg_active" label={t('admin.packages.isActive')} checked={values.is_active} onChange={(v) => set('is_active', v)} />
              <Toggle id="pkg_featured" label={t('admin.packages.isFeatured')} checked={values.is_featured} onChange={(v) => set('is_featured', v)} />
            </div>
          </Card>
          <button type="submit" className="btn-primary w-full" disabled={saving || uploading}>
            {saving ? <Spinner /> : <Save className="size-5" />} {saving ? t('common.saving') : t('common.save')}
          </button>
        </div>
      </div>
    </form>
  )
}
