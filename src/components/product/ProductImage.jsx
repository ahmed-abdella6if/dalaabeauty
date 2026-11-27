import { useState } from 'react'

/**
 * Product image with lazy loading and a branded fallback
 * (shown until the admin uploads real photos).
 */
export default function ProductImage({ src, alt, className = '', eager = false, sizes }) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)

  if (!src || failed) {
    return (
      <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-b from-rose-100 via-rose-50 to-cream-100 ${className}`}>
        <div className="bg-zellige absolute inset-0 opacity-70" />
        <div className="absolute inset-x-[18%] top-[14%] bottom-[10%] arch border border-rose-300/70 bg-cream-50/60" />
        <img src="/logo-mark.png" alt={alt || ''} className="relative w-[46%] opacity-90" loading="lazy" />
      </div>
    )
  }

  return (
    <div className={`relative overflow-hidden bg-rose-50 ${className}`}>
      {!loaded && <div className="skeleton absolute inset-0 rounded-none" />}
      <img
        src={src}
        alt={alt || ''}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : 'auto'}
        sizes={sizes}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition duration-700 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  )
}
