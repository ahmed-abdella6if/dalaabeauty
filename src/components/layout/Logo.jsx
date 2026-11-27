import { Link } from 'react-router-dom'
import { useStore } from '../../context/StoreContext'

export default function Logo({ className = '', compact = false, to = '/' }) {
  const { settings } = useStore() || {}
  const src = settings?.logo_url || '/logo-mark.png'
  return (
    <Link to={to} className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="Dalaa Beauty">
      <img src={src} alt="" className="h-10 w-auto transition duration-500 group-hover:rotate-[-4deg] sm:h-11" width="52" height="44" />
      {!compact && (
        <span className="flex flex-col leading-none" dir="ltr">
          <span className="font-['Cormorant_Garamond'] text-[22px] font-semibold tracking-wide text-plum-700 sm:text-2xl">Dalaa</span>
          <span className="text-[9px] font-medium uppercase tracking-[0.45em] text-rose-500">Beauty</span>
        </span>
      )}
    </Link>
  )
}
