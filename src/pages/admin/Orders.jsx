import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Search, Inbox, ChevronLeft, ChevronRight, Phone } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { useAsync } from '../../hooks/useAsync'
import { fetchOrders } from '../../lib/api'
import { formatDate, formatPrice } from '../../lib/format'
import { PageHeader, StatusBadge, STATUSES } from '../../components/admin/ui'
import { EmptyState, ErrorState, Spinner } from '../../components/ui/Feedback'
import { WhatsAppIcon } from '../../components/ui/BrandIcons'
import { whatsappLink } from '../../lib/whatsapp'

const PAGE_SIZE = 20

export default function Orders() {
  const { lang, t, isRTL } = useLang()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const status = params.get('status') || ''
  const from = params.get('from') || ''
  const to = params.get('to') || ''
  const page = Number(params.get('page') || 0)
  const [phone, setPhone] = useState(params.get('q') || '')
  const q = params.get('q') || ''

  const { data, loading, error, reload } = useAsync(() => fetchOrders({ status, phone: q, from, to, page, pageSize: PAGE_SIZE }), [status, q, from, to, page])

  useEffect(() => {
    const id = setTimeout(() => update({ q: phone.trim() }), 350)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone])

  useEffect(() => {
    const onNew = () => reload()
    window.addEventListener('dalaa:new-order', onNew)
    return () => window.removeEventListener('dalaa:new-order', onNew)
  }, [reload])

  function update(patch) {
    const next = new URLSearchParams(params)
    let changed = false
    for (const [k, v] of Object.entries(patch)) {
      if ((next.get(k) || '') === (v || '')) continue
      changed = true
      if (v) next.set(k, v)
      else next.delete(k)
    }
    if (!changed) return
    if (!('page' in patch)) next.delete('page')
    setParams(next, { replace: true })
  }

  const pages = Math.max(1, Math.ceil((data?.count || 0) / PAGE_SIZE))
  const Prev = isRTL ? ChevronRight : ChevronLeft
  const Next = isRTL ? ChevronLeft : ChevronRight

  return (
    <>
      <PageHeader title={t('admin.orders.title')}>
        {data && <p className="mt-1 text-sm text-plum-400">{t('admin.orders.count', { n: data.count })}</p>}
      </PageHeader>

      {/* filters */}
      <div className="mb-4 flex flex-col gap-3 rounded-3xl bg-white p-4 ring-1 ring-rose-100">
        <div className="relative">
          <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-plum-300" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('admin.orders.search')} className="input ps-11" inputMode="search" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <select value={status} onChange={(e) => update({ status: e.target.value })} className="input col-span-2 sm:col-span-1" aria-label={t('admin.orders.status')}>
            <option value="">{t('admin.orders.allStatuses')}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`admin.status.${s}`)}
              </option>
            ))}
          </select>
          <label className="relative">
            <span className="pointer-events-none absolute -top-2 start-3 bg-white px-1 text-[11px] text-plum-400">{t('admin.orders.from')}</span>
            <input type="date" value={from} onChange={(e) => update({ from: e.target.value })} className="input" />
          </label>
          <label className="relative">
            <span className="pointer-events-none absolute -top-2 start-3 bg-white px-1 text-[11px] text-plum-400">{t('admin.orders.to')}</span>
            <input type="date" value={to} onChange={(e) => update({ to: e.target.value })} className="input" />
          </label>
          {(status || from || to || q) && (
            <button
              className="btn-ghost btn-sm col-span-2 sm:col-span-1"
              onClick={() => {
                setPhone('')
                setParams({}, { replace: true })
              }}
            >
              {t('admin.orders.reset')}
            </button>
          )}
        </div>
        {/* quick status chips */}
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {['', ...STATUSES].map((s) => (
            <button
              key={s || 'all'}
              onClick={() => update({ status: s })}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${status === s ? 'bg-plum-600 text-cream-50' : 'bg-cream-100 text-plum-600 hover:bg-rose-100'}`}
            >
              {s ? t(`admin.status.${s}`) : t('common.all')}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <ErrorState onRetry={reload} />
      ) : loading && !data ? (
        <div className="flex justify-center py-16 text-plum-400">
          <Spinner className="size-7" />
        </div>
      ) : !data?.rows?.length ? (
        <EmptyState icon={Inbox} title={t('admin.orders.empty')} />
      ) : (
        <div className={loading ? 'opacity-60 transition' : 'transition'}>
          {/* mobile cards */}
          <ul className="space-y-3 md:hidden">
            {data.rows.map((o) => (
              <li key={o.id} className="rounded-3xl bg-white p-4 ring-1 ring-rose-100">
                <Link to={`/admin/orders/${o.id}`} className="block">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-plum-800" dir="ltr">{o.order_number}</p>
                      <p className="truncate text-sm text-plum-600">{o.customer_name}</p>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>
                  <div className="mt-3 flex items-end justify-between text-sm">
                    <div className="text-plum-400">
                      <p dir="ltr" className="text-start">{o.phone}</p>
                      <p className="text-xs">{formatDate(o.created_at, lang)}</p>
                    </div>
                    <p className="font-display text-lg font-bold text-plum-700">{formatPrice(o.total, lang)}</p>
                  </div>
                </Link>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-rose-100 pt-3">
                  <a href={`tel:${o.phone}`} className="btn-outline btn-sm">
                    <Phone className="size-4" /> {t('admin.order.call')}
                  </a>
                  <a href={whatsappLink(o.phone)} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#25D366] text-white">
                    <WhatsAppIcon className="size-4" /> WhatsApp
                  </a>
                </div>
              </li>
            ))}
          </ul>

          {/* desktop table */}
          <div className="hidden overflow-hidden rounded-3xl bg-white ring-1 ring-rose-100 md:block">
            <table className="admin-table w-full text-sm">
              <thead className="border-b border-rose-100 bg-cream-50">
                <tr>
                  <th>{t('admin.orders.order')}</th>
                  <th>{t('admin.orders.customer')}</th>
                  <th>{t('admin.orders.date')}</th>
                  <th>{t('admin.orders.total')}</th>
                  <th>{t('admin.orders.status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-50">
                {data.rows.map((o) => (
                  <tr key={o.id} className="cursor-pointer transition hover:bg-rose-50/60" onClick={() => navigate(`/admin/orders/${o.id}`)}>
                    <td>
                      <Link to={`/admin/orders/${o.id}`} className="font-semibold text-plum-800 hover:underline" dir="ltr">
                        {o.order_number}
                      </Link>
                      <p className="text-xs text-plum-400">🛍 × {o.items?.reduce((a, i) => a + i.quantity, 0) || 0}</p>
                    </td>
                    <td>
                      <Link to={`/admin/orders/${o.id}`} className="block">
                        <p className="font-medium text-plum-700">{o.customer_name}</p>
                        <p className="text-xs text-plum-400" dir="ltr" style={{ textAlign: isRTL ? 'right' : 'left' }}>
                          {o.phone} · {lang === 'en' ? o.governorate_name_en : o.governorate_name_ar}
                        </p>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap text-plum-500">{formatDate(o.created_at, lang)}</td>
                    <td className="whitespace-nowrap font-semibold text-plum-700">{formatPrice(o.total, lang)}</td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pages > 1 && (
            <div className="mt-5 flex items-center justify-between">
              <button className="btn-outline btn-sm" disabled={page <= 0} onClick={() => update({ page: String(page - 1) })}>
                <Prev className="size-4" /> {t('admin.orders.prev')}
              </button>
              <span className="text-sm text-plum-500">{t('admin.orders.page', { p: page + 1, n: pages })}</span>
              <button className="btn-outline btn-sm" disabled={page + 1 >= pages} onClick={() => update({ page: String(page + 1) })}>
                {t('admin.orders.next')} <Next className="size-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}
