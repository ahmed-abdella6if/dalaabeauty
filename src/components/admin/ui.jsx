import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { useLang } from '../../context/LanguageContext'
import { supabase, PRODUCT_BUCKET } from '../../lib/supabase'
import { compressImage } from '../../lib/image'

export const STATUSES = ['new', 'contacting', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled']

const STATUS_STYLES = {
  new: 'bg-sky-50 text-sky-700 ring-sky-200',
  contacting: 'bg-amber-50 text-amber-800 ring-amber-200',
  confirmed: 'bg-violet-50 text-violet-700 ring-violet-200',
  preparing: 'bg-orange-50 text-orange-700 ring-orange-200',
  shipped: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  cancelled: 'bg-red-50 text-red-700 ring-red-200',
}
export const STATUS_DOT = {
  new: 'bg-sky-500',
  contacting: 'bg-amber-500',
  confirmed: 'bg-violet-500',
  preparing: 'bg-orange-500',
  shipped: 'bg-indigo-500',
  delivered: 'bg-emerald-500',
  cancelled: 'bg-red-500',
}

export function StatusBadge({ status }) {
  const { t } = useLang()
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${STATUS_STYLES[status] || ''}`}>
      <span className={`size-1.5 rounded-full ${STATUS_DOT[status]}`} />
      {t(`admin.status.${status}`)}
    </span>
  )
}

export function Toggle({ checked, onChange, label, id, description }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl bg-cream-100 p-4">
      <span>
        <span className="block font-medium text-plum-800">{label}</span>
        {description && <span className="mt-0.5 block text-sm text-plum-400">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input id={id} type="checkbox" className="peer sr-only" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-7 w-12 rounded-full bg-cream-300 transition peer-checked:bg-plum-600 peer-focus-visible:ring-4 peer-focus-visible:ring-rose-200" />
        <span className="absolute top-1 start-1 size-5 rounded-full bg-white shadow transition-all peer-checked:start-6" />
      </span>
    </label>
  )
}

export function Card({ title, actions, children, className = '' }) {
  return (
    <section className={`rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(46,26,31,0.04),0_8px_30px_-20px_rgba(122,68,80,0.35)] ring-1 ring-rose-100 sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="font-display text-lg font-semibold text-plum-800 sm:text-xl">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

export function PageHeader({ title, actions, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-semibold text-plum-800">{title}</h1>
        {children}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/** Wraps a control in a <label> so the text is announced with it. Use `group` for fields holding buttons. */
export function FormField({ label, hint, error, children, className = '', group = false }) {
  const Wrapper = group ? 'div' : 'label'
  return (
    <Wrapper className={`block ${className}`}>
      {label && <span className="label">{label}</span>}
      {children}
      {hint && !error && <span className="mt-1.5 block text-xs text-plum-400">{hint}</span>}
      {error && <span className="field-error block" role="alert">{error}</span>}
    </Wrapper>
  )
}

/* ---------------------------------------------------------- confirm dialog */
const ConfirmCtx = createContext(null)

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null)
  const resolver = useRef(null)
  const { t } = useLang()

  const confirm = useCallback((message, { danger = false, confirmLabel } = {}) => {
    return new Promise((resolve) => {
      resolver.current = resolve
      setState({ message, danger, confirmLabel })
    })
  }, [])

  function close(result) {
    resolver.current?.(result)
    setState(null)
  }

  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      {state && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center p-4 sm:items-center" role="alertdialog" aria-modal="true">
          <div className="absolute inset-0 bg-plum-900/40 backdrop-blur-sm animate-fade-in" onClick={() => close(false)} />
          <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl animate-fade-up">
            <p className="text-[15px] leading-relaxed text-plum-800">{state.message}</p>
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <button className="btn-outline btn-sm" onClick={() => close(false)} autoFocus>
                {t('common.cancel')}
              </button>
              <button className={`btn btn-sm text-white ${state.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-plum-600 hover:bg-plum-700'}`} onClick={() => close(true)}>
                {state.confirmLabel || t('admin.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  )
}

export function useConfirm() {
  return useContext(ConfirmCtx)
}

/* ---------------------------------------------------------- storage upload */
export async function uploadImage(file, folder = 'products') {
  if (file.size > 15 * 1024 * 1024) throw new Error('TOO_BIG')
  const compressed = await compressImage(file)
  if (compressed.size > 5 * 1024 * 1024) throw new Error('TOO_BIG')
  const ext = (compressed.name.split('.').pop() || 'webp').toLowerCase()
  const path = `${folder}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(PRODUCT_BUCKET).upload(path, compressed, {
    cacheControl: '31536000',
    contentType: compressed.type,
    upsert: false,
  })
  if (error) throw error
  const { data } = supabase.storage.from(PRODUCT_BUCKET).getPublicUrl(path)
  return { url: data.publicUrl, path }
}

export async function removeStorageFile(path) {
  if (!path) return
  await supabase.storage.from(PRODUCT_BUCKET).remove([path])
}
