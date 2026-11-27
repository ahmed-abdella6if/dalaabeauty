import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Leaf, MessageCircle, Truck } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { useStore } from '../../context/StoreContext'
import { Bow, Spark } from '../ui/Ornaments'

export default function Hero() {
  const { t, isRTL } = useLang()
  const { settings } = useStore() || {}
  const Arrow = isRTL ? ArrowLeft : ArrowRight
  const heroImg = settings?.hero_image_url

  return (
    <section className="relative overflow-hidden">
      <div className="bg-zellige absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" aria-hidden="true" />
      <div className="absolute -top-32 end-[-20%] size-[420px] rounded-full bg-rose-200/50 blur-3xl sm:size-[560px]" aria-hidden="true" />

      <div className="container-page relative grid items-center gap-10 pb-14 pt-8 sm:pt-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24 lg:pt-16">
        {/* copy */}
        <div className="order-2 flex flex-col items-center text-center lg:order-1 lg:items-start lg:text-start">
          <span className="eyebrow animate-fade-up">
            <Spark className="size-3.5" /> {t('hero.eyebrow')}
          </span>
          <h1 className="mt-4 font-display text-[44px] font-semibold leading-[1.05] text-plum-800 animate-fade-up [animation-delay:80ms] sm:text-6xl lg:text-7xl">
            {t('hero.title1')}{' '}
            <span className="relative inline-block text-rose-500">
              {t('hero.title2')}
              <svg viewBox="0 0 200 12" className="absolute -bottom-1 start-0 h-3 w-full text-rose-300" preserveAspectRatio="none" aria-hidden="true">
                <path d="M2 9C50 2 150 2 198 8" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p className="mt-5 max-w-lg text-pretty text-[15.5px] leading-relaxed text-plum-500 animate-fade-up [animation-delay:160ms] sm:text-lg">
            {t('hero.subtitle')}
          </p>
          <div className="mt-7 flex w-full flex-col gap-3 animate-fade-up [animation-delay:240ms] sm:w-auto sm:flex-row">
            <Link to="/shop" className="btn-primary group/btn px-8">
              {t('hero.cta')}
              <Arrow className="size-4 transition group-hover/btn:translate-x-0.5 rtl:group-hover/btn:-translate-x-0.5" />
            </Link>
            <Link to="/#hammam" className="btn-outline">
              {t('hero.secondary')}
            </Link>
          </div>
          <ul className="mt-8 grid w-full max-w-md grid-cols-3 gap-2 animate-fade-up [animation-delay:320ms]">
            {[
              [Leaf, t('hero.badge1')],
              [MessageCircle, t('hero.badge2')],
              [Truck, t('hero.badge3')],
            ].map(([Icon, label]) => (
              <li key={label} className="flex flex-col items-center gap-1.5 rounded-2xl bg-cream-50/70 px-2 py-3 text-center ring-1 ring-rose-200/60 lg:items-start lg:px-3 lg:text-start">
                <Icon className="size-5 text-rose-500" strokeWidth={1.6} />
                <span className="text-[12px] font-medium leading-tight text-plum-600">{label}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* visual */}
        <div className="relative order-1 mx-auto w-full max-w-[250px] animate-fade-in sm:max-w-[380px] lg:order-2 lg:max-w-[460px]">
          <div className="absolute -inset-4 arch border border-rose-300/70 sm:-inset-6" aria-hidden="true" />
          <div className="absolute -inset-8 arch border border-dashed border-rose-200 sm:-inset-12" aria-hidden="true" />
          <div className="arch relative aspect-[4/5] overflow-hidden bg-gradient-to-b from-rose-200 via-rose-100 to-cream-50 shadow-[0_30px_60px_-30px_rgba(122,68,80,0.55)]">
            {heroImg ? (
              <img src={heroImg} alt="Dalaa Beauty" className="h-full w-full object-cover" fetchPriority="high" />
            ) : (
              <>
                <div className="bg-zellige absolute inset-0" aria-hidden="true" />
                <div className="absolute inset-x-[12%] bottom-0 top-[10%] arch bg-cream-50/70 backdrop-blur-[2px]" aria-hidden="true" />
                <img src="/logo.png" alt="Dalaa Beauty" className="absolute inset-x-[14%] top-1/2 w-[72%] -translate-y-1/2" fetchPriority="high" />
              </>
            )}
          </div>
          <Bow className="absolute -bottom-3 -start-6 w-20 text-plum-500 animate-float sm:w-24" />
          <Spark className="absolute -top-2 end-2 size-8 text-rose-400 animate-float [animation-delay:1.5s]" />
          <div className="absolute -end-3 bottom-10 rounded-2xl bg-cream-50 px-4 py-3 shadow-[0_16px_40px_-20px_rgba(122,68,80,0.6)] sm:-end-8">
            <p className="font-display text-lg font-semibold leading-none text-plum-700">100%</p>
            <p className="mt-1 text-[11px] text-plum-400">{t('hero.natural')}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
