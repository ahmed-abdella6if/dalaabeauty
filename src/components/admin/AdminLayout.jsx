import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { LayoutDashboard, ShoppingCart, Package, Gift, Images, FolderTree, Settings, LogOut, ExternalLink, Menu, X } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../context/LanguageContext'
import { supabase } from '../../lib/supabase'
import { PageLoader } from '../ui/Feedback'
import LanguageSwitcher from '../layout/LanguageSwitcher'
import { ConfirmProvider } from './ui'

const NAV = [
  { to: '/admin', key: 'dashboard', Icon: LayoutDashboard, end: true },
  { to: '/admin/orders', key: 'orders', Icon: ShoppingCart },
  { to: '/admin/products', key: 'products', Icon: Package },
  { to: '/admin/packages', key: 'packages', Icon: Gift },
  { to: '/admin/results', key: 'results', Icon: Images, drawerOnly: true },
  { to: '/admin/categories', key: 'categories', Icon: FolderTree, drawerOnly: true },
  { to: '/admin/settings', key: 'settings', Icon: Settings },
]

/** Live notifications for new orders (Supabase Realtime; RLS ensures only admins receive them). */
function useNewOrderAlerts() {
  const { t } = useLang()
  useEffect(() => {
    const channel = supabase
      .channel('admin-orders')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (payload) => {
        toast.success(t('admin.stats.newOrderToast'), {
          description: `${payload.new.order_number} — ${payload.new.customer_name}`,
          duration: 8000,
        })
        window.dispatchEvent(new CustomEvent('dalaa:new-order', { detail: payload.new }))
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [t])
}

function SideNav({ onNavigate }) {
  const { t } = useLang()
  return (
    <ul className="flex flex-col gap-1">
      {NAV.map(({ to, key, Icon, end }) => (
        <li key={key}>
          <NavLink
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded-2xl px-4 text-[15px] transition ${
                isActive ? 'bg-plum-600 text-cream-50 shadow-sm' : 'text-plum-600 hover:bg-rose-100'
              }`
            }
          >
            <Icon className="size-5" strokeWidth={1.7} />
            {t(`admin.nav.${key}`)}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

export default function AdminLayout() {
  const { loading, session, isAdmin, signOut, user } = useAuth()
  const { t } = useLang()
  const location = useLocation()
  const [open, setOpen] = useState(false)

  useEffect(() => setOpen(false), [location.pathname])
  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]')
    if (meta) meta.setAttribute('content', 'noindex, nofollow')
    document.title = `${t('admin.title')} | Dalaa Beauty`
  }, [t, location.pathname])

  if (loading) return <PageLoader />
  if (!session || !isAdmin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />

  return (
    <ConfirmProvider>
      <AdminShell open={open} setOpen={setOpen} signOut={signOut} email={user?.email} />
    </ConfirmProvider>
  )
}

function AdminShell({ open, setOpen, signOut, email }) {
  const { t } = useLang()
  useNewOrderAlerts()

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link to="/admin" className="flex items-center gap-3 px-2 pb-6">
        <img src="/logo-mark.png" alt="" className="h-10 w-auto" />
        <span className="flex flex-col leading-none" dir="ltr">
          <span className="font-['Cormorant_Garamond'] text-xl font-semibold text-plum-700">Dalaa Beauty</span>
          <span className="text-[10px] uppercase tracking-[0.3em] text-rose-500">Admin</span>
        </span>
      </Link>
      <SideNav onNavigate={() => setOpen(false)} />
      <div className="mt-auto space-y-3 border-t border-rose-200/70 pt-4">
        <div className="flex items-center justify-between px-2">
          <span className="text-sm text-plum-400">{t('common.language')}</span>
          <LanguageSwitcher />
        </div>
        <a href="/" target="_blank" rel="noopener" className="flex min-h-11 items-center gap-3 rounded-2xl px-4 text-sm text-plum-600 hover:bg-rose-100">
          <ExternalLink className="size-[18px]" /> {t('admin.viewStore')}
        </a>
        <button onClick={signOut} className="flex min-h-11 w-full items-center gap-3 rounded-2xl px-4 text-sm text-plum-600 hover:bg-rose-100">
          <LogOut className="size-[18px] rtl:-scale-x-100" /> {t('admin.logout')}
        </button>
        {email && <p className="truncate px-4 text-xs text-plum-300" dir="ltr">{email}</p>}
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-[#faf6f1]">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 border-e border-rose-200/60 bg-cream-50 p-5 lg:block">{sidebar}</aside>

      {/* mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-rose-200/60 bg-cream-50/95 px-3 backdrop-blur lg:hidden">
        <button className="icon-btn" onClick={() => setOpen(true)} aria-label={t('common.menu')}>
          <Menu className="size-6" />
        </button>
        <Link to="/admin" className="font-['Cormorant_Garamond'] text-lg font-semibold text-plum-700" dir="ltr">
          Dalaa Beauty <span className="text-xs uppercase tracking-widest text-rose-500">Admin</span>
        </Link>
        <LanguageSwitcher />
      </header>

      {/* mobile drawer */}
      <div className={`fixed inset-0 z-50 transition-[visibility] duration-300 lg:hidden ${open ? 'visible' : 'pointer-events-none invisible'}`}>
        <div className={`absolute inset-0 bg-plum-900/40 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`} onClick={() => setOpen(false)} />
        <aside
          className={`absolute inset-y-0 start-0 w-72 bg-cream-50 p-5 shadow-2xl transition-transform duration-300 ${
            open ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full'
          }`}
        >
          <button className="icon-btn absolute end-3 top-3" onClick={() => setOpen(false)} aria-label={t('common.close')}>
            <X className="size-5" />
          </button>
          {sidebar}
        </aside>
      </div>

      <main className="lg:ps-64">
        <div className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-10">
          <Outlet />
        </div>
      </main>

      {/* mobile bottom nav */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-rose-200/60 bg-cream-50/95 pt-1.5 backdrop-blur lg:hidden">
        <ul className="grid grid-cols-5">
          {NAV.filter((n) => !n.drawerOnly).map(({ to, key, Icon, end }) => (
            <li key={key}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) => `flex flex-col items-center gap-0.5 py-1 text-[10px] leading-tight ${isActive ? 'text-plum-700' : 'text-plum-300'}`}
              >
                <Icon className="size-5" strokeWidth={1.8} />
                {t(`admin.nav.${key}`)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
