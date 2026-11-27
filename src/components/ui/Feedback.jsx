import { Loader2 } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'

export function Spinner({ className = 'size-5' }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden="true" />
}

export function PageLoader() {
  const { t } = useLang()
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-plum-400" role="status">
      <img src="/logo-mark.png" alt="" className="h-14 w-auto animate-pulse" />
      <span className="text-sm">{t('common.loading')}</span>
    </div>
  )
}

export function ErrorState({ onRetry, message }) {
  const { t } = useLang()
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <p className="text-plum-600">{message || t('common.error')}</p>
      {onRetry && (
        <button className="btn-outline btn-sm" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-16 text-center animate-fade-up">
      {Icon && (
        <div className="arch flex h-24 w-20 items-end justify-center bg-rose-100 pb-4 text-rose-500">
          <Icon className="size-8" strokeWidth={1.5} />
        </div>
      )}
      <h3 className="font-display text-2xl font-semibold text-plum-800">{title}</h3>
      {text && <p className="max-w-sm text-plum-500">{text}</p>}
      {action}
    </div>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="skeleton arch aspect-[4/5]" />
      <div className="skeleton h-4 w-3/4" />
      <div className="skeleton h-4 w-1/3" />
    </div>
  )
}
