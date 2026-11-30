import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Phone, Copy, Check, MapPin, StickyNote, Languages, CalendarClock, Wallet, Gift } from 'lucide-react'
import { toast } from 'sonner'
import { useLang } from '../../context/LanguageContext'
import { useStore } from '../../context/StoreContext'
import { useAsync } from '../../hooks/useAsync'
import { fetchOrder, updateOrder } from '../../lib/api'
import { formatDate, formatPrice } from '../../lib/format'
import { buildOrderMessage, whatsappLink } from '../../lib/whatsapp'
import { Card, StatusBadge, STATUSES, STATUS_DOT, useConfirm } from '../../components/admin/ui'
import { EmptyState, ErrorState, PageLoader, Spinner } from '../../components/ui/Feedback'
import { WhatsAppIcon } from '../../components/ui/BrandIcons'

function Row({ icon: Icon, label, children, dirLtr }) {
  if (!children) return null
  return (
    <div className="flex gap-3 py-2.5">
      {Icon && <Icon className="mt-0.5 size-4 shrink-0 text-rose-500" />}
      <div className="min-w-0 flex-1">
        <dt className="text-xs text-plum-400">{label}</dt>
        <dd className="mt-0.5 whitespace-pre-line break-words text-[15px] text-plum-800" dir={dirLtr ? 'ltr' : undefined} style={dirLtr ? { textAlign: 'start' } : undefined}>
          {children}
        </dd>
      </div>
    </div>
  )
}

export default function OrderDetail() {
  const { id } = useParams()
  const { lang, t, isRTL } = useLang()
  const { settings, reload: reloadStore } = useStore()
  const confirm = useConfirm()
  const { data: loaded, loading, error, reload } = useAsync(() => fetchOrder(id), [id])
  const [order, setOrder] = useState(null)
  const [saving, setSaving] = useState(false)
  const [notes, setNotes] = useState('')
  const [copied, setCopied] = useState(false)
  const Back = isRTL ? ArrowRight : ArrowLeft

  useEffect(() => {
    if (loaded) {
      setOrder(loaded)
      setNotes(loaded.admin_notes || '')
    }
  }, [loaded])

  useEffect(() => {
    if (!settings) reloadStore()
  }, [settings, reloadStore])

  const message = useMemo(
    () => (order && settings ? buildOrderMessage(settings.whatsapp_template, order, order.items) : ''),
    [order, settings],
  )

  if (loading && !order) return <PageLoader />
  if (error) return <ErrorState onRetry={reload} />
  if (!order) return <EmptyState title={t('admin.order.notFound')} action={<Link to="/admin/orders" className="btn-primary">{t('admin.order.back')}</Link>} />

  async function changeStatus(status) {
    if (status === order.status) return
    if (status === 'cancelled' && !(await confirm(t('admin.order.cancelWarn'), { danger: true }))) return
    setSaving(true)
    try {
      const updated = await updateOrder(order.id, { status })
      setOrder(updated)
      toast.success(t('admin.order.statusUpdated'), { description: t(`admin.status.${status}`) })
    } catch (e) {
      console.error(e)
      if (String(e?.message).trim() === 'OUT_OF_STOCK') {
        let d = {}
        try {
          d = JSON.parse(e.details)
        } catch {
          /* ignore */
        }
        toast.error(t('admin.order.outOfStock', { name: (lang === 'en' ? d.en : d.ar) || '', stock: d.stock ?? 0, needed: d.needed ?? '' }), { duration: 9000 })
      } else toast.error(t('admin.saveError'))
    } finally {
      setSaving(false)
    }
  }

  async function changePayment(payment_method) {
    setSaving(true)
    try {
      setOrder(await updateOrder(order.id, { payment_method }))
      toast.success(t('admin.order.paymentUpdated'))
    } catch {
      toast.error(t('admin.saveError'))
    } finally {
      setSaving(false)
    }
  }

  async function saveNotes() {
    setSaving(true)
    try {
      const updated = await updateOrder(order.id, { admin_notes: notes.trim() || null })
      setOrder(updated)
      toast.success(t('admin.order.notesSaved'))
    } catch {
      toast.error(t('admin.saveError'))
    } finally {
      setSaving(false)
    }
  }

  async function openWhatsApp() {
    // The link opens WhatsApp with the message pre-filled; the admin presses Send in WhatsApp.
    window.open(whatsappLink(order.phone, message), '_blank', 'noopener,noreferrer')
    if (order.status === 'new' && (await confirm(t('admin.order.markContacting')))) changeStatus('contacting')
  }

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* ignore */
    }
  }

  const gov = lang === 'en' ? order.governorate_name_en : order.governorate_name_ar

  return (
    <>
      <Link to="/admin/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm text-plum-500 hover:text-plum-800">
        <Back className="size-4" /> {t('admin.order.back')}
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-plum-800" dir="ltr" style={{ textAlign: 'start' }}>
            {order.order_number}
          </h1>
          <p className="mt-1 text-sm text-plum-400">{formatDate(order.created_at, lang)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="space-y-6">
          {/* WhatsApp confirmation */}
          <Card className="!bg-[#f3fbf5] !ring-[#25D366]/25">
            <button onClick={openWhatsApp} className="btn w-full bg-[#25D366] text-base text-white shadow-[0_10px_30px_-12px_rgba(37,211,102,0.8)] hover:bg-[#1fb956]">
              <WhatsAppIcon className="size-5" /> {t('admin.order.whatsapp')}
            </button>
            <p className="mt-2.5 text-center text-xs text-plum-500">{t('admin.order.whatsappHint')}</p>
            <details className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-[#25D366]/20">
              <summary className="cursor-pointer text-sm font-medium text-plum-700">{t('admin.order.preview')}</summary>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-relaxed text-plum-800" dir={order.language === 'en' ? 'ltr' : 'rtl'}>
                {message}
              </pre>
              <button onClick={copyMessage} className="btn-ghost btn-sm mt-3">
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? t('admin.order.copied') : t('admin.order.copy')}
              </button>
            </details>
          </Card>

          {/* items */}
          <Card title={t('admin.order.items')}>
            <ul className="divide-y divide-rose-100">
              {order.items.map((it) => (
                <li key={it.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-medium text-plum-800">
                      {it.package_id || it.components ? <Gift className="size-4 shrink-0 text-rose-500" /> : null}
                      {lang === 'en' ? it.product_name_en : it.product_name_ar}
                    </p>
                    <p className="text-sm text-plum-400">
                      {formatPrice(it.unit_price, lang)} × {it.quantity}
                    </p>
                    {Array.isArray(it.components) && (
                      <ul className="mt-1.5 space-y-0.5 border-s-2 border-rose-200 ps-2.5 text-xs text-plum-500" aria-label={t('admin.order.packageContents')}>
                        {it.components.map((c) => (
                          <li key={c.product_id}>
                            {lang === 'en' ? c.name_en : c.name_ar} × {c.quantity * it.quantity}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <span className="shrink-0 font-semibold text-plum-700">{formatPrice(it.line_total, lang)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-2 border-t border-rose-200 pt-4 text-[15px]">
              <div className="flex justify-between text-plum-600">
                <dt>{t('admin.order.subtotal')}</dt>
                <dd>{formatPrice(order.subtotal, lang)}</dd>
              </div>
              <div className="flex justify-between text-plum-600">
                <dt>{t('admin.order.shipping')} <span className="text-xs text-plum-400">({gov})</span></dt>
                <dd>{Number(order.shipping_fee) === 0 ? t('common.free') : formatPrice(order.shipping_fee, lang)}</dd>
              </div>
              <div className="flex items-baseline justify-between pt-1">
                <dt className="font-semibold text-plum-800">{t('admin.order.total')}</dt>
                <dd className="font-display text-2xl font-bold text-plum-700">{formatPrice(order.total, lang)}</dd>
              </div>

            </dl>
          </Card>

          {/* customer */}
          <Card title={t('admin.order.customer')}>
            <dl className="divide-y divide-rose-50">
              <Row label={t('admin.order.name')}>{order.customer_name}</Row>
              <Row icon={Phone} label={t('admin.order.phone')} dirLtr>
                <a href={`tel:${order.phone}`} className="font-medium text-plum-700 hover:underline">{order.phone}</a>
              </Row>
              {order.phone2 && (
                <Row icon={Phone} label={t('admin.order.phone2')} dirLtr>
                  <a href={`tel:${order.phone2}`} className="text-plum-700 hover:underline">{order.phone2}</a>
                  <a href={whatsappLink(order.phone2, message)} target="_blank" rel="noopener noreferrer" className="ms-3 inline-flex items-center gap-1 text-xs text-[#1a9e4b]">
                    <WhatsAppIcon className="size-3.5" /> WhatsApp
                  </a>
                </Row>
              )}
              <Row icon={MapPin} label={t('admin.order.address')}>
                {`${gov} — ${order.city}\n${order.address}`}
              </Row>
              <Row label={t('admin.order.landmark')}>{order.landmark}</Row>
              <Row icon={StickyNote} label={t('admin.order.notes')}>{order.notes}</Row>
              <Row icon={Languages} label={t('admin.order.language')}>{order.language === 'en' ? 'English' : 'العربية'}</Row>
              <Row icon={CalendarClock} label={t('admin.order.createdAt')}>{formatDate(order.created_at, lang)}</Row>
            </dl>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <a href={`tel:${order.phone}`} className="btn-outline btn-sm">
                <Phone className="size-4" /> {t('admin.order.call')}
              </a>
              <button
                className="btn-outline btn-sm"
                onClick={() =>
                  navigator.clipboard?.writeText(`${order.customer_name}\n${order.phone}${order.phone2 ? ' / ' + order.phone2 : ''}\n${gov} - ${order.city}\n${order.address}${order.landmark ? '\n' + order.landmark : ''}`).then(() => toast.success(t('admin.order.copied')))
                }
              >
                <Copy className="size-4" /> {t('admin.order.copy')}
              </button>
            </div>
          </Card>
        </div>

        {/* status + notes */}
        <div className="space-y-6 lg:sticky lg:top-8">
          <Card title={t('admin.order.changeStatus')}>
            <p className={`-mt-2 mb-3 text-xs ${order.stock_reserved ? 'text-emerald-700' : 'text-plum-400'}`}>
              {order.stock_reserved ? `✓ ${t('admin.order.stockReserved')}` : t('admin.order.stockNotReserved')}
            </p>
            <ul className="grid gap-1.5">
              {STATUSES.map((s) => {
                const active = order.status === s
                return (
                  <li key={s}>
                    <button
                      disabled={saving}
                      onClick={() => changeStatus(s)}
                      className={`flex min-h-11 w-full items-center gap-3 rounded-2xl px-4 text-start text-[15px] transition disabled:opacity-60 ${
                        active ? 'bg-plum-600 text-cream-50' : 'bg-cream-50 text-plum-700 hover:bg-rose-100'
                      }`}
                      aria-pressed={active}
                    >
                      <span className={`size-2.5 rounded-full ${STATUS_DOT[s]} ${active ? 'ring-2 ring-cream-50' : ''}`} />
                      {t(`admin.status.${s}`)}
                      {active && <Check className="ms-auto size-4" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          </Card>

          <Card title={t('admin.order.payment')}>
            <label className="flex items-center gap-3">
              <Wallet className="size-5 shrink-0 text-rose-500" />
              <span className="sr-only">{t('admin.order.payment')}</span>
              <select className="input" value={order.payment_method || 'to_confirm'} disabled={saving} onChange={(e) => changePayment(e.target.value)}>
                {['to_confirm', 'cod', 'deposit', 'paid'].map((m) => (
                  <option key={m} value={m}>
                    {t(`admin.order.paymentMethods.${m}`)}
                  </option>
                ))}
              </select>
            </label>
          </Card>

          <Card title={t('admin.order.adminNotes')}>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} maxLength={2000} placeholder={t('admin.order.adminNotesPh')} className="input" />
            <button className="btn-primary btn-sm mt-3 w-full" onClick={saveNotes} disabled={saving || notes === (order.admin_notes || '')}>
              {saving ? <Spinner className="size-4" /> : t('admin.order.saveNotes')}
            </button>
          </Card>
        </div>
      </div>
    </>
  )
}
