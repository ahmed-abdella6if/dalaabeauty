import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingCart, Sparkles, BadgeCheck, Truck, PackageCheck, XCircle, Wallet, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { useAsync } from '../../hooks/useAsync'
import { fetchDashboardStats, fetchOrders } from '../../lib/api'
import { formatDate, formatNumber, formatPrice } from '../../lib/format'
import { Card, PageHeader, StatusBadge } from '../../components/admin/ui'
import DailyChart from '../../components/admin/DailyChart'
import { ErrorState, PageLoader } from '../../components/ui/Feedback'

function StatTile({ label, value, Icon, to, tone = 'plum' }) {
  const tones = {
    plum: 'bg-rose-100 text-plum-600',
    sky: 'bg-sky-50 text-sky-700',
    violet: 'bg-violet-50 text-violet-700',
    indigo: 'bg-indigo-50 text-indigo-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    red: 'bg-red-50 text-red-700',
  }
  const body = (
    <div className="flex h-full flex-col justify-between gap-3 rounded-3xl bg-white p-4 ring-1 ring-rose-100 transition hover:ring-rose-300 sm:p-5">
      <span className={`inline-flex size-10 items-center justify-center rounded-2xl ${tones[tone]}`}>
        <Icon className="size-5" strokeWidth={1.8} />
      </span>
      <div>
        <p className="font-display text-2xl font-bold text-plum-800 sm:text-3xl">{value}</p>
        <p className="mt-0.5 text-xs text-plum-400 sm:text-sm">{label}</p>
      </div>
    </div>
  )
  return to ? <Link to={to}>{body}</Link> : body
}

export default function Dashboard() {
  const { lang, t, isRTL } = useLang()
  const stats = useAsync(() => fetchDashboardStats(), [])
  const recent = useAsync(() => fetchOrders({ pageSize: 6 }), [])
  const Chevron = isRTL ? ChevronLeft : ChevronRight

  useEffect(() => {
    const onNew = () => {
      stats.reload()
      recent.reload()
    }
    window.addEventListener('dalaa:new-order', onNew)
    return () => window.removeEventListener('dalaa:new-order', onNew)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (stats.loading && !stats.data) return <PageLoader />
  if (stats.error) return <ErrorState onRetry={stats.reload} />

  const s = stats.data
  const by = s.by_status || {}
  const n = (v) => formatNumber(v || 0, lang)

  return (
    <>
      <PageHeader title={t('admin.nav.dashboard')} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="col-span-2 rounded-3xl bg-plum-700 p-5 text-cream-50 sm:p-6 lg:col-span-2">
          <div className="flex items-center gap-2 text-sm text-rose-200">
            <Wallet className="size-4" /> {t('admin.stats.revenue')}
          </div>
          <p className="mt-3 font-display text-4xl font-bold sm:text-5xl">{formatPrice(s.revenue_delivered, lang)}</p>
          <p className="mt-2 text-sm text-cream-100/70">
            {n(by.delivered)} {t('admin.stats.delivered')} · {n(s.total_orders)} {t('admin.stats.total')}
          </p>
        </div>
        <StatTile label={t('admin.stats.total')} value={n(s.total_orders)} Icon={ShoppingCart} to="/admin/orders" />
        <StatTile label={t('admin.stats.new')} value={n(by.new)} Icon={Sparkles} tone="sky" to="/admin/orders?status=new" />
        <StatTile label={t('admin.stats.confirmed')} value={n(by.confirmed)} Icon={BadgeCheck} tone="violet" to="/admin/orders?status=confirmed" />
        <StatTile label={t('admin.stats.shipped')} value={n(by.shipped)} Icon={Truck} tone="indigo" to="/admin/orders?status=shipped" />
        <StatTile label={t('admin.stats.delivered')} value={n(by.delivered)} Icon={PackageCheck} tone="emerald" to="/admin/orders?status=delivered" />
        <StatTile label={t('admin.stats.cancelled')} value={n(by.cancelled)} Icon={XCircle} tone="red" to="/admin/orders?status=cancelled" />
      </div>

      {s.low_stock > 0 && (
        <Link to="/admin/products" className="mt-4 flex items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <AlertTriangle className="size-5 shrink-0" />
          {t('admin.stats.lowStock')}: <strong>{n(s.low_stock)}</strong>
        </Link>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card title={t('admin.stats.last14')}>
          <DailyChart data={s.daily} />
        </Card>
        <Card title={t('admin.stats.bestSellers')}>
          {s.best_sellers.length === 0 ? (
            <p className="py-8 text-center text-sm text-plum-400">{t('admin.stats.noOrders')}</p>
          ) : (
            <ol className="space-y-3">
              {s.best_sellers.map((b, i) => {
                const pct = (b.quantity / s.best_sellers[0].quantity) * 100
                return (
                  <li key={b.product_id || i}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate font-medium text-plum-700">
                        {i + 1}. {lang === 'en' ? b.name_en : b.name_ar}
                      </span>
                      <span className="shrink-0 text-plum-500">
                        {n(b.quantity)} {t('admin.stats.sold')}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-cream-200">
                      <div className="h-full rounded-full bg-plum-500" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </Card>
      </div>

      <Card
        className="mt-6"
        title={t('admin.stats.recent')}
        actions={
          <Link to="/admin/orders" className="inline-flex items-center gap-1 text-sm font-medium text-plum-600 hover:text-plum-800">
            {t('common.viewAll')} <Chevron className="size-4" />
          </Link>
        }
      >
        {recent.data?.rows?.length ? (
          <ul className="-mx-2 divide-y divide-rose-100">
            {recent.data.rows.map((o) => (
              <li key={o.id}>
                <Link to={`/admin/orders/${o.id}`} className="flex items-center gap-3 rounded-2xl px-2 py-3 transition hover:bg-rose-50">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 font-medium text-plum-800">
                      <span dir="ltr">{o.order_number}</span>
                      <span className="truncate font-normal text-plum-500">{o.customer_name}</span>
                    </p>
                    <p className="text-xs text-plum-400">{formatDate(o.created_at, lang)}</p>
                  </div>
                  <span className="hidden font-semibold text-plum-700 sm:block">{formatPrice(o.total, lang)}</span>
                  <StatusBadge status={o.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-8 text-center text-sm text-plum-400">{t('admin.stats.noOrders')}</p>
        )}
      </Card>
    </>
  )
}
