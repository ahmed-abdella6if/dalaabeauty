import { Link } from 'react-router-dom'
import { Gift, Truck, PhoneCall } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { useStore } from '../../context/StoreContext'
import { loc } from '../../lib/format'
import SocialLinks from './SocialLinks'
import { Spark } from '../ui/Ornaments'

export default function Footer() {
  const { lang, t } = useLang()
  const { settings, categories } = useStore() || {}
  const year = new Date().getFullYear()

  return (
    <footer className="relative mt-auto overflow-hidden bg-plum-800 text-cream-100">
      <div className="bg-zellige-light absolute inset-0" aria-hidden="true" />
      <div className="relative">
        {/* reassurance strip */}
        <div className="border-b border-cream-50/10">
          <div className="container-page grid grid-cols-1 gap-4 py-6 text-sm sm:grid-cols-3">
            {[
              [Gift, t('why.1.title')],
              [Truck, t('hero.badge3')],
              [PhoneCall, t('why.3.title')],
            ].map(([Icon, label]) => (
              <div key={label} className="flex items-center gap-3 sm:justify-center">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-cream-50/10 text-rose-300">
                  <Icon className="size-5" strokeWidth={1.6} />
                </span>
                <span className="text-cream-100/90">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-3" aria-label="Dalaa Beauty">
              <span className="inline-flex size-16 items-center justify-center rounded-full bg-cream-100 p-1.5">
                <img src="/logo.png" alt="" className="h-full w-full" loading="lazy" />
              </span>
              <span className="flex flex-col leading-none" dir="ltr">
                <span className="font-['Cormorant_Garamond'] text-2xl font-semibold text-cream-50">Dalaa</span>
                <span className="text-[10px] uppercase tracking-[0.45em] text-rose-300">Beauty</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-cream-100/75">{t('footer.about')}</p>
          </div>

          <div>
            <h3 className="mb-4 font-display text-lg font-semibold text-rose-200">{t('footer.shop')}</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/shop" className="text-cream-100/80 transition hover:text-rose-200">
                  {t('shop.allCategories')}
                </Link>
              </li>
              {(categories || []).slice(0, 5).map((c) => (
                <li key={c.id}>
                  <Link to={`/shop?category=${c.slug}`} className="text-cream-100/80 transition hover:text-rose-200">
                    {loc(c, 'name', lang)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 font-display text-lg font-semibold text-rose-200">{t('footer.help')}</h3>
            <ul className="space-y-2.5 text-sm text-cream-100/80">
              <li>
                <Link to="/#why" className="transition hover:text-rose-200">{t('nav.about')}</Link>
              </li>
              <li>
                <Link to="/#contact" className="transition hover:text-rose-200">{t('nav.contact')}</Link>
              </li>
              <li>
                <Link to="/hammam-ritual" className="transition hover:text-rose-200">{t('nav.ritual')}</Link>
              </li>
              <li>
                <Link to="/returns" className="transition hover:text-rose-200">{t('returns.link')}</Link>
              </li>
              <li>
                <Link to="/cart" className="transition hover:text-rose-200">{t('cart.title')}</Link>
              </li>
              {settings?.working_hours_ar && <li className="pt-1 text-cream-100/60">{loc(settings, 'working_hours', lang)}</li>}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 font-display text-lg font-semibold text-rose-200">{t('footer.follow')}</h3>
            <SocialLinks variant="dark" />
            <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-cream-50/10 px-3.5 py-2 text-xs text-cream-100/85">
              <PhoneCall className="size-4 text-rose-300" /> {t('footer.payment')}
            </p>
          </div>
        </div>

        <div className="border-t border-cream-50/10">
          <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-cream-100/60 sm:flex-row">
            <span>
              © {year} Dalaa Beauty — {t('footer.rights')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Spark className="size-3 text-rose-300" /> {loc(settings, 'tagline', lang) || 'من حقك الدلع'}
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
