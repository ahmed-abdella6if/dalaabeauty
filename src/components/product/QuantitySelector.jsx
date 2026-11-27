import { Minus, Plus } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'

export default function QuantitySelector({ value, onChange, min = 1, max = 99, size = 'md' }) {
  const { t } = useLang()
  const btn = size === 'sm' ? 'size-9' : 'size-11'
  return (
    <div className="inline-flex items-center rounded-full border border-cream-300 bg-cream-50" role="group" aria-label={t('common.quantity')}>
      <button
        type="button"
        className={`${btn} inline-flex items-center justify-center rounded-full text-plum-600 transition hover:bg-rose-100 disabled:opacity-30`}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="-"
      >
        <Minus className="size-4" />
      </button>
      <span className={`min-w-8 text-center font-medium tabular-nums ${size === 'sm' ? 'text-sm' : ''}`} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={`${btn} inline-flex items-center justify-center rounded-full text-plum-600 transition hover:bg-rose-100 disabled:opacity-30`}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="+"
      >
        <Plus className="size-4" />
      </button>
    </div>
  )
}
