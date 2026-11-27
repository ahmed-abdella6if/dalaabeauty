import { useState } from 'react'
import { useLang } from '../../context/LanguageContext'
import { formatNumber, formatPrice } from '../../lib/format'

/** Single-series bar chart (orders per day) with per-bar hover tooltip and a table fallback. */
export default function DailyChart({ data = [] }) {
  const { lang } = useLang()
  const [hover, setHover] = useState(null)
  const max = Math.max(1, ...data.map((d) => d.orders))
  const W = 560
  const H = 180
  const pad = { top: 12, bottom: 26, left: 4, right: 4 }
  const innerH = H - pad.top - pad.bottom
  const slot = (W - pad.left - pad.right) / Math.max(1, data.length)
  const barW = Math.max(6, slot - 2 - slot * 0.35)
  const fmtDay = (d) =>
    new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' }).format(new Date(d + 'T12:00:00'))

  // in RTL show time flowing right-to-left like the rest of the page
  const ordered = lang === 'ar' ? [...data].reverse() : data

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="orders per day">
        {[0.5, 1].map((f) => (
          <line key={f} x1={0} x2={W} y1={pad.top + innerH * (1 - f)} y2={pad.top + innerH * (1 - f)} stroke="#efe8da" strokeWidth="1" />
        ))}
        <line x1={0} x2={W} y1={pad.top + innerH} y2={pad.top + innerH} stroke="#e4d9c5" strokeWidth="1" />
        {ordered.map((d, i) => {
          const h = d.orders ? Math.max(4, (d.orders / max) * innerH) : 0
          const x = pad.left + i * slot + (slot - barW) / 2
          const y = pad.top + innerH - h
          const active = hover === i
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(i)}>
              <rect x={pad.left + i * slot} y={pad.top} width={slot} height={innerH} fill="transparent" />
              {h > 0 && (
                <path
                  d={`M${x},${y + innerH * 0 + h} V${y + 4} Q${x},${y} ${x + 4},${y} H${x + barW - 4} Q${x + barW},${y} ${x + barW},${y + 4} V${y + h} Z`}
                  fill={active ? '#5e333c' : '#8a4e58'}
                  className="transition-colors"
                />
              )}
              {(i % 2 === (lang === 'ar' ? 1 : 0) || data.length <= 7) && (
                <text x={x + barW / 2} y={H - 8} textAnchor="middle" fontSize="10" fill="#a26b74">
                  {fmtDay(d.day)}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      {hover != null && ordered[hover] && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl bg-plum-800 px-3 py-2 text-xs text-cream-50 shadow-lg"
          style={{ left: `${((hover + 0.5) / ordered.length) * 100}%` }}
        >
          <p className="font-medium">{fmtDay(ordered[hover].day)}</p>
          <p>{formatNumber(ordered[hover].orders, lang)} × 🛍</p>
          <p className="opacity-80">{formatPrice(ordered[hover].sales, lang)}</p>
        </div>
      )}
      <table className="sr-only">
        <tbody>
          {data.map((d) => (
            <tr key={d.day}>
              <td>{d.day}</td>
              <td>{d.orders}</td>
              <td>{d.sales}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
