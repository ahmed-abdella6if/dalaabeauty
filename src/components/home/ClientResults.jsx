import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { useAsync } from '../../hooks/useAsync'
import { fetchClientResults } from '../../lib/api'
import { loc } from '../../lib/format'
import { SectionHeading } from '../ui/Ornaments'

/** "Our customers' results" — photos added from Dashboard → Results. Hidden when empty. */
export default function ClientResults() {
  const { lang, t, isRTL } = useLang()
  const { data: results = [] } = useAsync(() => fetchClientResults(), [])
  const [open, setOpen] = useState(null)

  const close = useCallback(() => setOpen(null), [])
  const step = useCallback((d) => setOpen((i) => (i == null ? i : (i + d + results.length) % results.length)), [results.length])

  useEffect(() => {
    if (open == null) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') step(isRTL ? -1 : 1)
      if (e.key === 'ArrowLeft') step(isRTL ? 1 : -1)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, close, step, isRTL])

  if (!results.length) return null
  const current = open != null ? results[open] : null
  const PrevIcon = isRTL ? ChevronRight : ChevronLeft
  const NextIcon = isRTL ? ChevronLeft : ChevronRight

  return (
    <section id="results" className="scroll-mt-24 py-16 sm:py-20">
      <div className="container-page">
        <SectionHeading eyebrow={t('results.eyebrow')} title={t('results.title')} subtitle={t('results.sub')} />
        <ul className="no-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory gap-3.5 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-4">
          {results.map((r, i) => {
            const caption = loc(r, 'caption', lang)
            return (
              <li key={r.id} className="w-[70%] shrink-0 snap-start sm:w-[45%] md:w-auto">
                <button
                  type="button"
                  onClick={() => setOpen(i)}
                  className="group block w-full overflow-hidden rounded-[1.75rem] bg-rose-50 text-start ring-1 ring-rose-200/70 transition hover:ring-rose-400"
                >
                  <div className="aspect-[4/5] overflow-hidden">
                    <img src={r.image_url} alt={caption || t('results.title')} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  </div>
                  {caption && <p className="line-clamp-2 px-4 py-3 text-sm text-plum-600">{caption}</p>}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {current && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-plum-900/85 p-4 backdrop-blur-sm animate-fade-in" role="dialog" aria-modal="true" onClick={close}>
          <button className="absolute end-4 top-4 inline-flex size-11 items-center justify-center rounded-full bg-cream-50/15 text-cream-50 hover:bg-cream-50/25" onClick={close} aria-label={t('results.close')}>
            <X className="size-6" />
          </button>
          <figure className="relative max-h-full w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <img src={current.image_url} alt={loc(current, 'caption', lang) || ''} className="max-h-[78dvh] w-full rounded-3xl object-contain" />
            {loc(current, 'caption', lang) && <figcaption className="mt-3 text-center text-cream-100">{loc(current, 'caption', lang)}</figcaption>}
            {results.length > 1 && (
              <div className="mt-4 flex justify-center gap-3">
                <button className="inline-flex size-11 items-center justify-center rounded-full bg-cream-50/15 text-cream-50 hover:bg-cream-50/25" onClick={() => step(-1)} aria-label={t('results.prev')}>
                  <PrevIcon className="size-6" />
                </button>
                <span className="self-center text-sm text-cream-100/80" dir="ltr">
                  {open + 1} / {results.length}
                </span>
                <button className="inline-flex size-11 items-center justify-center rounded-full bg-cream-50/15 text-cream-50 hover:bg-cream-50/25" onClick={() => step(1)} aria-label={t('results.next')}>
                  <NextIcon className="size-6" />
                </button>
              </div>
            )}
          </figure>
        </div>
      )}
    </section>
  )
}
