import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Save, Store, Truck, MessageCircle, Wallet, Undo2, FileText, Share2, Phone, Languages, ImagePlus, ExternalLink, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { useLang } from '../../context/LanguageContext'
import { useStore } from '../../context/StoreContext'
import { fetchGovernorates, fetchSettings } from '../../lib/api'
import { supabase } from '../../lib/supabase'
import { formatPrice, normalizeEgyptPhone } from '../../lib/format'
import { buildOrderMessage, whatsappLink, TEMPLATE_PLACEHOLDERS } from '../../lib/whatsapp'
import { Card, FormField, PageHeader, Toggle, uploadImage } from '../../components/admin/ui'
import { PageLoader, Spinner } from '../../components/ui/Feedback'
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from '../../components/ui/BrandIcons'

const TABS = [
  ['general', Store],
  ['shipping', Truck],
  ['whatsapp', MessageCircle],
  ['payment', Wallet],
  ['returns', Undo2],
  ['template', FileText],
  ['social', Share2],
  ['contact', Phone],
  ['localization', Languages],
]

export const DEFAULT_TEMPLATE =
  'أهلاً يا {customer_name} ❤️\nمعاكي فريق Dalaa Beauty.\nبنأكد معاكي تفاصيل الأوردر رقم {order_number}:\n\n{items}\n\nقيمة المنتجات: {subtotal}\nالشحن: {shipping}\nالإجمالي النهائي: {total}\n\nالعنوان: {governorate} - {city} - {address}\n\nمن فضلك أكدي لنا الطلب والعنوان عشان نبدأ في تجهيزه ❤️\nشكراً لثقتك في Dalaa Beauty.'

const SAMPLE_ORDER = {
  customer_name: 'سارة أحمد',
  order_number: 'DB-1024',
  subtotal: 335,
  shipping_fee: 60,
  total: 395,
  phone: '01012345678',
  governorate_name_ar: 'القاهرة',
  governorate_name_en: 'Cairo',
  city: 'مدينة نصر',
  address: 'شارع عباس العقاد، عمارة ١٢، الدور ٣',
  landmark: 'جنب سيتي ستارز',
  notes: '',
  language: 'ar',
}
const SAMPLE_ITEMS = [
  { product_name_ar: 'صابون مغربي بزيت الزيتون', product_name_en: 'Moroccan Olive Oil Soap', quantity: 1, line_total: 155 },
  { product_name_ar: 'دلكة', product_name_en: 'Dalaka', quantity: 1, line_total: 180 },
]

const isUrl = (u) => !u || /^https?:\/\/\S+\.\S+/i.test(u.trim())

function ImageSetting({ label, hint, value, onChange, folder, preview = 'size-24' }) {
  const { t } = useLang()
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  async function onFile(file) {
    if (!file) return
    setBusy(true)
    try {
      const { url } = await uploadImage(file, folder)
      onChange(url)
    } catch (e) {
      toast.error(e.message === 'TOO_BIG' ? t('admin.upload.tooBig') : t('admin.upload.failed'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <FormField label={label} hint={hint} group>
      <div className="flex flex-wrap items-center gap-3">
        <div className={`${preview} overflow-hidden rounded-2xl bg-cream-100 ring-1 ring-rose-100`}>
          {value ? <img src={value} alt="" className="h-full w-full object-contain" /> : <div className="bg-zellige h-full w-full" />}
        </div>
        <button type="button" className="btn-outline btn-sm" onClick={() => ref.current?.click()} disabled={busy}>
          {busy ? <Spinner className="size-4" /> : <ImagePlus className="size-4" />} {t('admin.settings.general.upload')}
        </button>
        {value && (
          <button type="button" className="btn-ghost btn-sm" onClick={() => onChange('')}>
            {t('admin.settings.general.remove')}
          </button>
        )}
        <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
    </FormField>
  )
}

export default function Settings() {
  const { lang, t } = useLang()
  const store = useStore()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'general'
  const [s, setS] = useState(null)
  const [initial, setInitial] = useState(null)
  const [govs, setGovs] = useState([])
  const [govInitial, setGovInitial] = useState([])
  const [saving, setSaving] = useState(false)
  const [bulk, setBulk] = useState('')
  const templateRef = useRef(null)

  async function load() {
    const [settings, governorates] = await Promise.all([fetchSettings(), fetchGovernorates({ includeInactive: true })])
    setS(settings)
    setInitial(settings)
    setGovs(governorates)
    setGovInitial(governorates)
  }
  useEffect(() => {
    load().catch(() => toast.error(t('common.error')))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const dirty = useMemo(() => JSON.stringify(s) !== JSON.stringify(initial) || JSON.stringify(govs) !== JSON.stringify(govInitial), [s, initial, govs, govInitial])

  useEffect(() => {
    if (!dirty) return
    const h = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  if (!s) return <PageLoader />

  const set = (k, v) => setS((prev) => ({ ...prev, [k]: v }))
  const bind = (k, extra = {}) => ({ value: s[k] ?? '', onChange: (e) => set(k, e.target.value), ...extra })

  const errors = {
    facebook_url: !isUrl(s.facebook_url) && t('admin.settings.social.invalid'),
    instagram_url: !isUrl(s.instagram_url) && t('admin.settings.social.invalid'),
    tiktok_url: !isUrl(s.tiktok_url) && t('admin.settings.social.invalid'),
    whatsapp_number: !(normalizeEgyptPhone(s.whatsapp_number) || /^\+?\d{10,15}$/.test(String(s.whatsapp_number).replace(/\s/g, ''))) && t('validation.phoneInvalid'),
    default_shipping_fee: !(Number(s.default_shipping_fee) >= 0) && t('common.required'),
  }
  const hasErrors = Object.values(errors).some(Boolean)

  async function save() {
    if (hasErrors) {
      toast.error(t('validation.fixErrors'))
      return
    }
    setSaving(true)
    try {
      const num = (v) => (v === '' || v == null ? null : Number(v))
      const payload = {
        store_name_ar: s.store_name_ar?.trim() || 'Dalaa Beauty',
        store_name_en: s.store_name_en?.trim() || 'Dalaa Beauty',
        tagline_ar: s.tagline_ar || null,
        tagline_en: s.tagline_en || null,
        announcement_ar: s.announcement_ar || null,
        announcement_en: s.announcement_en || null,
        logo_url: s.logo_url || null,
        hero_image_url: s.hero_image_url || null,
        default_shipping_fee: Number(s.default_shipping_fee) || 0,
        free_shipping_enabled: !!s.free_shipping_enabled,
        free_shipping_min: num(s.free_shipping_min),
        whatsapp_number: normalizeEgyptPhone(s.whatsapp_number) || String(s.whatsapp_number).trim(),
        whatsapp_float_enabled: !!s.whatsapp_float_enabled,
        whatsapp_template: s.whatsapp_template || DEFAULT_TEMPLATE,
        payment_note_ar: s.payment_note_ar?.trim() || null,
        payment_note_en: s.payment_note_en?.trim() || null,
        returns_policy_ar: s.returns_policy_ar?.trim() || null,
        returns_policy_en: s.returns_policy_en?.trim() || null,
        facebook_url: s.facebook_url?.trim() || '',
        instagram_url: s.instagram_url?.trim() || '',
        tiktok_url: s.tiktok_url?.trim() || '',
        contact_phone: s.contact_phone || null,
        contact_email: s.contact_email || null,
        address_ar: s.address_ar || null,
        address_en: s.address_en || null,
        working_hours_ar: s.working_hours_ar || null,
        working_hours_en: s.working_hours_en || null,
        default_language: s.default_language === 'en' ? 'en' : 'ar',
      }
      const { data, error } = await supabase.from('store_settings').update(payload).eq('id', 1).select('*').single()
      if (error) throw error

      const changed = govs.filter((g) => {
        const o = govInitial.find((x) => x.id === g.id)
        return o && (String(o.shipping_fee ?? '') !== String(g.shipping_fee ?? '') || o.is_active !== g.is_active)
      })
      for (const g of changed) {
        const { error: e2 } = await supabase
          .from('governorates')
          .update({ shipping_fee: g.shipping_fee === '' || g.shipping_fee == null ? null : Number(g.shipping_fee), is_active: g.is_active })
          .eq('id', g.id)
        if (e2) throw e2
      }
      setS(data)
      setInitial(data)
      setGovInitial(govs)
      toast.success(t('admin.settings.saved'))
      store.reload()
    } catch (e) {
      console.error(e)
      toast.error(t('admin.saveError'), { description: e.message })
    } finally {
      setSaving(false)
    }
  }

  function insertVar(key) {
    const el = templateRef.current
    const token = `{${key}}`
    const text = s.whatsapp_template || ''
    if (!el) return set('whatsapp_template', text + token)
    const start = el.selectionStart ?? text.length
    const end = el.selectionEnd ?? text.length
    set('whatsapp_template', text.slice(0, start) + token + text.slice(end))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + token.length, start + token.length)
    })
  }

  const preview = buildOrderMessage(s.whatsapp_template, SAMPLE_ORDER, SAMPLE_ITEMS)

  return (
    <>
      <PageHeader
        title={t('admin.settings.title')}
        actions={
          <button className="btn-primary btn-sm hidden sm:inline-flex" onClick={save} disabled={saving || !dirty}>
            {saving ? <Spinner className="size-4" /> : <Save className="size-4" />} {t('common.save')}
          </button>
        }
      />

      <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist">
        {TABS.map(([key, Icon]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setParams({ tab: key }, { replace: true })}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm transition ${
              tab === key ? 'bg-plum-600 text-cream-50 shadow-sm' : 'bg-white text-plum-600 ring-1 ring-rose-100 hover:ring-rose-300'
            }`}
          >
            <Icon className="size-4" /> {t(`admin.settings.tabs.${key}`)}
          </button>
        ))}
      </div>

      {tab === 'general' && (
        <Card title={t('admin.settings.tabs.general')}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t('admin.settings.general.storeNameAr')}><input className="input" dir="rtl" {...bind('store_name_ar')} /></FormField>
            <FormField label={t('admin.settings.general.storeNameEn')}><input className="input" dir="ltr" {...bind('store_name_en')} /></FormField>
            <FormField label={t('admin.settings.general.taglineAr')}><input className="input" dir="rtl" {...bind('tagline_ar')} /></FormField>
            <FormField label={t('admin.settings.general.taglineEn')}><input className="input" dir="ltr" {...bind('tagline_en')} /></FormField>
            <FormField label={t('admin.settings.general.announcementAr')}><input className="input" dir="rtl" {...bind('announcement_ar')} /></FormField>
            <FormField label={t('admin.settings.general.announcementEn')}><input className="input" dir="ltr" {...bind('announcement_en')} /></FormField>
            <ImageSetting label={t('admin.settings.general.logo')} hint={t('admin.settings.general.logoHint')} value={s.logo_url} onChange={(v) => set('logo_url', v)} folder="branding" />
            <ImageSetting label={t('admin.settings.general.hero')} hint={t('admin.settings.general.heroHint')} value={s.hero_image_url} onChange={(v) => set('hero_image_url', v)} folder="branding" preview="h-28 w-24" />
          </div>
        </Card>
      )}

      {tab === 'shipping' && (
        <div className="space-y-6">
          <Card title={t('admin.settings.tabs.shipping')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('admin.settings.shipping.default')} hint={t('admin.settings.shipping.defaultHint')} error={errors.default_shipping_fee}>
                <input type="number" min="0" step="1" dir="ltr" inputMode="decimal" className="input" {...bind('default_shipping_fee')} />
              </FormField>
              <div className="sm:col-span-2">
                <Toggle id="free" label={t('admin.settings.shipping.freeEnabled')} checked={s.free_shipping_enabled} onChange={(v) => set('free_shipping_enabled', v)} />
              </div>
              {s.free_shipping_enabled && (
                <FormField label={t('admin.settings.shipping.freeMin')} hint={t('admin.settings.shipping.freeMinHint')}>
                  <input type="number" min="0" step="1" dir="ltr" inputMode="decimal" className="input" value={s.free_shipping_min ?? ''} onChange={(e) => set('free_shipping_min', e.target.value)} />
                </FormField>
              )}
            </div>
          </Card>
          <Card
            title={t('admin.settings.shipping.governorates')}
            actions={
              <div className="flex items-center gap-2">
                <input type="number" min="0" dir="ltr" value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={t('admin.settings.shipping.bulk')} className="input min-h-10 w-40 text-sm" />
                <button type="button" className="btn-outline btn-sm" disabled={bulk === ''} onClick={() => setGovs((g) => g.map((x) => ({ ...x, shipping_fee: bulk })))}>
                  {t('admin.settings.shipping.apply')}
                </button>
              </div>
            }
          >
            <p className="-mt-2 mb-4 text-sm text-plum-400">{t('admin.settings.shipping.govHint')}</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {govs.map((g) => (
                <li key={g.id} className={`flex items-center gap-3 rounded-2xl bg-cream-50 px-3 py-2 ring-1 ring-rose-100 ${!g.is_active ? 'opacity-50' : ''}`}>
                  <label className="flex flex-1 cursor-pointer items-center gap-2.5 text-[15px] text-plum-800">
                    <input
                      type="checkbox"
                      checked={g.is_active}
                      onChange={(e) => setGovs((list) => list.map((x) => (x.id === g.id ? { ...x, is_active: e.target.checked } : x)))}
                      className="size-4 accent-plum-600"
                      aria-label={t('admin.settings.shipping.enabled')}
                    />
                    {lang === 'en' ? g.name_en : g.name_ar}
                  </label>
                  <div className="relative w-28">
                    <input
                      type="number"
                      min="0"
                      dir="ltr"
                      inputMode="decimal"
                      value={g.shipping_fee ?? ''}
                      placeholder={`${t('admin.settings.shipping.useDefault')} (${Number(s.default_shipping_fee) || 0})`}
                      onChange={(e) => setGovs((list) => list.map((x) => (x.id === g.id ? { ...x, shipping_fee: e.target.value } : x)))}
                      className="input min-h-10 px-3 text-sm placeholder:text-[11px]"
                      aria-label={`${t('admin.settings.shipping.fee')} ${g.name_en}`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {tab === 'whatsapp' && (
        <Card title={t('admin.settings.tabs.whatsapp')}>
          <div className="grid gap-4">
            <FormField label={t('admin.settings.whatsapp.number')} hint={t('admin.settings.whatsapp.numberHint')} error={errors.whatsapp_number}>
              <div className="flex gap-2">
                <input className="input" dir="ltr" inputMode="tel" {...bind('whatsapp_number')} />
                <a href={whatsappLink(s.whatsapp_number, 'Test ✓')} target="_blank" rel="noopener noreferrer" className="btn btn-sm shrink-0 bg-[#25D366] text-white">
                  <WhatsAppIcon className="size-4" /> {t('admin.settings.whatsapp.test')}
                </a>
              </div>
            </FormField>
            <Toggle id="float" label={t('admin.settings.whatsapp.float')} checked={s.whatsapp_float_enabled} onChange={(v) => set('whatsapp_float_enabled', v)} />
          </div>
        </Card>
      )}

      {tab === 'payment' && (
        <Card title={t('admin.settings.tabs.payment')}>
          <p className="-mt-2 mb-4 text-sm text-plum-400">{t('admin.settings.payment.hint')}</p>
          <div className="grid gap-4">
            <FormField label={t('admin.settings.payment.noteAr')}>
              <textarea className="input" rows={3} dir="rtl" maxLength={500} {...bind('payment_note_ar')} />
            </FormField>
            <FormField label={t('admin.settings.payment.noteEn')}>
              <textarea className="input" rows={3} dir="ltr" maxLength={500} {...bind('payment_note_en')} />
            </FormField>
          </div>
        </Card>
      )}

      {tab === 'returns' && (
        <Card title={t('admin.settings.tabs.returns')}>
          <p className="-mt-2 mb-4 text-sm text-plum-400">{t('admin.settings.returns.hint')}</p>
          <div className="grid gap-4">
            <FormField label={t('admin.settings.returns.ar')}>
              <textarea className="input leading-relaxed" rows={8} dir="rtl" maxLength={4000} {...bind('returns_policy_ar')} />
            </FormField>
            <FormField label={t('admin.settings.returns.en')}>
              <textarea className="input leading-relaxed" rows={8} dir="ltr" maxLength={4000} {...bind('returns_policy_en')} />
            </FormField>
          </div>
        </Card>
      )}

      {tab === 'template' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card
            title={t('admin.settings.template.label')}
            actions={
              <button type="button" className="btn-ghost btn-sm" onClick={() => set('whatsapp_template', DEFAULT_TEMPLATE)}>
                <RotateCcw className="size-4" /> {t('admin.settings.template.reset')}
              </button>
            }
          >
            <p className="-mt-2 mb-3 text-sm text-plum-400">{t('admin.settings.template.hint')}</p>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {TEMPLATE_PLACEHOLDERS.map((k) => (
                <button key={k} type="button" onClick={() => insertVar(k)} className="rounded-full bg-rose-100 px-3 py-1.5 text-xs text-plum-700 transition hover:bg-plum-600 hover:text-cream-50">
                  {t(`admin.settings.template.vars.${k}`)} <span dir="ltr" className="opacity-60">{`{${k}}`}</span>
                </button>
              ))}
            </div>
            <textarea ref={templateRef} rows={16} dir="auto" className="input font-sans text-sm leading-relaxed" {...bind('whatsapp_template')} />
          </Card>
          <Card title={t('admin.settings.template.preview')}>
            <div className="rounded-3xl bg-[#e5ddd5] p-4">
              <div className="ms-auto max-w-[92%] rounded-2xl rounded-se-sm bg-[#dcf8c6] p-3.5 text-sm leading-relaxed whitespace-pre-wrap text-[#111b21] shadow-sm" dir="auto">
                {preview}
              </div>
            </div>
            <p className="mt-3 text-xs text-plum-400">{formatPrice(395, lang)} · DB-1024</p>
          </Card>
        </div>
      )}

      {tab === 'social' && (
        <Card title={t('admin.settings.tabs.social')}>
          <p className="-mt-2 mb-4 text-sm text-plum-400">{t('admin.settings.social.hint')}</p>
          <div className="grid gap-4">
            {[
              ['facebook_url', FacebookIcon, 'facebook'],
              ['instagram_url', InstagramIcon, 'instagram'],
              ['tiktok_url', TikTokIcon, 'tiktok'],
            ].map(([key, Icon, label]) => (
              <FormField key={key} label={t(`admin.settings.social.${label}`)} error={errors[key]}>
                <div className="flex gap-2">
                  <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-plum-600">
                    <Icon className="size-5" />
                  </span>
                  <input className={`input ${errors[key] ? 'input-error' : ''}`} dir="ltr" type="url" placeholder="https://" {...bind(key)} />
                  {s[key] && !errors[key] && (
                    <a href={s[key]} target="_blank" rel="noopener noreferrer" className="icon-btn shrink-0" aria-label="open">
                      <ExternalLink className="size-4" />
                    </a>
                  )}
                </div>
              </FormField>
            ))}
            <FormField label="WhatsApp" error={errors.whatsapp_number}>
              <div className="flex gap-2">
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#25D366]/15 text-[#1a9e4b]">
                  <WhatsAppIcon className="size-5" />
                </span>
                <input className="input" dir="ltr" inputMode="tel" {...bind('whatsapp_number')} />
              </div>
            </FormField>
          </div>
        </Card>
      )}

      {tab === 'contact' && (
        <Card title={t('admin.settings.tabs.contact')}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t('admin.settings.contact.phone')}><input className="input" dir="ltr" inputMode="tel" {...bind('contact_phone')} /></FormField>
            <FormField label={t('admin.settings.contact.email')}><input className="input" dir="ltr" type="email" {...bind('contact_email')} /></FormField>
            <FormField label={t('admin.settings.contact.addressAr')}><input className="input" dir="rtl" {...bind('address_ar')} /></FormField>
            <FormField label={t('admin.settings.contact.addressEn')}><input className="input" dir="ltr" {...bind('address_en')} /></FormField>
            <FormField label={t('admin.settings.contact.hoursAr')}><input className="input" dir="rtl" {...bind('working_hours_ar')} /></FormField>
            <FormField label={t('admin.settings.contact.hoursEn')}><input className="input" dir="ltr" {...bind('working_hours_en')} /></FormField>
          </div>
        </Card>
      )}

      {tab === 'localization' && (
        <Card title={t('admin.settings.tabs.localization')}>
          <div className="grid gap-5">
            <FormField label={t('admin.settings.localization.defaultLang')} hint={t('admin.settings.localization.hint')} group>
              <div className="grid grid-cols-2 gap-2 sm:max-w-sm">
                {['ar', 'en'].map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => set('default_language', l)}
                    className={`min-h-12 rounded-2xl text-[15px] ring-1 transition ${s.default_language === l ? 'bg-plum-600 text-cream-50 ring-plum-600' : 'bg-cream-50 text-plum-700 ring-rose-200'}`}
                  >
                    {t(`admin.settings.localization.${l === 'ar' ? 'arabic' : 'english'}`)}
                  </button>
                ))}
              </div>
            </FormField>
          </div>
        </Card>
      )}

      {/* sticky save bar (mobile + when dirty) */}
      <div className={`fixed inset-x-0 bottom-16 z-20 px-4 transition lg:bottom-6 lg:ps-72 ${dirty ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}>
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-full bg-plum-800 py-2 ps-5 pe-2 text-sm text-cream-50 shadow-2xl">
          <span>{t('admin.unsaved')}</span>
          <button className="btn btn-sm bg-rose-400 text-plum-900 hover:bg-rose-300" onClick={save} disabled={saving}>
            {saving ? <Spinner className="size-4" /> : <Save className="size-4" />} {t('common.save')}
          </button>
        </div>
      </div>
    </>
  )
}
