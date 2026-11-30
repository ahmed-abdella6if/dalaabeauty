import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MessageCircle, PhoneCall, ShieldCheck, User, MapPin, ShoppingBag, Wallet } from 'lucide-react'
import { usePaymentNote } from '../components/ui/PaymentNote'
import { toast } from 'sonner'
import { useCart } from '../context/CartContext'
import { useLang } from '../context/LanguageContext'
import { useStore } from '../context/StoreContext'
import { useSeo } from '../hooks/useSeo'
import { useCartSync } from '../hooks/useCartSync'
import { effectivePrice, formatPrice, loc, normalizeEgyptPhone } from '../lib/format'
import { calcShipping } from '../lib/shipping'
import { placeOrder } from '../lib/api'
import { track } from '../lib/analytics'
import { FreeShippingProgress } from '../components/layout/CartDrawer'
import ProductImage from '../components/product/ProductImage'
import { EmptyState, Spinner } from '../components/ui/Feedback'

const SAVED_KEY = 'dalaa.customer.v1'
const EMPTY = { name: '', phone: '', phone2: '', governorate_id: '', city: '', address: '', landmark: '', notes: '' }

function loadSaved() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVED_KEY) || '{}')
    return { ...EMPTY, ...s, notes: '' }
  } catch {
    return EMPTY
  }
}

function validate(v) {
  const e = {}
  const name = v.name.trim()
  if (!name) e.name = 'validation.nameRequired'
  else if (name.length < 2) e.name = 'validation.nameShort'
  else if (name.length > 120) e.name = 'validation.tooLong'

  if (!v.phone.trim()) e.phone = 'validation.phoneRequired'
  else if (!normalizeEgyptPhone(v.phone)) e.phone = 'validation.phoneInvalid'

  if (v.phone2.trim()) {
    const p2 = normalizeEgyptPhone(v.phone2)
    if (!p2) e.phone2 = 'validation.phone2Invalid'
    else if (p2 === normalizeEgyptPhone(v.phone)) e.phone2 = 'validation.phoneSame'
  }
  if (!v.governorate_id) e.governorate_id = 'validation.governorateRequired'
  if (v.city.trim().length < 2) e.city = 'validation.cityRequired'
  else if (v.city.length > 120) e.city = 'validation.tooLong'
  if (!v.address.trim()) e.address = 'validation.addressRequired'
  else if (v.address.trim().length < 5) e.address = 'validation.addressShort'
  else if (v.address.length > 500) e.address = 'validation.tooLong'
  if (v.landmark.length > 200) e.landmark = 'validation.tooLong'
  if (v.notes.length > 1000) e.notes = 'validation.tooLong'
  return e
}

function Field({ id, label, error, optional, children, t }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label} {optional ? <span className="font-normal text-plum-300">({t('common.optional')})</span> : <span className="text-rose-500">*</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="field-error" role="alert">
          {t(error)}
        </p>
      )}
    </div>
  )
}

export default function Checkout() {
  const { items, subtotal, clear } = useCart()
  const { lang, t } = useLang()
  const { settings, governorates } = useStore()
  const navigate = useNavigate()
  useSeo({ title: t('checkout.title'), noindex: true })
  const syncing = useCartSync()
  const paymentNote = usePaymentNote()

  const [values, setValues] = useState(loadSaved)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const governorate = governorates.find((g) => String(g.id) === String(values.governorate_id))
  const shipping = calcShipping({ governorate, settings, subtotal })
  const total = subtotal + (shipping || 0)

  const liveErrors = useMemo(() => validate(values), [values])

  function set(field) {
    return (e) => {
      const v = { ...values, [field]: e.target.value }
      setValues(v)
      if (touched[field] || errors[field]) setErrors((prev) => ({ ...prev, [field]: validate(v)[field] }))
    }
  }
  function blur(field) {
    return () => {
      setTouched((p) => ({ ...p, [field]: true }))
      setErrors((prev) => ({ ...prev, [field]: liveErrors[field] }))
    }
  }

  function inputProps(field, extra = {}) {
    return {
      id: field,
      name: field,
      value: values[field],
      onChange: set(field),
      onBlur: blur(field),
      'aria-invalid': Boolean(errors[field]),
      'aria-describedby': errors[field] ? `${field}-error` : undefined,
      className: `input ${extra.dir === 'ltr' ? 'rtl:text-right' : ''} ${errors[field] ? 'input-error' : ''}`,
      ...extra,
    }
  }

  function orderErrorMessage(err) {
    const code = String(err?.message || '').trim()
    if (code === 'OUT_OF_STOCK') {
      try {
        const d = JSON.parse(err.details)
        return t('orderErrors.OUT_OF_STOCK', { name: d[lang] || d.ar, stock: d.stock })
      } catch {
        /* fall through */
      }
    }
    const known = t(`orderErrors.${code}`)
    return known && !known.startsWith('orderErrors.') ? known : t('orderErrors.generic')
  }

  async function onSubmit(e) {
    e.preventDefault()
    if (submitting) return
    const errs = validate(values)
    setErrors(errs)
    setTouched(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, true])))
    if (Object.keys(errs).length) {
      toast.error(t('validation.fixErrors'))
      const first = document.getElementById(Object.keys(errs)[0])
      first?.focus({ preventScroll: true })
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    setSubmitting(true)
    track('begin_checkout', { value: subtotal, currency: 'EGP', items: items.length })
    try {
      const customer = {
        name: values.name.trim(),
        phone: normalizeEgyptPhone(values.phone),
        phone2: values.phone2.trim() ? normalizeEgyptPhone(values.phone2) : null,
        governorate_id: Number(values.governorate_id),
        city: values.city.trim(),
        address: values.address.trim(),
        landmark: values.landmark.trim() || null,
        notes: values.notes.trim() || null,
      }
      const result = await placeOrder(customer, items, lang)
      try {
        const { notes: _n, ...keep } = values
        localStorage.setItem(SAVED_KEY, JSON.stringify(keep))
      } catch {
        /* ignore */
      }
      sessionStorage.setItem('dalaa.lastOrder', JSON.stringify({ ...result, phone: customer.phone }))
      track('purchase', { transaction_id: result.order_number, value: Number(result.total), shipping: Number(result.shipping_fee), currency: 'EGP' })
      clear()
      navigate('/order-success', { replace: true })
    } catch (err) {
      console.error(err)
      toast.error(orderErrorMessage(err), { duration: 7000 })
    } finally {
      setSubmitting(false)
    }
  }

  if (!items.length && !submitting) {
    return (
      <div className="container-page py-10">
        <EmptyState
          icon={ShoppingBag}
          title={t('cart.empty')}
          text={t('cart.emptySub')}
          action={
            <Link to="/shop" className="btn-primary">
              {t('common.shopNow')}
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="container-page pb-16 pt-8 sm:pt-12">
      <h1 className="font-display text-4xl font-semibold text-plum-800">{t('checkout.title')}</h1>
      <p className="mt-2 flex items-center gap-2 text-sm text-plum-400">
        <MessageCircle className="size-4" /> {t('product.codNote')}
      </p>

      <form onSubmit={onSubmit} noValidate className="mt-8 grid gap-6 lg:grid-cols-[1fr_400px] lg:items-start lg:gap-8">
        <div className="flex flex-col gap-6">
          {/* contact */}
          <fieldset className="card p-5 sm:p-7">
            <legend className="sr-only">{t('checkout.contactInfo')}</legend>
            <h2 className="mb-5 flex items-center gap-2.5 font-display text-xl font-semibold text-plum-800">
              <span className="inline-flex size-9 items-center justify-center rounded-full bg-rose-100 text-plum-600">
                <User className="size-[18px]" />
              </span>
              {t('checkout.contactInfo')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field id="name" label={t('checkout.fullName')} error={errors.name} t={t}>
                  <input {...inputProps('name', { autoComplete: 'name', maxLength: 120 })} />
                </Field>
              </div>
              <Field id="phone" label={t('checkout.phone')} error={errors.phone} t={t}>
                <input {...inputProps('phone', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: '01xxxxxxxxx', dir: 'ltr', maxLength: 20 })} />
              </Field>
              <Field id="phone2" label={t('checkout.phone2')} error={errors.phone2} optional t={t}>
                <input {...inputProps('phone2', { type: 'tel', inputMode: 'tel', placeholder: '01xxxxxxxxx', dir: 'ltr', maxLength: 20 })} />
              </Field>
            </div>
          </fieldset>

          {/* address */}
          <fieldset className="card p-5 sm:p-7">
            <legend className="sr-only">{t('checkout.shippingInfo')}</legend>
            <h2 className="mb-5 flex items-center gap-2.5 font-display text-xl font-semibold text-plum-800">
              <span className="inline-flex size-9 items-center justify-center rounded-full bg-rose-100 text-plum-600">
                <MapPin className="size-[18px]" />
              </span>
              {t('checkout.shippingInfo')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="governorate_id" label={t('checkout.governorate')} error={errors.governorate_id} t={t}>
                <select {...inputProps('governorate_id')} className={`input cursor-pointer ${errors.governorate_id ? 'input-error' : ''}`}>
                  <option value="">{t('checkout.selectGovernorate')}</option>
                  {governorates.map((g) => (
                    <option key={g.id} value={g.id}>
                      {loc(g, 'name', lang)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="city" label={t('checkout.city')} error={errors.city} t={t}>
                <input {...inputProps('city', { autoComplete: 'address-level2', maxLength: 120 })} />
              </Field>
              <div className="sm:col-span-2">
                <Field id="address" label={t('checkout.address')} error={errors.address} t={t}>
                  <textarea {...inputProps('address', { rows: 2, autoComplete: 'street-address', placeholder: t('checkout.addressPlaceholder'), maxLength: 500 })} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field id="landmark" label={t('checkout.landmark')} error={errors.landmark} optional t={t}>
                  <input {...inputProps('landmark', { placeholder: t('checkout.landmarkPlaceholder'), maxLength: 200 })} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field id="notes" label={t('checkout.notes')} error={errors.notes} optional t={t}>
                  <textarea {...inputProps('notes', { rows: 3, placeholder: t('checkout.notesPlaceholder'), maxLength: 1000 })} />
                </Field>
              </div>
            </div>
          </fieldset>

          {/* payment */}
          <div className="card p-5 sm:p-7">
            <h2 className="mb-4 flex items-center gap-2.5 font-display text-xl font-semibold text-plum-800">
              <span className="inline-flex size-9 items-center justify-center rounded-full bg-rose-100 text-plum-600">
                <Wallet className="size-[18px]" />
              </span>
              {t('checkout.paymentTitle')}
            </h2>
            <p className="rounded-2xl bg-rose-50 p-4 text-[15px] leading-relaxed text-plum-700">{paymentNote}</p>
          </div>
        </div>

        {/* summary */}
        <aside className="card flex flex-col gap-4 p-5 sm:p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-xl font-semibold text-plum-800">{t('checkout.summary')}</h2>
          <ul className={`flex max-h-72 flex-col gap-3 overflow-y-auto ${syncing ? 'opacity-60' : ''}`}>
            {items.map((i) => (
              <li key={i.key} className="flex items-center gap-3">
                <div className="relative shrink-0">
                  <ProductImage src={i.image} alt="" className="size-16 rounded-2xl" />
                  <span className="absolute -end-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full bg-plum-600 text-xs font-semibold text-cream-50">
                    {i.quantity}
                  </span>
                </div>
                <span className="line-clamp-2 flex-1 text-sm font-medium text-plum-700">{loc(i, 'name', lang)}</span>
                <span className="text-sm font-semibold text-plum-800">{formatPrice(effectivePrice(i) * i.quantity, lang)}</span>
              </li>
            ))}
          </ul>
          <FreeShippingProgress subtotal={subtotal} />
          <dl className="space-y-2.5 border-t border-rose-200/70 pt-4 text-[15px]">
            <div className="flex justify-between text-plum-600">
              <dt>{t('cart.subtotal')}</dt>
              <dd className="font-medium text-plum-800">{formatPrice(subtotal, lang)}</dd>
            </div>
            <div className="flex justify-between text-plum-600">
              <dt>
                {t('cart.shipping')}
                {governorate && <span className="text-xs text-plum-400"> ({loc(governorate, 'name', lang)})</span>}
              </dt>
              <dd className="font-medium text-plum-800">
                {shipping == null ? <span className="text-sm text-plum-400">{t('checkout.selectGovFirst')}</span> : shipping === 0 ? <span className="text-emerald-700">{t('common.free')}</span> : formatPrice(shipping, lang)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-dashed border-rose-200 pt-3">
              <dt className="font-semibold text-plum-800">{t('cart.total')}</dt>
              <dd className="font-display text-2xl font-bold text-plum-700">{formatPrice(total, lang)}</dd>
            </div>
          </dl>

          <div className="flex gap-3 rounded-2xl bg-rose-50 p-3.5 text-sm leading-relaxed text-plum-700 ring-1 ring-rose-200/70">
            <PhoneCall className="mt-0.5 size-5 shrink-0 text-rose-500" strokeWidth={1.7} />
            <p>{t('checkout.whatsappNote')}</p>
          </div>

          <button type="submit" className="btn-primary w-full text-base" disabled={submitting || syncing}>
            {submitting ? (
              <>
                <Spinner /> {t('checkout.placing')}
              </>
            ) : (
              <>
                {t('checkout.placeOrder')} — {formatPrice(total, lang)}
              </>
            )}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-xs text-plum-400">
            <ShieldCheck className="size-4" /> {t('checkout.noOnlinePayment')}
          </p>
          <Link to="/returns" target="_blank" className="text-center text-xs text-plum-500 underline underline-offset-4 hover:text-plum-800">
            {t('returns.link')}
          </Link>
        </aside>
      </form>
    </div>
  )
}
