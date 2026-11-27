import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ImagePlus, Trash2, Star, Save, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { useLang } from '../../context/LanguageContext'
import { fetchAdminProduct, fetchCategories } from '../../lib/api'
import { supabase } from '../../lib/supabase'
import { slugify } from '../../lib/format'
import { Card, FormField, Toggle, uploadImage, removeStorageFile } from '../../components/admin/ui'
import ProductImage from '../../components/product/ProductImage'
import { PageLoader, Spinner } from '../../components/ui/Feedback'

const EMPTY = {
  name_ar: '', name_en: '', slug: '', category_id: '',
  short_description_ar: '', short_description_en: '',
  description_ar: '', description_en: '',
  usage_ar: '', usage_en: '', ingredients_ar: '', ingredients_en: '',
  size_ar: '', size_en: '',
  price: '', discount_price: '', stock: '0', sort_order: '0',
  is_active: true, is_featured: false,
}

const TEXT_FIELDS = ['short_description', 'description', 'usage', 'ingredients', 'size']

export default function ProductForm() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const { t, isRTL } = useLang()
  const [values, setValues] = useState(EMPTY)
  const [images, setImages] = useState([]) // {id?, url, storage_path, sort_order, _new?}
  const [removed, setRemoved] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(0)
  const [errors, setErrors] = useState({})
  const [tab, setTab] = useState('ar')
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const fileRef = useRef(null)
  const Back = isRTL ? ArrowRight : ArrowLeft

  useEffect(() => {
    fetchCategories().then(setCategories).catch(console.error)
    if (isNew) return
    fetchAdminProduct(id)
      .then((p) => {
        if (!p) return navigate('/admin/products', { replace: true })
        const v = { ...EMPTY }
        for (const k of Object.keys(EMPTY)) v[k] = p[k] ?? EMPTY[k]
        v.price = String(p.price)
        v.discount_price = p.discount_price == null ? '' : String(p.discount_price)
        v.stock = String(p.stock)
        v.sort_order = String(p.sort_order)
        v.category_id = p.category_id || ''
        setValues(v)
        setImages(p.images || [])
      })
      .catch(() => toast.error(t('common.error')))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  function set(field, value) {
    setValues((v) => {
      const next = { ...v, [field]: value }
      if (field === 'name_en' && !slugTouched) next.slug = slugify(value)
      return next
    })
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }))
  }
  const bind = (field) => ({ value: values[field] ?? '', onChange: (e) => set(field, e.target.value) })

  async function onFiles(files) {
    const list = Array.from(files || [])
    if (!list.length) return
    setUploading((n) => n + list.length)
    for (const file of list) {
      try {
        const { url, path } = await uploadImage(file, 'products')
        setImages((imgs) => [...imgs, { url, storage_path: path, _new: true }])
      } catch (e) {
        console.error(e)
        toast.error(e.message === 'TOO_BIG' ? t('admin.upload.tooBig') : t('admin.upload.failed'), { description: file.name })
      } finally {
        setUploading((n) => n - 1)
      }
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  function removeImage(idx) {
    setImages((imgs) => {
      const img = imgs[idx]
      setRemoved((r) => [...r, img])
      return imgs.filter((_, i) => i !== idx)
    })
  }
  function makeMain(idx) {
    setImages((imgs) => [imgs[idx], ...imgs.filter((_, i) => i !== idx)])
  }

  function validate() {
    const e = {}
    if (!values.name_ar.trim()) e.name_ar = t('common.required')
    if (!values.name_en.trim()) e.name_en = t('common.required')
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(values.slug)) e.slug = t('admin.products.slugHint')
    const price = Number(values.price)
    if (values.price === '' || !(price >= 0)) e.price = t('common.required')
    if (values.discount_price !== '' && !(Number(values.discount_price) >= 0 && Number(values.discount_price) < price)) e.discount_price = t('admin.products.discountError')
    if (!(Number(values.stock) >= 0) || !Number.isInteger(Number(values.stock))) e.stock = t('common.required')
    return e
  }

  async function onSubmit(e) {
    e.preventDefault()
    const errs = validate()
    setErrors(errs)
    if (Object.keys(errs).length) {
      toast.error(t('admin.products.required'))
      if (errs.name_ar || TEXT_FIELDS.some((f) => errs[`${f}_ar`])) setTab('ar')
      else if (errs.name_en) setTab('en')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name_ar: values.name_ar.trim(),
        name_en: values.name_en.trim(),
        slug: values.slug,
        category_id: values.category_id || null,
        price: Number(values.price),
        discount_price: values.discount_price === '' ? null : Number(values.discount_price),
        stock: Math.max(0, parseInt(values.stock, 10) || 0),
        sort_order: parseInt(values.sort_order, 10) || 0,
        is_active: values.is_active,
        is_featured: values.is_featured,
      }
      for (const f of TEXT_FIELDS) {
        payload[`${f}_ar`] = values[`${f}_ar`]?.trim() || null
        payload[`${f}_en`] = values[`${f}_en`]?.trim() || null
      }

      let productId = id
      if (isNew) {
        const { data, error } = await supabase.from('products').insert(payload).select('id').single()
        if (error) throw error
        productId = data.id
      } else {
        const { error } = await supabase.from('products').update(payload).eq('id', id)
        if (error) throw error
      }

      // images: delete removed, upsert order
      const removedIds = removed.filter((r) => r.id).map((r) => r.id)
      if (removedIds.length) {
        const { error } = await supabase.from('product_images').delete().in('id', removedIds)
        if (error) throw error
      }
      await Promise.all(removed.map((r) => removeStorageFile(r.storage_path)))

      for (let i = 0; i < images.length; i++) {
        const img = images[i]
        if (img.id) {
          if (img.sort_order !== i) {
            const { error } = await supabase.from('product_images').update({ sort_order: i }).eq('id', img.id)
            if (error) throw error
          }
        } else {
          const { error } = await supabase.from('product_images').insert({ product_id: productId, url: img.url, storage_path: img.storage_path, sort_order: i })
          if (error) throw error
        }
      }

      toast.success(t('admin.products.saved'))
      navigate('/admin/products')
    } catch (err) {
      console.error(err)
      if (err.code === '23505') {
        setErrors((e) => ({ ...e, slug: t('admin.products.slugTaken') }))
        toast.error(t('admin.products.slugTaken'))
      } else toast.error(t('admin.saveError'), { description: err.message })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <PageLoader />

  const L = tab // 'ar' | 'en'
  const cap = L === 'ar' ? 'Ar' : 'En'

  return (
    <form onSubmit={onSubmit} noValidate>
      <Link to="/admin/products" className="mb-4 inline-flex items-center gap-1.5 text-sm text-plum-500 hover:text-plum-800">
        <Back className="size-4" /> {t('admin.products.title')}
      </Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold text-plum-800">{isNew ? t('admin.products.add') : t('admin.products.edit')}</h1>
        {!isNew && values.is_active && (
          <a href={`/product/${values.slug}`} target="_blank" rel="noopener" className="btn-ghost btn-sm">
            <ExternalLink className="size-4" /> {t('admin.viewStore')}
          </a>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="space-y-6">
          <Card
            title={t('admin.products.basic')}
            actions={
              <div className="inline-flex rounded-full bg-cream-100 p-1 text-sm" role="tablist">
                {['ar', 'en'].map((l) => (
                  <button
                    key={l}
                    type="button"
                    role="tab"
                    aria-selected={tab === l}
                    onClick={() => setTab(l)}
                    className={`rounded-full px-4 py-1.5 transition ${tab === l ? 'bg-plum-600 text-cream-50' : 'text-plum-600'} ${
                      (l === 'ar' ? errors.name_ar : errors.name_en) ? 'ring-2 ring-red-400' : ''
                    }`}
                  >
                    {l === 'ar' ? t('admin.products.arabicTab') : t('admin.products.englishTab')}
                  </button>
                ))}
              </div>
            }
          >
            <div className="grid gap-4" dir={L === 'ar' ? 'rtl' : 'ltr'} key={L}>
              <FormField label={`${t(`admin.products.name${cap}`)} *`} error={errors[`name_${L}`]}>
                <input className={`input ${errors[`name_${L}`] ? 'input-error' : ''}`} maxLength={160} {...bind(`name_${L}`)} />
              </FormField>
              <FormField label={t(`admin.products.short${cap}`)}>
                <input className="input" maxLength={300} {...bind(`short_description_${L}`)} />
              </FormField>
              <FormField label={t(`admin.products.desc${cap}`)}>
                <textarea className="input" rows={5} maxLength={5000} {...bind(`description_${L}`)} />
              </FormField>
              <FormField label={t(`admin.products.usage${cap}`)}>
                <textarea className="input" rows={3} maxLength={3000} {...bind(`usage_${L}`)} />
              </FormField>
              <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
                <FormField label={t(`admin.products.ingredients${cap}`)}>
                  <textarea className="input" rows={2} maxLength={3000} {...bind(`ingredients_${L}`)} />
                </FormField>
                <FormField label={t(`admin.products.size${cap}`)}>
                  <input className="input" maxLength={60} {...bind(`size_${L}`)} />
                </FormField>
              </div>
            </div>
          </Card>

          <Card title={t('admin.products.images')}>
            <p className="-mt-3 mb-4 text-sm text-plum-400">{t('admin.products.imagesHint')}</p>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {images.map((img, i) => (
                <li key={img.id || img.url} className={`group relative overflow-hidden rounded-2xl ring-2 ${i === 0 ? 'ring-plum-500' : 'ring-transparent'}`}>
                  <ProductImage src={img.url} alt="" className="aspect-square" />
                  {i === 0 && <span className="absolute start-1.5 top-1.5 rounded-full bg-plum-600 px-2 py-0.5 text-[10px] text-cream-50">★</span>}
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-plum-900/70 p-1.5">
                    {i !== 0 ? (
                      <button type="button" onClick={() => makeMain(i)} className="inline-flex size-8 items-center justify-center rounded-full bg-white/90 text-plum-700" title={t('admin.products.makeMain')}>
                        <Star className="size-4" />
                      </button>
                    ) : <span />}
                    <button type="button" onClick={() => removeImage(i)} className="inline-flex size-8 items-center justify-center rounded-full bg-white/90 text-red-600" title={t('admin.products.removeImage')}>
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
              {Array.from({ length: uploading }).map((_, i) => (
                <li key={`u${i}`} className="skeleton flex aspect-square items-center justify-center text-plum-400">
                  <Spinner />
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    onFiles(e.dataTransfer.files)
                  }}
                  className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-rose-300 bg-rose-50 text-plum-500 transition hover:border-plum-500 hover:text-plum-700"
                >
                  <ImagePlus className="size-6" />
                  <span className="text-xs">{uploading ? t('admin.products.uploading') : t('admin.products.upload')}</span>
                </button>
                <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
              </li>
            </ul>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-8">
          <Card title={t('admin.products.pricing')}>
            <div className="grid grid-cols-2 gap-4">
              <FormField label={`${t('admin.products.priceLabel')} *`} error={errors.price}>
                <input type="number" min="0" step="0.01" inputMode="decimal" dir="ltr" className={`input ${errors.price ? 'input-error' : ''}`} {...bind('price')} />
              </FormField>
              <FormField label={t('admin.products.discountLabel')} error={errors.discount_price}>
                <input type="number" min="0" step="0.01" inputMode="decimal" dir="ltr" className={`input ${errors.discount_price ? 'input-error' : ''}`} {...bind('discount_price')} />
              </FormField>
              <FormField label={`${t('admin.products.stockLabel')} *`} error={errors.stock}>
                <input type="number" min="0" step="1" inputMode="numeric" dir="ltr" className={`input ${errors.stock ? 'input-error' : ''}`} {...bind('stock')} />
              </FormField>
              <FormField label={t('admin.products.sortOrder')}>
                <input type="number" step="1" inputMode="numeric" dir="ltr" className="input" {...bind('sort_order')} />
              </FormField>
            </div>
          </Card>

          <Card title={t('admin.products.visibility')}>
            <div className="space-y-3">
              <FormField label={t('admin.products.category')}>
                <select className="input" {...bind('category_id')}>
                  <option value="">{t('admin.products.noCategory')}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_ar} / {c.name_en}
                    </option>
                  ))}
                </select>
              </FormField>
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
              <Toggle id="is_active" label={t('admin.products.isActive')} checked={values.is_active} onChange={(v) => set('is_active', v)} />
              <Toggle id="is_featured" label={t('admin.products.isFeatured')} checked={values.is_featured} onChange={(v) => set('is_featured', v)} />
            </div>
          </Card>

          <button type="submit" className="btn-primary w-full" disabled={saving || uploading > 0}>
            {saving ? <Spinner /> : <Save className="size-5" />} {saving ? t('common.saving') : t('common.save')}
          </button>
        </div>
      </div>
    </form>
  )
}
