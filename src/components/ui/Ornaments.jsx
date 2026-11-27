// Small decorative elements inspired by the logo (bow, flower spark) and Moroccan arches.

export function Spark({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <path d="M12 3c1 3 1 5 0 9-1-4-1-6 0-9Zm0 18c-1-3-1-5 0-9 1 4 1 6 0 9ZM3 12c3-1 5-1 9 0-4 1-6 1-9 0Zm18 0c-3 1-5 1-9 0 4-1 6-1 9 0Z" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" />
    </svg>
  )
}

export function Bow({ className = '' }) {
  return (
    <svg viewBox="0 0 64 48" className={className} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
      <path d="M32 20C24 8 8 4 6 12s12 12 26 8Z" />
      <path d="M32 20c8-12 24-16 26-8s-12 12-26 8Z" />
      <path d="M32 20c-4 8-10 18-16 24M32 20c4 8 9 17 14 24" />
      <circle cx="32" cy="20" r="2.4" fill="currentColor" />
    </svg>
  )
}

/** Thin decorative divider: line – spark – line */
export function Divider({ className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-3 text-rose-400 ${className}`} aria-hidden="true">
      <span className="h-px w-10 bg-current opacity-60" />
      <Spark className="size-4" />
      <span className="h-px w-10 bg-current opacity-60" />
    </div>
  )
}

export function SectionHeading({ eyebrow, title, subtitle, align = 'center', className = '' }) {
  const alignCls = align === 'center' ? 'text-center items-center' : 'text-start items-start'
  return (
    <div className={`flex flex-col gap-3 ${alignCls} ${className}`}>
      {eyebrow && (
        <span className="eyebrow">
          <Spark className="size-3.5" /> {eyebrow}
        </span>
      )}
      <h2 className="section-title text-balance">{title}</h2>
      {subtitle && <p className="max-w-xl text-pretty text-plum-500 leading-relaxed">{subtitle}</p>}
    </div>
  )
}
