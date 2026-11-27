import { MessageCircle } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { useStore } from '../../context/StoreContext'
import { loc } from '../../lib/format'

/** The payment text set in Dashboard → Settings → Payment (falls back to a neutral default). */
export function usePaymentNote() {
  const { lang, t } = useLang()
  const { settings } = useStore() || {}
  return loc(settings, 'payment_note', lang) || t('checkout.paymentDefault')
}

export default function PaymentNote({ className = '' }) {
  const note = usePaymentNote()
  return (
    <p className={`flex items-start gap-2.5 rounded-2xl bg-rose-50 px-3.5 py-3 text-sm leading-relaxed text-plum-600 ${className}`}>
      <MessageCircle className="mt-0.5 size-5 shrink-0 text-rose-500" strokeWidth={1.6} />
      <span>{note}</span>
    </p>
  )
}
