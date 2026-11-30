import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, ShoppingBag, X, Search } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { useCart } from '../../context/CartContext'
import { useStore } from '../../context/StoreContext'
import { loc } from '../../lib/format'
import Logo from './Logo'
import LanguageSwitcher from './LanguageSwitcher'
import SocialLinks from './SocialLinks'
import { Spark } from '../ui/Ornaments'

export const NAV = [
  { to: '/', key: 'home', end: true },
  { to: '/shop', key: 'shop' },
  { to: '/packages', key: 'packages' },
  { to: '/hammam-ritual', key: 'ritual', mobileOnly: true },
  { to: '/#categories', key: 'categories' },
  { to: '/#why', key: 'about' },
  { to: '/#contact', key: 'contact' },
]

function AnnouncementBar() {
  const { lang, t } = useLang()
  const { settings } = useStore() || {}
  const text = loc(settings, 'announcement', lang) || t('announcement')
  return (
    <div className="bg-plum-700 text-cream-100">
      <div className="container-page flex h-9 items-center justify-center gap-2 text-center text-[12.5px] tracking-wide">
        <Spark className="size-3 shrink-0 text-rose-300" />
        <span className="truncate">{text}</span>
        <Spark className="size-3 shrink-0 text-rose-300" />
      </div>
    </div>
  )
}

export default function Header() {
  const { t } = useLang()
  const { count, setDrawerOpen } = useCart()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [bump, setBump] = useState(false)
  const location = useLocation()

  useEffect(() => setMenuOpen(false), [location.pathname, location.hash])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!count) return
    setBump(true)
    const id = setTimeout(() => setBump(false), 400)
    return () => clearTimeout(id)
  }, [count])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  return (
    <>
      <AnnouncementBar />
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled ? 'bg-cream-100/90 shadow-[0_8px_30px_-20px_rgba(122,68,80,0.5)] backdrop-blur-md' : 'bg-cream-100'
        }`}
      >
        <div className="container-page flex h-16 items-center justify-between gap-3 sm:h-[72px]">
          {/* mobile: menu */}
          <button className="icon-btn -ms-3 lg:hidden" onClick={() => setMenuOpen(true)} aria-label={t('common.menu')} aria-expanded={menuOpen}>
            <Menu className="size-6" strokeWidth={1.6} />
          </button>

          <Logo className="me-auto lg:me-0" />

          <nav className="hidden lg:mx-auto lg:block" aria-label="main">
            <ul className="flex items-center gap-1">
              {NAV.filter((item) => !item.mobileOnly).map((item) => (
                <li key={item.key}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `relative rounded-full px-4 py-2 text-[15px] transition hover:text-plum-600 ${
                        isActive && !item.to.includes('#') ? 'text-plum-700 font-medium' : 'text-plum-500'
                      }`
                    }
                  >
                    {t(`nav.${item.key}`)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link to="/shop" className="icon-btn hidden sm:inline-flex" aria-label={t('common.search')}>
              <Search className="size-5" strokeWidth={1.7} />
            </Link>
            <LanguageSwitcher />
            <button
              className={`icon-btn relative -me-2 sm:me-0 ${bump ? 'scale-110' : ''}`}
              onClick={() => setDrawerOpen(true)}
              aria-label={`${t('nav.cart')} (${count})`}
            >
              <ShoppingBag className="size-[22px]" strokeWidth={1.6} />
              {count > 0 && (
                <span className="absolute top-1 end-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-plum-600 px-1 text-[11px] font-semibold text-cream-50 ring-2 ring-cream-100">
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <div className={`fixed inset-0 z-50 transition-[visibility] duration-300 lg:hidden ${menuOpen ? 'visible' : 'pointer-events-none invisible'}`} aria-hidden={!menuOpen}>
        <div
          className={`absolute inset-0 bg-plum-900/40 backdrop-blur-sm transition-opacity duration-300 ${menuOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setMenuOpen(false)}
        />
        <aside
          className={`absolute inset-y-0 start-0 flex w-[86%] max-w-sm flex-col bg-cream-100 shadow-2xl transition-transform duration-300 ease-out ${
            menuOpen ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={t('common.menu')}
        >
          <div className="flex h-16 items-center justify-between border-b border-rose-200/70 px-4">
            <Logo />
            <button className="icon-btn -me-2" onClick={() => setMenuOpen(false)} aria-label={t('common.close')}>
              <X className="size-6" strokeWidth={1.6} />
            </button>
          </div>
          <nav className="bg-zellige flex-1 overflow-y-auto px-4 py-6">
            <ul className="flex flex-col gap-1">
              {NAV.map((item, i) => (
                <li key={item.key} style={{ animationDelay: `${i * 50}ms` }} className={menuOpen ? 'animate-fade-up' : ''}>
                  <Link
                    to={item.to}
                    className="flex items-center justify-between rounded-2xl bg-cream-100/80 px-4 py-4 font-display text-xl font-semibold text-plum-700 transition hover:bg-rose-100"
                  >
                    {t(`nav.${item.key}`)}
                    <Spark className="size-4 text-rose-400" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="safe-bottom flex flex-col gap-5 border-t border-rose-200/70 px-5 pt-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-plum-500">{t('common.language')}</span>
              <LanguageSwitcher />
            </div>
            <SocialLinks />
          </div>
        </aside>
      </div>
    </>
  )
}
