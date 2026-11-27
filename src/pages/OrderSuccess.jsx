import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Check, MessageCircle, PackageCheck, Banknote, Inbox } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { useStore } from '../context/StoreContext'
import { useSeo } from '../hooks/useSeo'
import { formatPrice, loc } from '../lib/format'
import { whatsappLink } from '../lib/whatsapp'
import { WhatsAppIcon } from '../components/ui/BrandIcons'
import { Bow, Spark } from '../components/ui/Ornaments'
import { EmptyState } from '../components/ui/Feedback'

export default function OrderSuccess() {
  const { lang, t } = useLang()
  const { settings } = useStore() || {}
  useSeo({ title: t('success.title'), noindex: true })

  const order = useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem('dalaa.lastOrder') || 'null')
    } catch {
      return null
    }
  }, [])

  if (!order) {
    return (
      <EmptyState
        icon={Inbox}
        title={t('success.noOrder')}
        action={
          <Link to="/shop" className="btn-primary">
            {t('common.shopNow')}
          </Link>
        }
      />
    )
  }

  const wa = settings?.whatsapp_number || '01069113801'
  const steps = t('success.steps')
  const stepIcons = [Check, MessageCircle, PackageCheck, Banknote]
  const waMsg =
    lang === 'ar'
      ? `أهلاً Dalaa Beauty ❤️ عملت أوردر رقم ${order.order_number} باسم ${order.customer_name}`
      : `Hello Dalaa Beauty ❤️ I placed order ${order.order_number} under the name ${order.customer_name}`

  return (
    <div className="relative overflow-hidden pb-20">
      <div className="bg-zellige absolute inset-x-0 top-0 h-80 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden="true" />
      <div className="container-page relative max-w-2xl pt-10 sm:pt-16">
        <div className="flex flex-col items-center text-center animate-fade-up">
          <div className="relative">
            <div className="arch flex h-28 w-24 items-end justify-center bg-rose-200 pb-6">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-plum-600 text-cream-50 shadow-lg">
                <Check className="size-7" strokeWidth={2.5} />
              </span>
            </div>
            <Bow className="absolute -bottom-3 -start-8 w-16 text-plum-500" />
            <Spark className="absolute -end-4 -top-2 size-6 text-rose-400 animate-float" />
          </div>
          <h1 className="mt-7 font-display text-3xl font-semibold leading-snug text-plum-800 sm:text-4xl">{t('success.title')}</h1>
          <p className="mt-3 max-w-lg text-pretty leading-relaxed text-plum-600">{t('success.message')}</p>

          <div className="mt-6 inline-flex flex-col items-center rounded-3xl border border-dashed border-rose-300 bg-cream-50 px-8 py-4">
            <span className="text-xs uppercase tracking-wider text-plum-400">{t('success.orderNumber')}</span>
            <span className="mt-1 font-display text-3xl font-bold tracking-wide text-plum-700" dir="ltr">
              {order.order_number}
            </span>
          </div>

          <p className="mt-5 flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-start text-sm text-amber-900 ring-1 ring-amber-200">
            <MessageCircle className="mt-0.5 size-4 shrink-0" /> {t('success.notConfirmed')} {t('success.keepPhone')}
          </p>
        </div>

        {/* timeline */}
        <ol className="mt-10 grid grid-cols-4 gap-2">
          {steps.map((s, i) => {
            const Icon = stepIcons[i]
            return (
              <li key={s} className="flex flex-col items-center gap-2 text-center">
                <span className={`inline-flex size-11 items-center justify-center rounded-full ${i === 0 ? 'bg-plum-600 text-cream-50' : 'bg-rose-100 text-plum-500'}`}>
                  <Icon className="size-5" strokeWidth={1.8} />
                </span>
                <span className="text-[11.5px] leading-tight text-plum-600 sm:text-xs">{s}</span>
              </li>
            )
          })}
        </ol>

        {/* summary */}
        <div className="card mt-10 p-5 sm:p-7">
          <ul className="divide-y divide-rose-100">
            {order.items?.map((it) => (
              <li key={it.product_id} className="flex items-center justify-between gap-3 py-3 text-[15px]">
                <span className="text-plum-700">
                  {lang === 'en' ? it.name_en : it.name_ar} <span className="text-plum-400">× {it.quantity}</span>
                </span>
                <span className="font-medium text-plum-800">{formatPrice(it.line_total, lang)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-2 border-t border-rose-200 pt-4 text-[15px]">
            <div className="flex justify-between text-plum-600">
              <dt>{t('cart.subtotal')}</dt>
              <dd>{formatPrice(order.subtotal, lang)}</dd>
            </div>
            <div className="flex justify-between text-plum-600">
              <dt>
                {t('cart.shipping')} <span className="text-xs text-plum-400">({lang === 'en' ? order.governorate_en : order.governorate_ar})</span>
              </dt>
              <dd>{Number(order.shipping_fee) === 0 ? t('common.free') : formatPrice(order.shipping_fee, lang)}</dd>
            </div>
            <div className="flex items-baseline justify-between pt-2">
              <dt className="font-semibold text-plum-800">{t('cart.total')}</dt>
              <dd className="font-display text-2xl font-bold text-plum-700">{formatPrice(order.total, lang)}</dd>
            </div>
            <div className="flex justify-between pt-1 text-sm text-plum-500">
              <dt>{t('checkout.paymentMethod')}</dt>
              <dd>{t('success.payment')}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <a href={whatsappLink(wa, waMsg)} target="_blank" rel="noopener noreferrer" className="btn bg-[#25D366] text-white hover:bg-[#1fb956]">
            <WhatsAppIcon className="size-5" /> {t('success.contactUs')}
          </a>
          <Link to="/shop" className="btn-outline">
            {t('success.continue')}
          </Link>
        </div>
        <p className="mt-6 text-center text-sm text-plum-400">{loc(settings, 'tagline', lang)}</p>
      </div>
    </div>
  )
}
