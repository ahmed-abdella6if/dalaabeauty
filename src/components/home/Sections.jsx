import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Leaf, Gift, Truck, PhoneCall, Quote, Star, Phone, Mail, Clock, MapPin } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { useStore } from '../../context/StoreContext'
import { loc } from '../../lib/format'
import { whatsappLink } from '../../lib/whatsapp'
import { SectionHeading, Spark, Bow } from '../ui/Ornaments'
import { WhatsAppIcon } from '../ui/BrandIcons'
import SocialLinks, { useSocialLinks } from '../layout/SocialLinks'
import ProductImage from '../product/ProductImage'

function useArrow() {
  const { isRTL } = useLang()
  return isRTL ? ArrowLeft : ArrowRight
}

export function ViewAllLink({ to = '/shop' }) {
  const { t } = useLang()
  const Arrow = useArrow()
  return (
    <Link to={to} className="group inline-flex items-center gap-1.5 text-sm font-medium text-plum-600 transition hover:text-plum-800">
      {t('common.viewAll')}
      <Arrow className="size-4 transition group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
    </Link>
  )
}

/* ------------------------------------------------------------ Categories */
export function CategoriesSection({ products }) {
  const { lang, t } = useLang()
  const { categories } = useStore() || {}
  if (!categories?.length) return null
  const firstImage = (catId) => products?.find((p) => p.category_id === catId && p.images?.length)?.images[0].url
  const count = (catId) => products?.filter((p) => p.category_id === catId).length || 0

  return (
    <section id="categories" className="scroll-mt-24 py-16 sm:py-20">
      <div className="container-page">
        <SectionHeading eyebrow={t('sections.categoriesEyebrow')} title={t('sections.categoriesTitle')} />
        <div className="mt-10 grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-3">
          {categories.map((c, i) => (
            <Link
              key={c.id}
              to={`/shop?category=${c.slug}`}
              className={`group relative overflow-hidden rounded-[2rem] bg-rose-100 ${i === 0 ? 'col-span-2 lg:col-span-1' : ''}`}
            >
              <ProductImage
                src={c.image_url || firstImage(c.id)}
                alt={loc(c, 'name', lang)}
                className={`${i === 0 ? 'aspect-[16/10] lg:aspect-[4/5]' : 'aspect-[4/5]'} transition duration-700 group-hover:scale-105`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-plum-900/75 via-plum-900/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
                <h3 className="font-display text-xl font-semibold text-cream-50 sm:text-2xl">{loc(c, 'name', lang)}</h3>
                {c.description_ar && (
                  <p className="mt-1 line-clamp-2 hidden text-sm text-cream-100/85 sm:block">{loc(c, 'description', lang)}</p>
                )}
                <span className="mt-2 inline-flex items-center gap-1.5 text-xs text-rose-200">
                  <Spark className="size-3" /> {t('shop.results', { n: count(c.id) })}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------ Why */
export function WhySection() {
  const { t } = useLang()
  const items = t('why')
  const icons = [Leaf, Gift, Truck, PhoneCall]
  return (
    <section id="why" className="scroll-mt-24 bg-cream-50 py-16 sm:py-20">
      <div className="container-page">
        <SectionHeading eyebrow={t('sections.whyEyebrow')} title={t('sections.whyTitle')} />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {items.map((item, i) => {
            const Icon = icons[i]
            return (
              <div
                key={item.title}
                className="group relative flex gap-4 rounded-3xl border border-rose-200/70 bg-cream-100 p-5 transition duration-500 hover:-translate-y-1 hover:border-rose-300 hover:shadow-[0_20px_40px_-28px_rgba(122,68,80,0.6)] lg:flex-col lg:p-7"
              >
                <span className="arch inline-flex h-14 w-12 shrink-0 items-end justify-center bg-rose-200/70 pb-2.5 text-plum-600 transition group-hover:bg-plum-600 group-hover:text-cream-50">
                  <Icon className="size-5" strokeWidth={1.7} />
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-plum-800 lg:text-xl">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-plum-500">{item.text}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------ Hammam promo */
export function HammamPromo() {
  const { lang, t } = useLang()
  const Arrow = useArrow()
  const steps = t('ritual.steps').map((s) => s.title)
  return (
    <section id="hammam" className="scroll-mt-24 py-16 sm:py-20">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-[2.25rem] bg-plum-700 px-5 py-12 text-cream-50 sm:px-10 lg:px-16 lg:py-16">
          <div className="bg-zellige-light absolute inset-0" aria-hidden="true" />
          <div className="absolute -bottom-24 -end-24 size-80 rounded-full bg-rose-400/25 blur-3xl" aria-hidden="true" />
          <Bow className="absolute end-6 top-6 w-16 text-rose-300/70 sm:w-20" />
          <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <span className="eyebrow text-rose-300">
                <Spark className="size-3.5" /> {t('promo.eyebrow')}
              </span>
              <h2 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">{t('promo.title')}</h2>
              <p className="mt-4 max-w-lg leading-relaxed text-cream-100/80">{t('promo.text')}</p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link to="/hammam-ritual" className="btn-rose">
                  {t('ritual.cta')} <Arrow className="size-4" />
                </Link>
                <Link to="/packages" className="btn border border-cream-50/30 text-cream-50 hover:bg-cream-50/10">
                  {t('promo.cta')}
                </Link>
              </div>
            </div>
            <ol className="relative space-y-3">
              {steps.map((s, i) => (
                <li key={s} className="flex items-center gap-4 rounded-2xl bg-cream-50/8 p-3 ring-1 ring-cream-50/10 backdrop-blur-sm transition hover:bg-cream-50/12">
                  <span className="arch inline-flex h-11 w-9 shrink-0 items-end justify-center bg-rose-400 pb-1.5 font-display text-lg font-semibold text-plum-900">
                    {(i + 1).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                  </span>
                  <span className="text-[15px] text-cream-50/95">{s}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------ Testimonials */
export function Testimonials() {
  const { t } = useLang()
  const items = t('testimonials')
  return (
    <section className="overflow-hidden bg-rose-50 py-16 sm:py-20">
      <div className="container-page">
        <SectionHeading eyebrow={t('sections.testimonialsEyebrow')} title={t('sections.testimonialsTitle')} />
        <div className="no-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-4 lg:gap-6">
          {items.map((item) => (
            <figure key={item.name} className="relative flex w-[82%] shrink-0 snap-start flex-col rounded-3xl bg-cream-50 p-6 shadow-[0_16px_40px_-30px_rgba(122,68,80,0.7)] md:w-auto">
              <Quote className="size-7 text-rose-300 rtl:-scale-x-100" strokeWidth={1.5} />
              <div className="mt-3 flex gap-0.5 text-gold-400" aria-label="5/5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="size-4 fill-current" />
                ))}
              </div>
              <blockquote className="mt-3 flex-1 leading-relaxed text-plum-600">{item.text}</blockquote>
              <figcaption className="mt-5 flex items-center gap-3 border-t border-rose-100 pt-4">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-rose-200 font-display text-lg font-semibold text-plum-700">
                  {item.name.trim()[0]}
                </span>
                <span className="text-sm font-medium text-plum-700">{item.name}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------ Social */
export function SocialSection() {
  const { t } = useLang()
  const links = useSocialLinks()
  if (!links.length) return null
  return (
    <section className="py-16 sm:py-20">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-[2.25rem] border border-rose-200 bg-cream-50 px-6 py-12 text-center sm:px-12">
          <div className="bg-zellige absolute inset-0 opacity-50" aria-hidden="true" />
          <div className="relative flex flex-col items-center">
            <img src="/logo-mark.png" alt="" className="h-14 w-auto" loading="lazy" />
            <SectionHeading className="mt-4" eyebrow={t('sections.socialEyebrow')} title={t('sections.socialTitle')} subtitle={t('sections.socialSub')} />
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {links.map(({ key, label, href, Icon }) => (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-rose-200 bg-cream-100 px-5 text-plum-700 transition duration-300 hover:-translate-y-0.5 hover:border-plum-600 hover:bg-plum-600 hover:text-cream-50"
                >
                  <Icon className="size-5" />
                  <span className="text-sm font-medium">{label}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------ Contact */
export function ContactSection() {
  const { lang, t } = useLang()
  const { settings } = useStore() || {}
  const wa = settings?.whatsapp_number || '01069113801'
  const rows = [
    settings?.contact_phone && { Icon: Phone, label: t('contact.phone'), value: settings.contact_phone, href: `tel:${settings.contact_phone}`, ltr: true },
    settings?.contact_email && { Icon: Mail, label: t('contact.email'), value: settings.contact_email, href: `mailto:${settings.contact_email}`, ltr: true },
    loc(settings, 'working_hours', lang) && { Icon: Clock, label: t('contact.hours'), value: loc(settings, 'working_hours', lang) },
    loc(settings, 'address', lang) && { Icon: MapPin, label: t('contact.address'), value: loc(settings, 'address', lang) },
  ].filter(Boolean)

  return (
    <section id="contact" className="scroll-mt-24 bg-cream-50 py-16 sm:py-20">
      <div className="container-page grid gap-10 lg:grid-cols-2 lg:items-center">
        <div>
          <SectionHeading align="start" eyebrow={t('sections.contactEyebrow')} title={t('sections.contactTitle')} subtitle={t('sections.contactSub')} />
          <a
            href={whatsappLink(wa, t('whatsappGreeting'))}
            target="_blank"
            rel="noopener noreferrer"
            className="btn mt-7 w-full bg-[#25D366] text-white shadow-[0_10px_30px_-12px_rgba(37,211,102,0.8)] hover:bg-[#1fb956] sm:w-auto"
          >
            <WhatsAppIcon className="size-5" /> {t('contact.chat')}
            <span dir="ltr" className="opacity-90">{wa}</span>
          </a>
          <SocialLinks className="mt-6" />
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {rows.map(({ Icon, label, value, href, ltr }) => (
            <li key={label} className="rounded-3xl border border-rose-200/70 bg-cream-100 p-5">
              <Icon className="size-5 text-rose-500" strokeWidth={1.7} />
              <p className="mt-3 text-xs uppercase tracking-wider text-plum-400">{label}</p>
              {href ? (
                <a href={href} dir={ltr ? 'ltr' : undefined} className="mt-1 block font-medium text-plum-700 hover:text-plum-900">
                  {value}
                </a>
              ) : (
                <p className="mt-1 font-medium text-plum-700">{value}</p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
